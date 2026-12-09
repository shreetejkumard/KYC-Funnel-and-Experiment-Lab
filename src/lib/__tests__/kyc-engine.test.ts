import { describe, expect, it } from "vitest";
import { getDefaultConfig } from "../config";
import { runAaTest, runAbExperiment, simulateCohort } from "../kyc-engine";

describe("KYC funnel simulation & experiment engine", () => {
  it("loads rules and assumptions from config file cleanly", () => {
    const cfg = getDefaultConfig();
    expect(cfg.simulation.steps.map((s) => s.id)).toEqual([
      "otp",
      "pan",
      "id_check",
      "selfie",
      "review",
    ]);
    expect(
      cfg.simulation.segments.phone.reduce((acc, s) => acc + s.share, 0),
    ).toBeCloseTo(1.0, 6);
    expect(
      cfg.simulation.segments.light.reduce((acc, s) => acc + s.share, 0),
    ).toBeCloseTo(1.0, 6);
    expect(cfg.simulation.steps.every((s) => s.assumption)).toBe(true);
  });

  it("produces a monotonic 5-step funnel with ~42% baseline completion and selfie as biggest drop", () => {
    const cfg = getDefaultConfig();
    const cohort = simulateCohort({
      n: 20000,
      seed: 11,
      group: "control",
      selfieBoost: 0,
      config: cfg,
    });

    for (let i = 1; i < cohort.funnel.length; i++) {
      expect(cohort.funnel[i].users).toBeLessThanOrEqual(
        cohort.funnel[i - 1].users,
      );
      expect(cohort.funnel[i].overall).toBeGreaterThanOrEqual(0);
      expect(cohort.funnel[i].overall).toBeLessThanOrEqual(1);
    }

    expect(cohort.summary.overallCompletionRate).toBeGreaterThan(0.4);
    expect(cohort.summary.overallCompletionRate).toBeLessThan(0.45);
    expect(cohort.biggestDropStep.step).toBe("selfie");
  });

  it("enforces sequential KYC steps without bypassing checks", () => {
    const cfg = getDefaultConfig();
    const cohort = simulateCohort({
      n: 5000,
      seed: 11,
      group: "treatment",
      selfieBoost: 0.06,
      config: cfg,
    });

    expect(cohort.summary.requiredChecksBypassed).toBe(0);
    for (const user of cohort.sampleUsers) {
      if (user.review) expect(user.selfie).toBe(true);
      if (user.selfie) expect(user.id_check).toBe(true);
      if (user.id_check) expect(user.pan).toBe(true);
      if (user.pan) expect(user.otp).toBe(true);
    }
  });

  it("shows low-end phones and poor lighting hurt selfie and overall completion", () => {
    const cfg = getDefaultConfig();
    const cohort = simulateCohort({
      n: 20000,
      seed: 11,
      group: "control",
      selfieBoost: 0,
      config: cfg,
    });

    const lowPhone = cohort.byPhone.find((s) => s.key === "low")!;
    const midPhone = cohort.byPhone.find((s) => s.key === "mid")!;
    const highPhone = cohort.byPhone.find((s) => s.key === "high")!;
    expect(lowPhone.selfieConv).toBeLessThan(midPhone.selfieConv);
    expect(lowPhone.selfieConv).toBeLessThan(highPhone.selfieConv);
    expect(lowPhone.overallConv).toBeLessThan(highPhone.overallConv);

    const poorLight = cohort.byLight.find((s) => s.key === "poor")!;
    const goodLight = cohort.byLight.find((s) => s.key === "good")!;
    expect(poorLight.selfieConv).toBeLessThan(goodLight.selfieConv);
    expect(poorLight.overallConv).toBeLessThan(goodLight.overallConv);
  });

  it("passes A/A pipeline validation when no treatment change is applied", () => {
    const aa = runAaTest({ seed: 11, sampleSizePerGroup: 20000, alpha: 0.05 });
    expect(aa.pValue).toBeGreaterThanOrEqual(0.05);
    expect(aa.passed).toBe(true);
    expect(aa.multiSeedAudit.seedsTested).toBe(20);
  });

  it("reproduces ~+4pp lift and SHIP decision on default Experiment 4 parameters", () => {
    const run1 = runAbExperiment();
    const run2 = runAbExperiment();

    expect(run1.primaryTest.lift).toBe(run2.primaryTest.lift);
    expect(run1.primaryTest.lift).toBeGreaterThan(0.03);
    expect(run1.primaryTest.lift).toBeLessThan(0.05);
    expect(run1.primaryTest.pValue).toBeLessThan(0.0001);
    expect(run1.primaryTest.ci95[0]).toBeGreaterThan(0);
    expect(run1.guardrails.falseAcceptPassed).toBe(true);
    expect(run1.guardrails.supportContactsPassed).toBe(true);
    expect(run1.guardrails.allRequiredStepsEnforced).toBe(true);
    expect(run1.decision.verdict).toBe("SHIP");
  });

  it("returns KILL when lift is zero, test is underpowered, or false-accept guardrail fails", () => {
    const nullTreatment = runAbExperiment({
      seed: 11,
      sampleSizePerGroup: 20000,
      selfieBoost: 0,
    });
    expect(nullTreatment.decision.verdict).toBe("KILL");

    const underpowered = runAbExperiment({
      seed: 11,
      sampleSizePerGroup: 500,
      selfieBoost: 0.02,
    });
    expect(underpowered.primaryTest.isSignificant).toBe(false);
    expect(underpowered.decision.verdict).toBe("KILL");

    const unsafeBypass = runAbExperiment({
      seed: 11,
      sampleSizePerGroup: 10000,
      selfieBoost: 0.08,
      livenessBypassSeverity: 0.45,
    });
    expect(unsafeBypass.primaryTest.isSignificant).toBe(true);
    expect(unsafeBypass.guardrails.falseAcceptPassed).toBe(false);
    expect(unsafeBypass.decision.verdict).toBe("KILL");
  });

  it("returns ITERATE when lift is statistically significant but below practical MDE threshold", () => {
    const smallPracticalGain = runAbExperiment({
      seed: 11,
      sampleSizePerGroup: 50000,
      selfieBoost: 0.012,
    });
    expect(smallPracticalGain.primaryTest.isSignificant).toBe(true);
    expect(smallPracticalGain.primaryTest.lift * 100).toBeLessThan(1.5);
    expect(smallPracticalGain.decision.verdict).toBe("ITERATE");
  });
});
