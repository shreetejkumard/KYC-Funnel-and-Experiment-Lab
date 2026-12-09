import { describe, expect, it } from "vitest";
import { abTest, calculateSampleSize, normalCdf, normalPpf } from "../stats";

describe("statistical utilities", () => {
  it("computes normal CDF accurately at key z-scores", () => {
    expect(normalCdf(0)).toBeCloseTo(0.5, 6);
    expect(normalCdf(1.959964)).toBeCloseTo(0.975, 5);
    expect(normalCdf(-1.959964)).toBeCloseTo(0.025, 5);
  });

  it("computes normal PPF (inverse CDF) accurately", () => {
    expect(normalPpf(0.5)).toBeCloseTo(0, 6);
    expect(normalPpf(0.975)).toBeCloseTo(1.959964, 5);
    expect(normalPpf(0.8)).toBeCloseTo(0.841621, 5);
  });

  it("matches PDF sample_size(0.35, 0.02) expectation (~9,000 per group)", () => {
    const res = calculateSampleSize(0.35, 0.02, 0.05, 0.8);
    expect(res.usersPerGroup).toBe(9041);
    expect(res.totalUsers).toBe(18082);
  });

  it("computes two-proportion z-test and 95% confidence interval", () => {
    const res = abTest(8500, 20000, 9300, 20000);
    expect(res.controlRate).toBeCloseTo(0.425, 6);
    expect(res.treatmentRate).toBeCloseTo(0.465, 6);
    expect(res.lift).toBeCloseTo(0.04, 6);
    expect(res.ci95[0]).toBeGreaterThan(0.03);
    expect(res.ci95[1]).toBeLessThan(0.05);
    expect(res.pValue).toBeLessThan(0.0001);
    expect(res.isSignificant).toBe(true);
  });

  it("handles degenerate zero/full proportion cases without NaN", () => {
    const zeroCase = abTest(0, 100, 0, 100);
    expect(zeroCase.pValue).toBe(1);
    expect(Number.isNaN(zeroCase.zScore)).toBe(false);

    const fullCase = abTest(100, 100, 100, 100);
    expect(fullCase.pValue).toBe(1);
    expect(Number.isNaN(fullCase.zScore)).toBe(false);
  });
});
