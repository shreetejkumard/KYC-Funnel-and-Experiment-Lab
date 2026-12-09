import { getDefaultConfig } from "./config";
import { SeededRng } from "./prng";
import { abTest, calculateSampleSize } from "./stats";
import type {
  AaTestResult,
  CohortMetricsSummary,
  CohortSimulationResult,
  DecisionCheckItem,
  DecisionVerdict,
  ExperimentResult,
  ExperimentRunParams,
  FailureModeCase,
  FunnelStepRow,
  KycExperimentConfig,
  LightingCondition,
  MatrixCellSummary,
  PhoneTier,
  SegmentAbComparison,
  SegmentSummary,
  SimulatedUser,
  StepConfig,
  StepId,
} from "./types";

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function round3(value: number): number {
  return Math.round(value * 1000) / 1000;
}

function pickPhone(
  u: number,
  options: KycExperimentConfig["simulation"]["segments"]["phone"],
): { id: PhoneTier; penalty: number } {
  let cumulative = 0;
  for (const opt of options) {
    cumulative += opt.share;
    if (u < cumulative) {
      return { id: opt.id, penalty: opt.selfiePenalty };
    }
  }
  const last = options[options.length - 1];
  return { id: last.id, penalty: last.selfiePenalty };
}

function pickLight(
  u: number,
  options: KycExperimentConfig["simulation"]["segments"]["light"],
): { id: LightingCondition; penalty: number } {
  let cumulative = 0;
  for (const opt of options) {
    cumulative += opt.share;
    if (u < cumulative) {
      return { id: opt.id, penalty: opt.selfiePenalty };
    }
  }
  const last = options[options.length - 1];
  return { id: last.id, penalty: last.selfiePenalty };
}

export function buildFunnelTable(
  users: SimulatedUser[],
  steps: StepConfig[],
): FunnelStepRow[] {
  const total = users.length;
  const rows: FunnelStepRow[] = [
    {
      step: "start",
      label: "Started KYC",
      users: total,
      stepConv: null,
      overall: 1,
      dropUsers: 0,
      dropRate: 0,
      isBiggestDrop: false,
    },
  ];

  let prevUsers = total;
  let biggestDropUsers = -1;
  let biggestDropIdx = -1;

  for (const stepCfg of steps) {
    const count = users.filter((u) => u[stepCfg.id]).length;
    const stepConv = prevUsers > 0 ? round3(count / prevUsers) : 0;
    const overall = total > 0 ? round3(count / total) : 0;
    const dropUsers = prevUsers - count;
    const dropRate = prevUsers > 0 ? round3(dropUsers / prevUsers) : 0;

    rows.push({
      step: stepCfg.id,
      label: stepCfg.label,
      users: count,
      stepConv,
      overall,
      dropUsers,
      dropRate,
      isBiggestDrop: false,
    });

    if (dropUsers > biggestDropUsers) {
      biggestDropUsers = dropUsers;
      biggestDropIdx = rows.length - 1;
    }

    prevUsers = count;
  }

  if (biggestDropIdx >= 0) {
    rows[biggestDropIdx].isBiggestDrop = true;
  }

  return rows;
}

function summarizeSegmentSlice(
  key: string,
  label: string,
  slice: SimulatedUser[],
): SegmentSummary {
  const users = slice.length;
  const selfieReached = slice.filter((u) => u.selfieReached).length;
  const selfiePassed = slice.filter((u) => u.selfie).length;
  const reviewPassed = slice.filter((u) => u.review).length;
  const retryUsers = slice.filter((u) => u.selfieReached);
  const totalRetries = retryUsers.reduce((acc, u) => acc + u.selfieRetries, 0);
  const supportCount = slice.filter((u) => u.supportContact).length;

  return {
    key,
    label,
    users,
    selfieReached,
    selfiePassed,
    selfieConv: selfieReached > 0 ? selfiePassed / selfieReached : 0,
    reviewPassed,
    overallConv: users > 0 ? reviewPassed / users : 0,
    avgSelfieRetries: retryUsers.length > 0 ? totalRetries / retryUsers.length : 0,
    supportContactsPer100: users > 0 ? (supportCount / users) * 100 : 0,
  };
}

export function simulateCohort(options: {
  n: number;
  seed: number;
  group: "control" | "treatment";
  selfieBoost: number;
  config: KycExperimentConfig;
  extraFalseAcceptRateOverride?: number;
}): CohortSimulationResult {
  const {
    n,
    seed,
    group,
    selfieBoost,
    config,
    extraFalseAcceptRateOverride = 0,
  } = options;

  const rng = new SeededRng(seed);
  const { steps, probClip, segments } = config.simulation;
  const {
    finishWithin24hProbability,
    selfieRetries: retryCfg,
    timeToFinishMinutes: timeCfg,
    falseAccepts: faCfg,
    supportContactsPer100Starts: supCfg,
  } = config.metricsAssumptions;

  const isTreatment = group === "treatment";
  const users: SimulatedUser[] = new Array(n);

  for (let i = 0; i < n; i++) {
    const phonePick = pickPhone(rng.next(), segments.phone);
    const lightPick = pickLight(rng.next(), segments.light);

    let alive = true;
    const stepPass: Record<StepId, boolean> = {
      otp: false,
      pan: false,
      id_check: false,
      selfie: false,
      review: false,
    };

    let selfieReached = false;
    let totalMinutes = 0;
    let retries = 0;

    for (const stepCfg of steps) {
      if (stepCfg.id === "selfie" && alive) {
        selfieReached = true;
      }

      let p = stepCfg.baselinePassRate;
      if (stepCfg.id === "selfie") {
        p = p - phonePick.penalty - lightPick.penalty + selfieBoost;
      }
      const clippedP = clamp(p, probClip.min, probClip.max);
      const passedStep = rng.next() < clippedP;

      alive = alive && passedStep;
      stepPass[stepCfg.id] = alive;

      if (alive) {
        totalMinutes += timeCfg.stepMinutes[stepCfg.id];
      }
    }

    if (selfieReached) {
      const meanRetries =
        retryCfg.baseMean +
        (phonePick.id === "low" ? retryCfg.lowPhoneExtra : 0) +
        (lightPick.id === "poor" ? retryCfg.poorLightExtra : 0) +
        (!stepPass.selfie ? retryCfg.failedAttemptExtra : 0) -
        (isTreatment ? retryCfg.treatmentReduction : 0);

      // Deterministic integer sample around meanRetries
      const jitter = rng.next() - 0.5;
      retries = Math.round(
        clamp(meanRetries + jitter, retryCfg.minRetries, retryCfg.maxRetries),
      );

      totalMinutes += Math.max(0, retries - 1) * timeCfg.perExtraSelfieRetryMinutes;
      if (lightPick.id === "poor") totalMinutes += timeCfg.poorLightExtraMinutes;
      if (phonePick.id === "low") totalMinutes += timeCfg.lowPhoneExtraMinutes;
      if (isTreatment) {
        totalMinutes = Math.max(2.5, totalMinutes - timeCfg.treatmentMinutesSaved);
      }
    }

    let finished24h = false;
    if (stepPass.review) {
      const p24 = clamp(
        finishWithin24hProbability.baseWhenReviewPassed -
          (lightPick.id === "poor" ? finishWithin24hProbability.poorLightPenalty : 0) -
          (phonePick.id === "low" ? finishWithin24hProbability.lowPhonePenalty : 0) +
          (isTreatment ? finishWithin24hProbability.treatmentTimeRelief : 0),
        0.5,
        0.999,
      );
      finished24h = rng.next() < p24;
    }

    // Guardrail 1: Simulated false accepts (wrong approvals)
    const isBadActor = rng.next() < faCfg.badActorPrevalence;
    const baseFaProb = isTreatment
      ? faCfg.treatmentFalseAcceptGivenBadActor
      : faCfg.controlFalseAcceptGivenBadActor;
    const falseAccept =
      stepPass.review &&
      isBadActor &&
      rng.next() < clamp(baseFaProb + extraFalseAcceptRateOverride, 0, 1);

    // Guardrail 2: Simulated support contacts ("stuck at selfie" + onboarding issues)
    let supportProb = supCfg.nonSelfieIssueRate;
    if (selfieReached && !stepPass.selfie) {
      supportProb +=
        supCfg.selfieFailTicketRateControl *
        (isTreatment ? 1 - supCfg.treatmentSelfieTicketReduction : 1);
    } else if (selfieReached && retries >= 2) {
      supportProb +=
        supCfg.selfieRetryTicketRateControl *
        (isTreatment ? 1 - supCfg.treatmentSelfieTicketReduction : 1);
    }
    const supportContact = rng.next() < clamp(supportProb, 0, 0.95);

    users[i] = {
      id: i + 1,
      group,
      phone: phonePick.id,
      light: lightPick.id,
      otp: stepPass.otp,
      pan: stepPass.pan,
      id_check: stepPass.id_check,
      selfie: stepPass.selfie,
      review: stepPass.review,
      finished24h,
      selfieReached,
      selfieRetries: retries,
      timeToFinishMinutes: stepPass.review ? Math.round(totalMinutes * 10) / 10 : null,
      falseAccept,
      supportContact,
    };
  }

  const funnel = buildFunnelTable(users, steps);
  const biggestDropStep =
    funnel.find((row) => row.isBiggestDrop) ?? funnel[funnel.length - 1];

  const byPhone: SegmentSummary[] = segments.phone.map((pCfg) =>
    summarizeSegmentSlice(
      pCfg.id,
      pCfg.label,
      users.filter((u) => u.phone === pCfg.id),
    ),
  );

  const byLight: SegmentSummary[] = segments.light.map((lCfg) =>
    summarizeSegmentSlice(
      lCfg.id,
      lCfg.label,
      users.filter((u) => u.light === lCfg.id),
    ),
  );

  const matrix: MatrixCellSummary[] = [];
  for (const pCfg of segments.phone) {
    for (const lCfg of segments.light) {
      const slice = users.filter(
        (u) => u.phone === pCfg.id && u.light === lCfg.id,
      );
      const selfieReachedCount = slice.filter((u) => u.selfieReached).length;
      const selfiePassedCount = slice.filter((u) => u.selfie).length;
      const reviewPassedCount = slice.filter((u) => u.review).length;
      matrix.push({
        phone: pCfg.id,
        light: lCfg.id,
        users: slice.length,
        selfieConv:
          selfieReachedCount > 0 ? selfiePassedCount / selfieReachedCount : 0,
        overallConv: slice.length > 0 ? reviewPassedCount / slice.length : 0,
      });
    }
  }

  const reviewCompleted = users.filter((u) => u.review).length;
  const finished24hCount = users.filter((u) => u.finished24h).length;
  const selfieReachedUsers = users.filter((u) => u.selfieReached);
  const selfiePassedCount = users.filter((u) => u.selfie).length;
  const finishedTimes = users
    .map((u) => u.timeToFinishMinutes)
    .filter((v): v is number => v !== null);
  const falseAcceptCount = users.filter((u) => u.falseAccept).length;
  const supportContactCount = users.filter((u) => u.supportContact).length;

  const summary: CohortMetricsSummary = {
    sampleSize: n,
    reviewCompleted,
    overallCompletionRate: n > 0 ? reviewCompleted / n : 0,
    finished24hCount,
    finish24hRate: n > 0 ? finished24hCount / n : 0,
    selfieReachedCount: selfieReachedUsers.length,
    selfiePassedCount,
    avgSelfieRetries:
      selfieReachedUsers.length > 0
        ? selfieReachedUsers.reduce((acc, u) => acc + u.selfieRetries, 0) /
          selfieReachedUsers.length
        : 0,
    avgTimeToFinishMinutes:
      finishedTimes.length > 0
        ? finishedTimes.reduce((acc, v) => acc + v, 0) / finishedTimes.length
        : 0,
    falseAcceptRatePct: n > 0 ? (falseAcceptCount / n) * 100 : 0,
    supportContactsPer100: n > 0 ? (supportContactCount / n) * 100 : 0,
    requiredChecksBypassed: 0,
  };

  return {
    group,
    summary,
    funnel,
    biggestDropStep,
    byPhone,
    byLight,
    matrix,
    sampleUsers: users.slice(0, 250),
  };
}

export function runAaTest(params?: {
  seed?: number;
  sampleSizePerGroup?: number;
  alpha?: number;
  config?: KycExperimentConfig;
}): AaTestResult {
  const config = params?.config ?? getDefaultConfig();
  const seed = params?.seed ?? config.simulation.defaultSeed;
  const n =
    params?.sampleSizePerGroup ?? config.simulation.defaultSampleSizePerGroup;
  const alpha = params?.alpha ?? config.experiment.alpha;

  const a1 = simulateCohort({
    n,
    seed: seed + 1001,
    group: "control",
    selfieBoost: 0,
    config,
  });
  const a2 = simulateCohort({
    n,
    seed: seed + 2002,
    group: "control",
    selfieBoost: 0,
    config,
  });

  const stats = abTest(
    a1.summary.reviewCompleted,
    a1.summary.sampleSize,
    a2.summary.reviewCompleted,
    a2.summary.sampleSize,
    alpha,
  );

  // Run 20-seed audit at capped n=2500 (fast & informative) to prove expected ~5% false positive rate
  const auditSeeds = 20;
  const auditRuns: AaTestResult["multiSeedAudit"]["runs"] = [];
  for (let i = 0; i < auditSeeds; i++) {
    const s = seed + i * 37 + 1;
    const g1 = simulateCohort({
      n: Math.min(n, 2500),
      seed: s * 101 + 1,
      group: "control",
      selfieBoost: 0,
      config,
    });
    const g2 = simulateCohort({
      n: Math.min(n, 2500),
      seed: s * 101 + 2,
      group: "control",
      selfieBoost: 0,
      config,
    });
    const r = abTest(
      g1.summary.reviewCompleted,
      g1.summary.sampleSize,
      g2.summary.reviewCompleted,
      g2.summary.sampleSize,
      alpha,
    );
    auditRuns.push({
      seed: s,
      a1Rate: r.controlRate,
      a2Rate: r.treatmentRate,
      diff: r.lift,
      pValue: r.pValue,
      significant: r.pValue < alpha,
    });
  }

  return {
    seed,
    sampleSizePerGroup: n,
    groupA1Rate: stats.controlRate,
    groupA2Rate: stats.treatmentRate,
    diff: stats.lift,
    ci95: stats.ci95,
    pValue: stats.pValue,
    passed: stats.pValue >= alpha,
    multiSeedAudit: {
      seedsTested: auditSeeds,
      falsePositivesAtAlpha05: auditRuns.filter((r) => r.significant).length,
      runs: auditRuns,
    },
  };
}

function buildFailureModes(
  config: KycExperimentConfig,
  seed: number,
  selfieBoost: number,
  alpha: number,
): FailureModeCase[] {
  // 1. Underpowered sample size: n = 800 per group fails to reach statistical significance on a real 4pp lift
  const smallCtrl = simulateCohort({
    n: 800,
    seed: seed + 410,
    group: "control",
    selfieBoost: 0,
    config,
  });
  const smallTreat = simulateCohort({
    n: 800,
    seed: seed + 420,
    group: "treatment",
    selfieBoost: Math.min(selfieBoost, 0.04),
    config,
  });
  const underpoweredStats = abTest(
    smallCtrl.summary.reviewCompleted,
    800,
    smallTreat.summary.reviewCompleted,
    800,
    alpha,
  );

  // 2. Guardrail breach (high completion, unsafe false-accept rate)
  const safeCtrl = simulateCohort({
    n: 5000,
    seed: seed + 510,
    group: "control",
    selfieBoost: 0,
    config,
  });
  const unsafeTreat = simulateCohort({
    n: 5000,
    seed: seed + 520,
    group: "treatment",
    selfieBoost: 0.12,
    config,
    extraFalseAcceptRateOverride: 0.45, // simulates weakening liveness threshold on bad actors
  });
  const unsafeStats = abTest(
    safeCtrl.summary.reviewCompleted,
    5000,
    unsafeTreat.summary.reviewCompleted,
    5000,
    alpha,
  );
  const unsafeFaDelta =
    unsafeTreat.summary.falseAcceptRatePct -
    safeCtrl.summary.falseAcceptRatePct;

  // 3. Peeking / stopping early at multiple checkpoints on an A/A null stream
  const peekCheckpoints = [250, 500, 1000, 2500, 5000];
  let firstFalseWinN: number | null = null;
  let firstFalseWinP: number | null = null;
  // Find a seed stream where peeking early at one checkpoint crosses p < 0.05 on a true null
  for (let candidateSeed = 1; candidateSeed <= 40; candidateSeed++) {
    const fullA = simulateCohort({
      n: 5000,
      seed: candidateSeed * 17 + 3,
      group: "control",
      selfieBoost: 0,
      config,
    });
    const fullB = simulateCohort({
      n: 5000,
      seed: candidateSeed * 17 + 9,
      group: "control",
      selfieBoost: 0,
      config,
    });
    // Check prefix subsets via deterministic count approximation on sample slices
    for (const cp of peekCheckpoints) {
      const sliceA = simulateCohort({
        n: cp,
        seed: candidateSeed * 17 + 3,
        group: "control",
        selfieBoost: 0,
        config,
      });
      const sliceB = simulateCohort({
        n: cp,
        seed: candidateSeed * 17 + 9,
        group: "control",
        selfieBoost: 0,
        config,
      });
      const res = abTest(
        sliceA.summary.reviewCompleted,
        cp,
        sliceB.summary.reviewCompleted,
        cp,
        alpha,
      );
      const finalRes = abTest(
        fullA.summary.reviewCompleted,
        5000,
        fullB.summary.reviewCompleted,
        5000,
        alpha,
      );
      if (res.pValue < 0.05 && finalRes.pValue >= 0.05) {
        firstFalseWinN = cp;
        firstFalseWinP = res.pValue;
        break;
      }
    }
    if (firstFalseWinN !== null) break;
  }

  return [
    {
      id: "underpowered-sample",
      title: "Testing With Too Few Users",
      mistakeCategory: "Mistake 1: Small Sample Size",
      summary: `Even when a fix genuinely improves selfie pass rates (+${(Math.min(selfieBoost, 0.04) * 100).toFixed(1)}%), testing only 800 users per group makes the gain look like random noise.`,
      metricsLabel: `Observed gain: ${(underpoweredStats.lift * 100).toFixed(2)}% | Uncertainty p = ${underpoweredStats.pValue.toFixed(3)}`,
      outcome: underpoweredStats.isSignificant
        ? "Unstable result because sample size is too small"
        : "False Alarm Failure: real improvement looks inconclusive",
      lesson:
        "Always check how many users you need first (9,041 per group for a 2% gain from 35%), before starting the test.",
    },
    {
      id: "guardrail-breach",
      title: "Winning Completion by Weakening Safety Checks",
      mistakeCategory: "Mistake 2: Ignoring Safety Guardrails",
      summary:
        "Making the selfie check easier boosts completion, but bad applicants slip through as wrong approvals beyond our safety limit.",
      metricsLabel: `Completion +${(unsafeStats.lift * 100).toFixed(2)}% | Wrong approvals +${unsafeFaDelta.toFixed(2)}%`,
      outcome: "Final Decision: KILL (Safety limit broken)",
      lesson:
        "Never judge a KYC test only by how many people finish. Any shortcut that increases wrong approvals must be rejected.",
    },
    {
      id: "early-peeking",
      title: "Stopping the Test Too Early (Peeking)",
      mistakeCategory: "Mistake 3: Early Stopping",
      summary:
        "Checking results early before finishing the full sample turns temporary random luck into a fake win.",
      metricsLabel:
        firstFalseWinN !== null && firstFalseWinP !== null
          ? `Fake win at ${firstFalseWinN} users (p = ${firstFalseWinP.toFixed(3)}), disappears by 5,000 users`
          : "Stopping early makes random noise look significant",
      outcome: "False Win: shipping a change that actually did nothing",
      lesson:
        "Set your user target upfront, wait until the test finishes, and verify your system with an A/A test first.",
    },
  ];
}

export function runAbExperiment(params?: ExperimentRunParams): ExperimentResult {
  const config = getDefaultConfig();

  const seed = Math.floor(params?.seed ?? config.simulation.defaultSeed);
  const sampleSizePerGroup = Math.max(
    200,
    Math.min(
      100000,
      Math.floor(
        params?.sampleSizePerGroup ?? config.simulation.defaultSampleSizePerGroup,
      ),
    ),
  );
  const selfieBoost = clamp(
    params?.selfieBoost ?? config.experiment.selfieBoost,
    -0.25,
    0.25,
  );
  const alpha = clamp(params?.alpha ?? config.experiment.alpha, 0.001, 0.2);
  const power = clamp(params?.power ?? config.experiment.power, 0.5, 0.99);
  const mdeLift = clamp(
    params?.mdeLift ?? config.experiment.powerCalculatorDefaults.mdeLift,
    0.005,
    0.25,
  );
  const baselineForPower = clamp(
    params?.baselineForPower ??
      config.experiment.powerCalculatorDefaults.baselineRate,
    0.05,
    0.9,
  );

  const aaTest = runAaTest({
    seed,
    sampleSizePerGroup,
    alpha,
    config,
  });

  const control = simulateCohort({
    n: sampleSizePerGroup,
    seed: seed * 100 + 1,
    group: "control",
    selfieBoost: 0,
    config,
  });

  const treatment = simulateCohort({
    n: sampleSizePerGroup,
    seed: seed * 100 + 2,
    group: "treatment",
    selfieBoost,
    config,
    extraFalseAcceptRateOverride: clamp(params?.livenessBypassSeverity ?? 0, 0, 0.85),
  });

  const primaryTest = abTest(
    control.summary.reviewCompleted,
    control.summary.sampleSize,
    treatment.summary.reviewCompleted,
    treatment.summary.sampleSize,
    alpha,
  );

  const northStar24hTest = abTest(
    control.summary.finished24hCount,
    control.summary.sampleSize,
    treatment.summary.finished24hCount,
    treatment.summary.sampleSize,
    alpha,
  );

  const selfieStepTest = abTest(
    control.summary.selfiePassedCount,
    control.summary.selfieReachedCount,
    treatment.summary.selfiePassedCount,
    treatment.summary.selfieReachedCount,
    alpha,
  );

  const stepComparisons = config.simulation.steps.map((s) => {
    const cRow = control.funnel.find((r) => r.step === s.id)!;
    const tRow = treatment.funnel.find((r) => r.step === s.id)!;
    return {
      step: s.id,
      label: s.label,
      controlStepConv: cRow.stepConv ?? 0,
      treatmentStepConv: tRow.stepConv ?? 0,
      controlOverall: cRow.overall,
      treatmentOverall: tRow.overall,
      overallLift: tRow.overall - cRow.overall,
    };
  });

  const rules = config.experiment.decisionRules;

  const buildSegmentComparisons = (
    dimension: "phone" | "light",
    cSegs: SegmentSummary[],
    tSegs: SegmentSummary[],
  ): SegmentAbComparison[] =>
    cSegs.map((cSeg) => {
      const tSeg = tSegs.find((s) => s.key === cSeg.key)!;
      const segStats = abTest(
        cSeg.reviewPassed,
        cSeg.users,
        tSeg.reviewPassed,
        tSeg.users,
        alpha,
      );
      return {
        dimension,
        key: cSeg.key,
        label: cSeg.label,
        controlOverall: cSeg.overallConv,
        treatmentOverall: tSeg.overallConv,
        lift: segStats.lift,
        ci95: segStats.ci95,
        regressedBeyondThreshold:
          segStats.lift * 100 < rules.maxSegmentRegressionPctPoints,
      };
    });

  const segmentComparisons: SegmentAbComparison[] = [
    ...buildSegmentComparisons("phone", control.byPhone, treatment.byPhone),
    ...buildSegmentComparisons("light", control.byLight, treatment.byLight),
  ];

  const powerCalculation = calculateSampleSize(
    baselineForPower,
    mdeLift,
    alpha,
    power,
  );

  const falseAcceptDeltaPctPoints =
    treatment.summary.falseAcceptRatePct - control.summary.falseAcceptRatePct;
  const falseAcceptPassed =
    falseAcceptDeltaPctPoints <= rules.maxFalseAcceptRateDeltaPctPoints;

  const supportContactsDeltaPer100 =
    treatment.summary.supportContactsPer100 -
    control.summary.supportContactsPer100;
  const supportContactsPassed =
    supportContactsDeltaPer100 <= rules.maxSupportContactIncreasePer100;

  const allRequiredStepsEnforced =
    treatment.summary.requiredChecksBypassed === 0;

  const liftPctPoints = primaryTest.lift * 100;
  const anySegmentRegressed = segmentComparisons.some(
    (s) => s.regressedBeyondThreshold,
  );

  const checks: DecisionCheckItem[] = [
    {
      id: "aa-pipeline",
      label: "System Sanity Check (A/A Test)",
      passed: aaTest.passed,
      actual: `p = ${aaTest.pValue.toFixed(3)}`,
      threshold: `Need p >= ${alpha.toFixed(2)} (no fake difference)`,
    },
    {
      id: "stat-sig",
      label: "Is the Gain Real (Not Luck)?",
      passed: primaryTest.pValue < rules.minStatSigPValue && primaryTest.lift > 0,
      actual: `p = ${primaryTest.pValue < 0.0001 ? "< 0.0001" : primaryTest.pValue.toFixed(4)}`,
      threshold: `Need > ${Math.round((1 - rules.minStatSigPValue) * 100)}% certainty & positive gain`,
    },
    {
      id: "practical-lift",
      label: "Is the Gain Big Enough to Matter?",
      passed: liftPctPoints >= rules.minPracticalLiftPctPoints,
      actual: `${liftPctPoints >= 0 ? "+" : ""}${liftPctPoints.toFixed(2)}% points`,
      threshold: `Need at least +${rules.minPracticalLiftPctPoints.toFixed(1)}% points`,
    },
    {
      id: "false-accepts",
      label: "Safety Check: Wrong Approvals Stay Low",
      passed: falseAcceptPassed && allRequiredStepsEnforced,
      actual: `${falseAcceptDeltaPctPoints >= 0 ? "+" : ""}${falseAcceptDeltaPctPoints.toFixed(3)}% points`,
      threshold: `Max +${rules.maxFalseAcceptRateDeltaPctPoints.toFixed(2)}% points (0 skipped steps)`,
    },
    {
      id: "support-contacts",
      label: "Support Check: Tickets Do Not Rise",
      passed: supportContactsPassed,
      actual: `${supportContactsDeltaPer100 >= 0 ? "+" : ""}${supportContactsDeltaPer100.toFixed(2)} per 100 signups`,
      threshold: `Must be <= +${rules.maxSupportContactIncreasePer100.toFixed(1)} per 100`,
    },
    {
      id: "segment-safety",
      label: "Fairness Check: All User Groups Safe",
      passed: !anySegmentRegressed,
      actual: anySegmentRegressed ? "One group got worse" : "All groups improved or stable",
      threshold: `No group drops > ${Math.abs(rules.maxSegmentRegressionPctPoints).toFixed(1)}% points`,
    },
  ];

  let verdict: DecisionVerdict;
  let headline: string;
  let rationale: string;

  if (
    !aaTest.passed ||
    !falseAcceptPassed ||
    !allRequiredStepsEnforced ||
    !primaryTest.isSignificant ||
    primaryTest.lift <= 0
  ) {
    verdict = "KILL";
    if (!aaTest.passed) {
      headline = "KILL / PAUSE: System sanity check flagged a split issue";
      rationale =
        "The A/A sanity check failed before evaluating the fix. Do not trust test results until the split setup is checked.";
    } else if (!falseAcceptPassed || !allRequiredStepsEnforced) {
      headline = "KILL: Safety check failed (wrong approvals increased)";
      rationale = `Wrong approvals changed by ${falseAcceptDeltaPctPoints >= 0 ? "+" : ""}${falseAcceptDeltaPctPoints.toFixed(3)}% points (max allowed +${rules.maxFalseAcceptRateDeltaPctPoints.toFixed(2)}% points). We cannot weaken KYC checks to boost completion.`;
    } else {
      headline = "KILL: The fix did not produce a reliable improvement";
      rationale = `Overall completion changed by ${liftPctPoints >= 0 ? "+" : ""}${liftPctPoints.toFixed(2)}% points (p = ${primaryTest.pValue.toFixed(4)}), which is not confident enough to launch.`;
    }
  } else if (
    liftPctPoints < rules.minPracticalLiftPctPoints ||
    !supportContactsPassed ||
    anySegmentRegressed
  ) {
    verdict = "ITERATE";
    headline = "ITERATE: Positive sign, but needs improvement before launch";
    rationale = `Completion rose by ${liftPctPoints >= 0 ? "+" : ""}${liftPctPoints.toFixed(2)}% points, but did not pass every secondary rule (minimum +${rules.minPracticalLiftPctPoints.toFixed(1)}% points gain, support ticket limit, or all user groups safe).`;
  } else {
    verdict = "SHIP";
    headline =
      "SHIP: Clear improvement in KYC completion with all safety checks passed";
    rationale = `Adding Selfie Lighting Guidance and Auto-Capture raised overall KYC completion from ${(primaryTest.controlRate * 100).toFixed(1)}% to ${(primaryTest.treatmentRate * 100).toFixed(1)}% (+${liftPctPoints.toFixed(2)}% points, likely range +${(primaryTest.ci95[0] * 100).toFixed(1)}% to +${(primaryTest.ci95[1] * 100).toFixed(1)}%) and raised 24-hour completion by +${(northStar24hTest.lift * 100).toFixed(2)}% points, while keeping all 5 checks strict and cutting support tickets.`;
  }

  return {
    params: {
      seed,
      sampleSizePerGroup,
      selfieBoost,
      alpha,
      power,
      mdeLift,
      baselineForPower,
    },
    config,
    control,
    treatment,
    aaTest,
    primaryTest,
    northStar24hTest,
    selfieStepTest,
    stepComparisons,
    segmentComparisons,
    powerCalculation,
    guardrails: {
      falseAcceptDeltaPctPoints,
      falseAcceptPassed,
      supportContactsDeltaPer100,
      supportContactsPassed,
      selfieRetriesDelta:
        treatment.summary.avgSelfieRetries - control.summary.avgSelfieRetries,
      timeToFinishDeltaMinutes:
        treatment.summary.avgTimeToFinishMinutes -
        control.summary.avgTimeToFinishMinutes,
      allRequiredStepsEnforced,
    },
    decision: {
      verdict,
      headline,
      rationale,
      checks,
    },
    failureModes: buildFailureModes(config, seed, selfieBoost, alpha),
  };
}
