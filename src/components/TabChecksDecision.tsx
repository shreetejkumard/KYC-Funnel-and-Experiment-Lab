"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  RotateCcw,
  ShieldAlert,
  SlidersHorizontal,
  XCircle,
} from "lucide-react";
import { PowerCurveChart } from "./PowerCurveChart";
import { calculateSampleSize } from "@/lib/stats";
import type { ExperimentResult, SampleSizeResult } from "@/lib/types";

interface TabChecksDecisionProps {
  result: ExperimentResult;
  onApplyPreset: (preset: {
    sampleSizePerGroup?: number;
    selfieBoost?: number;
    livenessBypassSeverity?: number;
    seed?: number;
  }) => void;
  onResetDefaults: () => void;
}

export function TabChecksDecision({
  result,
  onApplyPreset,
  onResetDefaults,
}: TabChecksDecisionProps) {
  const { aaTest, powerCalculation, decision, failureModes, params } = result;

  // Interactive Sample Size Calculator state
  const [calcBaseline, setCalcBaseline] = useState(
    Math.round(powerCalculation.baselineRate * 100),
  );
  const [calcMde, setCalcMde] = useState(
    Math.round(powerCalculation.mdeLift * 1000) / 10,
  );
  const [calcAlpha, setCalcAlpha] = useState(powerCalculation.alpha);
  const [calcPower, setCalcPower] = useState(powerCalculation.power);
  const [calcResult, setCalcResult] =
    useState<SampleSizeResult>(powerCalculation);
  const [calcCurve, setCalcCurve] = useState<SampleSizeResult[]>(() => {
    const lifts = [0.01, 0.015, 0.02, 0.03, 0.04, 0.05, 0.06, 0.08];
    return lifts.map((l) =>
      calculateSampleSize(
        powerCalculation.baselineRate,
        l,
        powerCalculation.alpha,
        powerCalculation.power,
      ),
    );
  });
  const [calcLoading, setCalcLoading] = useState(false);

  // Interactive selection among the 20 A/A sanity runs
  const [selectedRunIdx, setSelectedRunIdx] = useState<number | null>(null);
  const selectedAuditRun =
    selectedRunIdx !== null ? aaTest.multiSeedAudit.runs[selectedRunIdx] : null;

  async function recomputeSampleSize(
    nextBaseline: number,
    nextMde: number,
    nextAlpha: number,
    nextPower: number,
  ) {
    setCalcLoading(true);
    try {
      const res = await fetch("/api/sample-size", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          baselineRate: nextBaseline / 100,
          mdeLift: nextMde / 100,
          alpha: nextAlpha,
          power: nextPower,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          current: SampleSizeResult;
          curve: SampleSizeResult[];
        };
        setCalcResult(data.current);
        setCalcCurve(data.curve);
      }
    } finally {
      setCalcLoading(false);
    }
  }

  const verdictStyle =
    decision.verdict === "SHIP"
      ? "border-[#b8dac4] bg-[#e8f3ec] text-[#1b5e3f]"
      : decision.verdict === "ITERATE"
        ? "border-[#f3cfa0] bg-[#fef4e4] text-[#92400e]"
        : "border-[#f2beb7] bg-[#fdeeed] text-[#992b1e]";

  return (
    <div className="space-y-6">
      {/* 1. Final Decision & 6 Pre-Committed Rules */}
      <section className="rounded-2xl border border-[#e4ded1] bg-white p-5 sm:p-6 shadow-[0_1px_2px_rgba(28,25,23,0.04)] space-y-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#1b5e3f]">
              Step 3: Trust Checks &amp; Launch Decision
            </p>
            <h2 className="text-lg sm:text-xl font-bold text-[#1c1917] mt-0.5">
              {decision.headline}
            </h2>
            <p className="text-sm text-[#57534e] mt-1">{decision.rationale}</p>
          </div>
          <div
            className={`shrink-0 rounded-xl border px-5 py-3 text-center ${verdictStyle}`}
          >
            <div className="text-[10px] font-semibold uppercase tracking-wider opacity-80">
              Final Decision
            </div>
            <div className="text-2xl font-bold tracking-wide">
              {decision.verdict}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {decision.checks.map((chk) => (
            <div
              key={chk.id}
              className={`rounded-xl border px-3.5 py-3 flex items-start justify-between gap-2 text-xs ${
                chk.passed
                  ? "border-[#e4ded1] bg-[#faf8f4]"
                  : "border-[#f2beb7] bg-[#fdeeed]"
              }`}
            >
              <div>
                <div className="font-semibold text-[#1c1917]">{chk.label}</div>
                <div className="font-mono text-[11px] text-[#57534e] mt-1 tabular-nums">
                  Result: <strong>{chk.actual}</strong>
                </div>
                <div className="text-[11px] text-[#78716c] mt-0.5">
                  Rule: {chk.threshold}
                </div>
              </div>
              {chk.passed ? (
                <CheckCircle2 className="w-4 h-4 text-[#1b5e3f] shrink-0 mt-0.5" />
              ) : (
                <XCircle className="w-4 h-4 text-[#b83b2b] shrink-0 mt-0.5" />
              )}
            </div>
          ))}
        </div>
      </section>

      {/* 2. Check 1: Did We Test Enough Users? (Sample Size Calculator) */}
      <section className="rounded-2xl border border-[#e4ded1] bg-white p-5 sm:p-6 shadow-[0_1px_2px_rgba(28,25,23,0.04)]">
        <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#1b5e3f]">
              Check 1: Sample Size Planning
            </span>
            <h3 className="text-lg font-bold text-[#1c1917] mt-0.5">
              How Many Users Do We Need Before Starting?
            </h3>
            <p className="text-sm text-[#57534e]">
              To reliably spot a small +{calcMde.toFixed(1)}% point improvement
              from a {calcBaseline}% starting rate, you need{" "}
              <strong>{calcResult.usersPerGroup.toLocaleString()}</strong> users
              per group. Our active test uses{" "}
              <strong>{params.sampleSizePerGroup.toLocaleString()}</strong> per
              group.
            </p>
          </div>
          <div className="rounded-xl border border-[#b8dac4] bg-[#e8f3ec] px-4 py-2.5 text-right">
            <div className="text-[11px] font-medium text-[#154b32]">
              Users Needed per Group {calcLoading ? "(updating...)" : ""}
            </div>
            <div className="text-2xl font-bold font-mono tabular-nums text-[#1b5e3f]">
              {calcResult.usersPerGroup.toLocaleString()}
            </div>
            <div className="text-[11px] font-mono tabular-nums text-[#57534e]">
              Total across both groups: {calcResult.totalUsers.toLocaleString()}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-5 grid grid-cols-2 gap-3">
            <label className="rounded-xl border border-[#e4ded1] bg-[#faf8f4] p-3 text-xs">
              <span className="block font-semibold text-[#57534e] mb-1">
                Current Finish Rate (%)
              </span>
              <input
                type="number"
                min={5}
                max={90}
                step={1}
                value={calcBaseline}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setCalcBaseline(val);
                  if (val >= 5 && val <= 90) {
                    void recomputeSampleSize(val, calcMde, calcAlpha, calcPower);
                  }
                }}
                className="w-full rounded-lg border border-[#e4ded1] bg-white px-2.5 py-1.5 font-mono text-sm text-[#1c1917]"
              />
            </label>

            <label className="rounded-xl border border-[#e4ded1] bg-[#faf8f4] p-3 text-xs">
              <span className="block font-semibold text-[#57534e] mb-1">
                Smallest Gain to Spot (%)
              </span>
              <input
                type="number"
                min={0.5}
                max={15}
                step={0.5}
                value={calcMde}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setCalcMde(val);
                  if (val >= 0.5 && val <= 15) {
                    void recomputeSampleSize(calcBaseline, val, calcAlpha, calcPower);
                  }
                }}
                className="w-full rounded-lg border border-[#e4ded1] bg-white px-2.5 py-1.5 font-mono text-sm text-[#1c1917]"
              />
            </label>

            <label className="rounded-xl border border-[#e4ded1] bg-[#faf8f4] p-3 text-xs">
              <span className="block font-semibold text-[#57534e] mb-1">
                Confidence Level
              </span>
              <select
                value={calcAlpha}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setCalcAlpha(val);
                  void recomputeSampleSize(calcBaseline, calcMde, val, calcPower);
                }}
                className="w-full rounded-lg border border-[#e4ded1] bg-white px-2.5 py-1.5 text-xs font-medium text-[#1c1917] cursor-pointer"
              >
                <option value={0.05}>95% (Standard)</option>
                <option value={0.01}>99% (Strict)</option>
              </select>
            </label>

            <label className="rounded-xl border border-[#e4ded1] bg-[#faf8f4] p-3 text-xs">
              <span className="block font-semibold text-[#57534e] mb-1">
                Detection Reliability
              </span>
              <select
                value={calcPower}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setCalcPower(val);
                  void recomputeSampleSize(calcBaseline, calcMde, calcAlpha, val);
                }}
                className="w-full rounded-lg border border-[#e4ded1] bg-white px-2.5 py-1.5 text-xs font-medium text-[#1c1917] cursor-pointer"
              >
                <option value={0.8}>80% (Standard)</option>
                <option value={0.9}>90% (High)</option>
              </select>
            </label>
          </div>

          <div className="lg:col-span-7 rounded-xl border border-[#e4ded1] bg-[#faf8f4] p-3">
            <PowerCurveChart
              curve={calcCurve}
              activeMdeLift={calcResult.mdeLift}
              activeUsersPerGroup={calcResult.usersPerGroup}
            />
          </div>
        </div>
      </section>

      {/* 3. Check 2: System Sanity Check (A/A Test with 20 CLICKABLE Runs) */}
      <section className="rounded-2xl border border-[#e4ded1] bg-white p-5 sm:p-6 shadow-[0_1px_2px_rgba(28,25,23,0.04)] space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#57534e]">
              Check 2: System Sanity Check (A/A Test)
            </span>
            <h3 className="text-lg font-bold text-[#1c1917] mt-0.5">
              Compare Two Identical Groups (Group A1 vs Group A2, No Fix Applied)
            </h3>
            <p className="text-sm text-[#57534e]">
              Both groups get the exact same old selfie screen. Neither should
              win. If one wins, the split logic is broken.
            </p>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold ${
              (selectedAuditRun ? !selectedAuditRun.significant : aaTest.passed)
                ? "border border-[#b8dac4] bg-[#e8f3ec] text-[#1b5e3f]"
                : "border border-[#f2beb7] bg-[#fdeeed] text-[#992b1e]"
            }`}
          >
            {(selectedAuditRun ? !selectedAuditRun.significant : aaTest.passed) ? (
              <CheckCircle2 className="w-4 h-4" />
            ) : (
              <XCircle className="w-4 h-4" />
            )}
            {(selectedAuditRun ? !selectedAuditRun.significant : aaTest.passed)
              ? "PASSED (No Fake Winner)"
              : "RANDOM FALSE ALARM (< 0.05)"}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div className="rounded-xl border border-[#e4ded1] bg-[#faf8f4] p-3">
            <div className="text-[11px] text-[#78716c]">
              {selectedAuditRun
                ? `Run #${selectedRunIdx! + 1} Group A1`
                : "Group A1 Finish Rate"}
            </div>
            <div className="text-lg font-bold font-mono tabular-nums text-[#1c1917]">
              {(
                (selectedAuditRun
                  ? selectedAuditRun.a1Rate
                  : aaTest.groupA1Rate) * 100
              ).toFixed(2)}
              %
            </div>
          </div>
          <div className="rounded-xl border border-[#e4ded1] bg-[#faf8f4] p-3">
            <div className="text-[11px] text-[#78716c]">
              {selectedAuditRun
                ? `Run #${selectedRunIdx! + 1} Group A2`
                : "Group A2 Finish Rate"}
            </div>
            <div className="text-lg font-bold font-mono tabular-nums text-[#1c1917]">
              {(
                (selectedAuditRun
                  ? selectedAuditRun.a2Rate
                  : aaTest.groupA2Rate) * 100
              ).toFixed(2)}
              %
            </div>
          </div>
          <div className="rounded-xl border border-[#e4ded1] bg-[#faf8f4] p-3">
            <div className="text-[11px] text-[#78716c]">Difference</div>
            <div className="text-lg font-bold font-mono tabular-nums text-[#1c1917]">
              {(selectedAuditRun ? selectedAuditRun.diff : aaTest.diff) >= 0
                ? "+"
                : ""}
              {(
                (selectedAuditRun ? selectedAuditRun.diff : aaTest.diff) * 100
              ).toFixed(2)}
              % points
            </div>
          </div>
          <div className="rounded-xl border border-[#e4ded1] bg-[#faf8f4] p-3">
            <div className="text-[11px] text-[#78716c]">
              p-value (Need &gt;= 0.05 to Pass)
            </div>
            <div className="text-lg font-bold font-mono tabular-nums text-[#1c1917]">
              {(selectedAuditRun
                ? selectedAuditRun.pValue
                : aaTest.pValue
              ).toFixed(3)}
            </div>
          </div>
        </div>

        {/* 20 Interactive Clickable A/A Run Tiles */}
        <div className="rounded-xl border border-[#e4ded1] bg-[#faf8f4] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-[#1c1917]">
              Click any of the 20 test runs below to inspect its A1 vs A2 numbers (shows p-value):
            </span>
            <div className="flex items-center gap-3 font-mono text-[#57534e] tabular-nums">
              <span>
                False alarms: {aaTest.multiSeedAudit.falsePositivesAtAlpha05} /{" "}
                {aaTest.multiSeedAudit.seedsTested}
              </span>
              {selectedAuditRun && (
                <button
                  type="button"
                  onClick={() => setSelectedRunIdx(null)}
                  className="rounded-md border border-[#e4ded1] bg-white px-2 py-0.5 font-sans text-[11px] font-semibold text-[#1c1917] hover:bg-[#f3efe6] cursor-pointer"
                >
                  Show Main Run (#{params.seed})
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
            {aaTest.multiSeedAudit.runs.map((run, idx) => {
              const isSelected = selectedRunIdx === idx;
              return (
                <button
                  key={run.seed}
                  type="button"
                  onClick={() =>
                    setSelectedRunIdx(isSelected ? null : idx)
                  }
                  className={`rounded-lg px-2 py-2 text-center font-mono transition-all cursor-pointer border ${
                    isSelected
                      ? "bg-[#1c1917] border-[#1c1917] text-white"
                      : run.significant
                        ? "bg-[#fdeeed] border-[#f2beb7] text-[#992b1e] hover:border-[#b83b2b]"
                        : "bg-white border-[#e4ded1] text-[#1c1917] hover:border-[#1b5e3f]"
                  }`}
                >
                  <div className="text-[9px] font-sans opacity-70">
                    Run {idx + 1}
                  </div>
                  <div className="text-xs font-semibold tabular-nums">
                    p={run.pValue.toFixed(2)}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. Check 3: 3 Ways Experiments Go Wrong (Plain Human Language) */}
      <section className="rounded-2xl border border-[#e4ded1] bg-white p-5 sm:p-6 shadow-[0_1px_2px_rgba(28,25,23,0.04)]">
        <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#b45309]">
              Check 3: Guardrails Against Common Traps
            </span>
            <h3 className="text-lg font-bold text-[#1c1917] mt-0.5">
              3 Ways an Experiment Can Fool You
            </h3>
            <p className="text-sm text-[#57534e]">
              Try clicking the failure test buttons below to watch the live
              decision at the top switch to KILL.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                onApplyPreset({
                  sampleSizePerGroup: 800,
                  selfieBoost: 0.03,
                  livenessBypassSeverity: 0,
                })
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#f3cfa0] bg-[#fef4e4] px-3 py-1.5 text-xs font-semibold text-[#92400e] hover:bg-[#fde8c8] transition-colors cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Try Failure: Too Few Users (800)
            </button>
            <button
              type="button"
              onClick={() =>
                onApplyPreset({
                  sampleSizePerGroup: 20000,
                  selfieBoost: 0.08,
                  livenessBypassSeverity: 0.45,
                })
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#f2beb7] bg-[#fdeeed] px-3 py-1.5 text-xs font-semibold text-[#992b1e] hover:bg-[#fadbd8] transition-colors cursor-pointer"
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              Try Failure: Unsafe Shortcut
            </button>
            <button
              type="button"
              onClick={onResetDefaults}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#b8dac4] bg-[#e8f3ec] px-3 py-1.5 text-xs font-semibold text-[#1b5e3f] hover:bg-[#d7ebdf] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Restore Healthy Test
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {failureModes.map((fm) => (
            <div
              key={fm.id}
              className="rounded-xl border border-[#e4ded1] bg-[#faf8f4] p-4 flex flex-col justify-between space-y-3"
            >
              <div className="space-y-2">
                <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#92400e]">
                  <AlertTriangle className="w-3.5 h-3.5 text-[#b45309]" />
                  {fm.mistakeCategory}
                </div>
                <h4 className="text-sm font-bold text-[#1c1917]">{fm.title}</h4>
                <p className="text-xs text-[#57534e] leading-relaxed">
                  {fm.summary}
                </p>
              </div>
              <div className="space-y-2 pt-2 border-t border-[#e4ded1]">
                <div className="rounded-lg bg-white border border-[#e4ded1] px-2.5 py-1.5 text-[11px] font-mono tabular-nums text-[#1c1917]">
                  {fm.metricsLabel}
                </div>
                <div className="text-xs font-semibold text-[#992b1e]">
                  {fm.outcome}
                </div>
                <p className="text-[11px] text-[#57534e] leading-relaxed">
                  <strong>Rule:</strong> {fm.lesson}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
