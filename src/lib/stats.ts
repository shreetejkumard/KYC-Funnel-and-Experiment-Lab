import type { AbTestStats, SampleSizeResult } from "./types";

/**
 * Standard normal CDF Φ(z) using Abramowitz & Stegun approximation 7.1.26.
 * Maximum error < 1.5e-7.
 */
export function normalCdf(z: number): number {
  if (!Number.isFinite(z)) {
    return z < 0 ? 0 : 1;
  }
  const sign = z < 0 ? -1 : 1;
  const x = Math.abs(z) / Math.SQRT2;
  const t = 1 / (1 + 0.3275911 * x);
  const a1 = 0.254829592;
  const a2 = -0.284496736;
  const a3 = 1.421413741;
  const a4 = -1.453152027;
  const a5 = 1.061405429;

  const erf =
    1 -
    (((((a5 * t + a4) * t + a3) * t + a2) * t + a1) * t * Math.exp(-x * x));
  return 0.5 * (1 + sign * erf);
}

/**
 * Inverse standard normal CDF Φ⁻¹(p) using Peter John Acklam's rational approximation.
 * Relative error < 1.15e-9 across (0, 1).
 */
export function normalPpf(p: number): number {
  if (p <= 0 || p >= 1 || !Number.isFinite(p)) {
    throw new RangeError(`normalPpf requires 0 < p < 1, received ${p}`);
  }

  const a = [
    -3.969683028665376e1,
    2.209460984245205e2,
    -2.759285104469687e2,
    1.383577518672690e2,
    -3.066479806614716e1,
    2.506628277459239e0,
  ];
  const b = [
    -5.447609879822406e1,
    1.615858368580409e2,
    -1.556989798598866e2,
    6.680131188771972e1,
    -1.328068155288572e1,
  ];
  const c = [
    -7.784894002430293e-3,
    -3.223964580411365e-1,
    -2.400758277161838e0,
    -2.549732539343734e0,
    4.374664141464968e0,
    2.938163982698783e0,
  ];
  const d = [
    7.784695709041462e-3,
    3.224671290700398e-1,
    2.445134137142996e0,
    3.754408661907416e0,
  ];

  const plow = 0.02425;
  const phigh = 1 - plow;

  if (p < plow) {
    const q = Math.sqrt(-2 * Math.log(p));
    return (
      (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
      ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1)
    );
  }

  if (p > phigh) {
    const q = Math.sqrt(-2 * Math.log(1 - p));
    return -(
      (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
      ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1)
    );
  }

  const q = p - 0.5;
  const r = q * q;
  return (
    ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) *
      q) /
    (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1)
  );
}

/**
 * Two-proportion pooled Z-test and unpooled 95% confidence interval.
 * Matches the PDF's `ab_test(x1, n1, x2, n2)` specification on page 16.
 */
export function abTest(
  x1: number,
  n1: number,
  x2: number,
  n2: number,
  alpha = 0.05,
): AbTestStats {
  if (n1 <= 0 || n2 <= 0) {
    return {
      controlRate: 0,
      treatmentRate: 0,
      lift: 0,
      ci95: [0, 0],
      zScore: 0,
      pValue: 1,
      isSignificant: false,
    };
  }

  const p1 = x1 / n1;
  const p2 = x2 / n2;
  const pool = (x1 + x2) / (n1 + n2);
  const diff = p2 - p1;

  const sePool = Math.sqrt(pool * (1 - pool) * (1 / n1 + 1 / n2));
  const z = sePool > 0 ? diff / sePool : 0;
  const se = Math.sqrt((p1 * (1 - p1)) / n1 + (p2 * (1 - p2)) / n2);
  const zCrit = normalPpf(1 - alpha / 2);
  const pValue = sePool > 0 ? 2 * (1 - normalCdf(Math.abs(z))) : 1;

  return {
    controlRate: p1,
    treatmentRate: p2,
    lift: diff,
    ci95: [diff - zCrit * se, diff + zCrit * se],
    zScore: z,
    pValue,
    isSignificant: pValue < alpha,
  };
}

/**
 * Two-proportion sample size per group.
 * Matches the PDF's `sample_size(p1, lift, alpha=0.05, power=0.8)` formula on page 16.
 */
export function calculateSampleSize(
  baselineRate: number,
  mdeLift: number,
  alpha = 0.05,
  power = 0.8,
): SampleSizeResult {
  const p1 = Math.min(0.98, Math.max(0.01, baselineRate));
  const lift = Math.max(0.001, Math.min(0.99 - p1, mdeLift));
  const p2 = p1 + lift;
  const pbar = (p1 + p2) / 2;

  const za = normalPpf(1 - alpha / 2);
  const zb = normalPpf(power);

  const numerator =
    za * Math.sqrt(2 * pbar * (1 - pbar)) +
    zb * Math.sqrt(p1 * (1 - p1) + p2 * (1 - p2));
  const usersPerGroup = Math.ceil((numerator * numerator) / (lift * lift));

  return {
    baselineRate: p1,
    mdeLift: lift,
    alpha,
    power,
    usersPerGroup,
    totalUsers: usersPerGroup * 2,
  };
}
