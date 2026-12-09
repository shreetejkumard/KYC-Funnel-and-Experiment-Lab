export type StepId = "otp" | "pan" | "id_check" | "selfie" | "review";
export type PhoneTier = "low" | "mid" | "high";
export type LightingCondition = "poor" | "good";
export type DecisionVerdict = "SHIP" | "ITERATE" | "KILL";

export interface StepConfig {
  id: StepId;
  label: string;
  baselinePassRate: number;
  assumption: boolean;
}

export interface SegmentOptionConfig<T extends string> {
  id: T;
  label: string;
  share: number;
  selfiePenalty: number;
  assumption: boolean;
}

export interface KycExperimentConfig {
  project: {
    id: string;
    title: string;
    version: string;
    syntheticOnly: boolean;
    regulatoryNote: string;
  };
  simulation: {
    defaultSeed: number;
    defaultSampleSizePerGroup: number;
    steps: StepConfig[];
    probClip: { min: number; max: number };
    segments: {
      phone: SegmentOptionConfig<PhoneTier>[];
      light: SegmentOptionConfig<LightingCondition>[];
    };
  };
  metricsAssumptions: {
    finishWithin24hProbability: {
      baseWhenReviewPassed: number;
      poorLightPenalty: number;
      lowPhonePenalty: number;
      treatmentTimeRelief: number;
      assumption: boolean;
      note: string;
    };
    selfieRetries: {
      baseMean: number;
      lowPhoneExtra: number;
      poorLightExtra: number;
      failedAttemptExtra: number;
      treatmentReduction: number;
      minRetries: number;
      maxRetries: number;
      assumption: boolean;
    };
    timeToFinishMinutes: {
      stepMinutes: Record<StepId, number>;
      perExtraSelfieRetryMinutes: number;
      poorLightExtraMinutes: number;
      lowPhoneExtraMinutes: number;
      treatmentMinutesSaved: number;
      assumption: boolean;
    };
    falseAccepts: {
      badActorPrevalence: number;
      controlFalseAcceptGivenBadActor: number;
      treatmentFalseAcceptGivenBadActor: number;
      maxAllowedDeltaPctPoints: number;
      assumption: boolean;
      note: string;
    };
    supportContactsPer100Starts: {
      nonSelfieIssueRate: number;
      selfieFailTicketRateControl: number;
      selfieRetryTicketRateControl: number;
      treatmentSelfieTicketReduction: number;
      maxAllowedRatePer100: number;
      assumption: boolean;
      note: string;
    };
  };
  experiment: {
    name: string;
    weakestStepTarget: StepId;
    selfieBoost: number;
    alpha: number;
    power: number;
    powerCalculatorDefaults: {
      baselineRate: number;
      mdeLift: number;
      alpha: number;
      power: number;
    };
    decisionRules: {
      minStatSigPValue: number;
      minPracticalLiftPctPoints: number;
      maxFalseAcceptRateDeltaPctPoints: number;
      maxSupportContactIncreasePer100: number;
      maxSegmentRegressionPctPoints: number;
      assumption: boolean;
      shipRule: string;
      iterateRule: string;
      killRule: string;
    };
  };
}

export interface SimulatedUser {
  id: number;
  group: "control" | "treatment";
  phone: PhoneTier;
  light: LightingCondition;
  otp: boolean;
  pan: boolean;
  id_check: boolean;
  selfie: boolean;
  review: boolean;
  finished24h: boolean;
  selfieReached: boolean;
  selfieRetries: number;
  timeToFinishMinutes: number | null;
  falseAccept: boolean;
  supportContact: boolean;
}

export interface FunnelStepRow {
  step: "start" | StepId;
  label: string;
  users: number;
  stepConv: number | null;
  overall: number;
  dropUsers: number;
  dropRate: number;
  isBiggestDrop: boolean;
}

export interface SegmentSummary {
  key: string;
  label: string;
  users: number;
  selfieReached: number;
  selfiePassed: number;
  selfieConv: number;
  reviewPassed: number;
  overallConv: number;
  avgSelfieRetries: number;
  supportContactsPer100: number;
}

export interface MatrixCellSummary {
  phone: PhoneTier;
  light: LightingCondition;
  users: number;
  selfieConv: number;
  overallConv: number;
}

export interface CohortMetricsSummary {
  sampleSize: number;
  reviewCompleted: number;
  overallCompletionRate: number;
  finished24hCount: number;
  finish24hRate: number;
  selfieReachedCount: number;
  selfiePassedCount: number;
  avgSelfieRetries: number;
  avgTimeToFinishMinutes: number;
  falseAcceptRatePct: number;
  supportContactsPer100: number;
  requiredChecksBypassed: number;
}

export interface CohortSimulationResult {
  group: "control" | "treatment";
  summary: CohortMetricsSummary;
  funnel: FunnelStepRow[];
  biggestDropStep: FunnelStepRow;
  byPhone: SegmentSummary[];
  byLight: SegmentSummary[];
  matrix: MatrixCellSummary[];
  sampleUsers: SimulatedUser[];
}

export interface AbTestStats {
  controlRate: number;
  treatmentRate: number;
  lift: number;
  ci95: [number, number];
  zScore: number;
  pValue: number;
  isSignificant: boolean;
}

export interface SegmentAbComparison {
  dimension: "phone" | "light";
  key: string;
  label: string;
  controlOverall: number;
  treatmentOverall: number;
  lift: number;
  ci95: [number, number];
  regressedBeyondThreshold: boolean;
}

export interface SampleSizeResult {
  baselineRate: number;
  mdeLift: number;
  alpha: number;
  power: number;
  usersPerGroup: number;
  totalUsers: number;
}

export interface AaTestResult {
  seed: number;
  sampleSizePerGroup: number;
  groupA1Rate: number;
  groupA2Rate: number;
  diff: number;
  ci95: [number, number];
  pValue: number;
  passed: boolean;
  multiSeedAudit: {
    seedsTested: number;
    falsePositivesAtAlpha05: number;
    runs: Array<{
      seed: number;
      a1Rate: number;
      a2Rate: number;
      diff: number;
      pValue: number;
      significant: boolean;
    }>;
  };
}

export interface DecisionCheckItem {
  id: string;
  label: string;
  passed: boolean;
  actual: string;
  threshold: string;
}

export interface FailureModeCase {
  id: string;
  title: string;
  mistakeCategory: string;
  summary: string;
  metricsLabel: string;
  outcome: string;
  lesson: string;
}

export interface ExperimentRunParams {
  seed?: number;
  sampleSizePerGroup?: number;
  selfieBoost?: number;
  alpha?: number;
  power?: number;
  mdeLift?: number;
  baselineForPower?: number;
  livenessBypassSeverity?: number;
}

export interface ExperimentResult {
  params: {
    seed: number;
    sampleSizePerGroup: number;
    selfieBoost: number;
    alpha: number;
    power: number;
    mdeLift: number;
    baselineForPower: number;
  };
  config: KycExperimentConfig;
  control: CohortSimulationResult;
  treatment: CohortSimulationResult;
  aaTest: AaTestResult;
  primaryTest: AbTestStats;
  northStar24hTest: AbTestStats;
  selfieStepTest: AbTestStats;
  stepComparisons: Array<{
    step: StepId;
    label: string;
    controlStepConv: number;
    treatmentStepConv: number;
    controlOverall: number;
    treatmentOverall: number;
    overallLift: number;
  }>;
  segmentComparisons: SegmentAbComparison[];
  powerCalculation: SampleSizeResult;
  guardrails: {
    falseAcceptDeltaPctPoints: number;
    falseAcceptPassed: boolean;
    supportContactsDeltaPer100: number;
    supportContactsPassed: boolean;
    selfieRetriesDelta: number;
    timeToFinishDeltaMinutes: number;
    allRequiredStepsEnforced: boolean;
  };
  decision: {
    verdict: DecisionVerdict;
    headline: string;
    rationale: string;
    checks: DecisionCheckItem[];
  };
  failureModes: FailureModeCase[];
}
