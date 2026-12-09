"use client";

import {
  ArrowRight,
  Camera,
  CheckCircle2,
  RotateCcw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { BeforeAfterChart } from "./BeforeAfterChart";
import { FunnelChart } from "./FunnelChart";
import type { ExperimentResult } from "@/lib/types";

interface TabFixAndAbResultProps {
  result: ExperimentResult;
  seed: number;
  sampleSizePerGroup: number;
  selfieBoostPp: number;
  alpha: number;
  livenessBypassSeverity: number;
  isRunning: boolean;
  errorMsg: string | null;
  onUpdateAndRun: (overrides: {
    seed?: number;
    sampleSizePerGroup?: number;
    selfieBoost?: number;
    alpha?: number;
    livenessBypassSeverity?: number;
  }) => void;
  onResetDefaults: () => void;
  onGoToChecks: () => void;
}

export function TabFixAndAbResult({
  result,
  seed,
  sampleSizePerGroup,
  selfieBoostPp,
  alpha,
  livenessBypassSeverity,
  isRunning,
  errorMsg,
  onUpdateAndRun,
  onResetDefaults,
  onGoToChecks,
}: TabFixAndAbResultProps) {
  const {
    control,
    treatment,
    primaryTest,
    northStar24hTest,
    selfieStepTest,
    stepComparisons,
    segmentComparisons,
    guardrails,
    config,
  } = result;

  const liftPp = primaryTest.lift * 100;
  const ciLowPp = primaryTest.ci95[0] * 100;
  const ciHighPp = primaryTest.ci95[1] * 100;
  const extraApproved =
    treatment.summary.reviewCompleted - control.summary.reviewCompleted;

  const chartGroups = [
    {
      id: "overall",
      label: "All Signups Combined",
      beforePct: primaryTest.controlRate * 100,
      afterPct: primaryTest.treatmentRate * 100,
    },
    ...segmentComparisons.map((seg) => ({
      id: `${seg.dimension}-${seg.key}`,
      label: seg.label,
      beforePct: seg.controlOverall * 100,
      afterPct: seg.treatmentOverall * 100,
    })),
  ];

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 rounded-2xl border border-[#e4ded1] bg-white px-5 py-4 shadow-[0_1px_2px_rgba(28,25,23,0.04)]">
        <div className="space-y-0.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#1b5e3f]">
            Step 2: What We Changed &amp; Before/After Result
          </p>
          <p className="text-sm sm:text-base font-semibold text-[#1c1917]">
            We improved Step 4 (Selfie &amp; Liveness) with live lighting help and
            auto-capture. Overall KYC completion rose from{" "}
            {(primaryTest.controlRate * 100).toFixed(1)}% to{" "}
            {(primaryTest.treatmentRate * 100).toFixed(1)}% (
            {extraApproved >= 0 ? "+" : ""}
            {extraApproved.toLocaleString()} users).
          </p>
        </div>
        <button
          type="button"
          onClick={onGoToChecks}
          className="inline-flex items-center gap-1.5 self-start md:self-center shrink-0 rounded-xl bg-[#1b5e3f] px-4 py-2 text-xs font-semibold text-white hover:bg-[#144830] transition-colors cursor-pointer"
        >
          Next: Safety Checks &amp; Decision
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* What We Actually Changed (Old Flow vs New Selfie Guide) */}
      <section className="rounded-2xl border border-[#e4ded1] bg-white p-5 sm:p-6 shadow-[0_1px_2px_rgba(28,25,23,0.04)]">
        <div className="mb-4">
          <h2 className="text-lg font-bold text-[#1c1917]">
            What Changed in the Product? (Old Flow vs New Fix)
          </h2>
          <p className="text-sm text-[#57534e]">
            Steps 1, 2, 3, and 5 stay untouched. Only the user experience on
            Step 4 (Selfie &amp; Liveness) was improved, with zero checks skipped.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-xl border border-[#e4ded1] bg-[#faf8f4] p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#57534e]">
                <Camera className="w-4 h-4" />
                Group A: Old Flow ({control.summary.sampleSize.toLocaleString()}{" "}
                users)
              </span>
              <span className="rounded-full bg-[#eae4d7] px-2.5 py-0.5 text-xs font-mono font-semibold text-[#57534e]">
                {(primaryTest.controlRate * 100).toFixed(1)}% finish
              </span>
            </div>
            <ul className="space-y-1.5 text-xs text-[#57534e] list-disc pl-4">
              <li>Plain camera screen with no feedback on room brightness.</li>
              <li>
                Users in dim rooms or on low-end phones press capture manually,
                causing blur and repeated failures.
              </li>
              <li>
                Average retries: {control.summary.avgSelfieRetries.toFixed(2)}{" "}
                tries per user.
              </li>
            </ul>
          </div>

          <div className="rounded-xl border border-[#b8dac4] bg-[#e8f3ec]/45 p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#1b5e3f]">
                <Sparkles className="w-4 h-4" />
                Group B: New Selfie Guide (
                {treatment.summary.sampleSize.toLocaleString()} users)
              </span>
              <span className="rounded-full bg-[#e8f3ec] border border-[#b8dac4] px-2.5 py-0.5 text-xs font-mono font-semibold text-[#1b5e3f]">
                {(primaryTest.treatmentRate * 100).toFixed(1)}% finish
              </span>
            </div>
            <ul className="space-y-1.5 text-xs text-[#154b32] list-disc pl-4">
              <li>
                <strong>Live Lighting Prompt:</strong> Warns users in dim rooms to
                face brighter light before capturing.
              </li>
              <li>
                <strong>Auto-Capture Framing:</strong> Snaps automatically once
                face focus and framing are steady, helping low-end phones.
              </li>
              <li>
                <strong>Strict Compliance:</strong> All 5 checks remain mandatory
                (retries drop to {treatment.summary.avgSelfieRetries.toFixed(2)}).
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* Live Interactive Controls */}
      <section className="rounded-2xl border border-[#e4ded1] bg-white p-5 shadow-[0_1px_2px_rgba(28,25,23,0.04)] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-[#1c1917]">
              Adjust Experiment Settings (Updates Live)
            </h3>
            <p className="text-xs text-[#57534e]">
              Change any option below to immediately test different sample sizes,
              fix strengths, or unsafe shortcuts.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {isRunning && (
              <span className="text-xs font-medium text-[#1b5e3f]">
                Updating results...
              </span>
            )}
            <button
              type="button"
              disabled={isRunning}
              onClick={onResetDefaults}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#e4ded1] bg-[#faf8f4] px-3 py-1.5 text-xs font-semibold text-[#1c1917] hover:bg-[#f3efe6] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Default
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
          <label className="block text-xs">
            <span className="font-semibold text-[#57534e] block mb-1">
              Users per Group
            </span>
            <select
              value={sampleSizePerGroup}
              onChange={(e) =>
                onUpdateAndRun({ sampleSizePerGroup: Number(e.target.value) })
              }
              className="w-full rounded-lg border border-[#e4ded1] bg-[#faf8f4] px-2.5 py-2 text-xs font-medium text-[#1c1917] cursor-pointer"
            >
              <option value={800}>800 users (Too Small)</option>
              <option value={9041}>9,041 users (Minimum Needed)</option>
              <option value={20000}>20,000 users (Default)</option>
              <option value={40000}>40,000 users (Extra Large)</option>
            </select>
          </label>

          <label className="block text-xs">
            <div className="flex justify-between font-semibold text-[#57534e] mb-1">
              <span>Selfie Fix Improvement</span>
              <span className="font-mono text-[#1b5e3f] tabular-nums">
                {selfieBoostPp >= 0 ? "+" : ""}
                {selfieBoostPp.toFixed(1)}%
              </span>
            </div>
            <input
              type="range"
              min={-4}
              max={12}
              step={0.5}
              value={selfieBoostPp}
              onChange={(e) =>
                onUpdateAndRun({ selfieBoost: Number(e.target.value) / 100 })
              }
              className="w-full cursor-pointer"
            />
          </label>

          <label className="block text-xs">
            <span className="font-semibold text-[#57534e] block mb-1">
              Confidence Level Required
            </span>
            <select
              value={alpha}
              onChange={(e) =>
                onUpdateAndRun({ alpha: Number(e.target.value) })
              }
              className="w-full rounded-lg border border-[#e4ded1] bg-[#faf8f4] px-2.5 py-2 text-xs font-medium text-[#1c1917] cursor-pointer"
            >
              <option value={0.05}>95% confidence (Standard)</option>
              <option value={0.01}>99% confidence (Strict)</option>
            </select>
          </label>

          <label className="block text-xs">
            <span className="font-semibold text-[#57534e] block mb-1">
              Simulation Run #
            </span>
            <input
              type="number"
              min={1}
              max={99999}
              value={seed}
              onChange={(e) =>
                onUpdateAndRun({
                  seed: Math.max(1, Number(e.target.value) || 11),
                })
              }
              className="w-full rounded-lg border border-[#e4ded1] bg-[#faf8f4] px-3 py-1.5 font-mono text-sm text-[#1c1917]"
            />
          </label>

          <label className="block text-xs">
            <span className="font-semibold text-[#57534e] block mb-1">
              Safety Check Mode
            </span>
            <select
              value={livenessBypassSeverity}
              onChange={(e) =>
                onUpdateAndRun({
                  livenessBypassSeverity: Number(e.target.value),
                })
              }
              className="w-full rounded-lg border border-[#e4ded1] bg-[#faf8f4] px-2.5 py-2 text-xs font-medium text-[#1c1917] cursor-pointer"
            >
              <option value={0}>Normal (Checks Stay Strict)</option>
              <option value={0.45}>Unsafe Shortcut (Weak Check)</option>
            </select>
          </label>
        </div>

        {errorMsg && (
          <p className="text-xs font-medium text-[#b83b2b]">{errorMsg}</p>
        )}
      </section>

      {/* 4 Clear Before vs After Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-[#b8dac4] bg-[#e8f3ec]/50 p-4">
          <div className="text-xs font-semibold text-[#154b32]">
            Overall KYC Completion
          </div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-[#1b5e3f]">
            {liftPp >= 0 ? "+" : ""}
            {liftPp.toFixed(2)}% points
          </div>
          <div className="mt-1 text-xs font-mono text-[#57534e] tabular-nums">
            {(primaryTest.controlRate * 100).toFixed(1)}% to{" "}
            {(primaryTest.treatmentRate * 100).toFixed(1)}%
          </div>
          <div className="mt-1 text-[11px] text-[#154b32]">
            Likely range: {ciLowPp >= 0 ? "+" : ""}
            {ciLowPp.toFixed(1)}% to {ciHighPp >= 0 ? "+" : ""}
            {ciHighPp.toFixed(1)}%
          </div>
        </div>

        <div className="rounded-2xl border border-[#e4ded1] bg-white p-4">
          <div className="text-xs font-semibold text-[#57534e]">
            Finished Within 24 Hours
          </div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-[#1c1917]">
            {northStar24hTest.lift >= 0 ? "+" : ""}
            {(northStar24hTest.lift * 100).toFixed(2)}% points
          </div>
          <div className="mt-1 text-xs font-mono text-[#57534e] tabular-nums">
            {(northStar24hTest.controlRate * 100).toFixed(1)}% to{" "}
            {(northStar24hTest.treatmentRate * 100).toFixed(1)}%
          </div>
          <div className="mt-1 text-[11px] text-[#78716c]">
            Main 24-hour completion goal
          </div>
        </div>

        <div className="rounded-2xl border border-[#e4ded1] bg-white p-4">
          <div className="text-xs font-semibold text-[#57534e]">
            Selfie Step Pass Rate
          </div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-[#1c1917]">
            {selfieStepTest.lift >= 0 ? "+" : ""}
            {(selfieStepTest.lift * 100).toFixed(2)}% points
          </div>
          <div className="mt-1 text-xs font-mono text-[#57534e] tabular-nums">
            {(selfieStepTest.controlRate * 100).toFixed(1)}% to{" "}
            {(selfieStepTest.treatmentRate * 100).toFixed(1)}%
          </div>
          <div className="mt-1 text-[11px] text-[#78716c] font-mono tabular-nums">
            Avg retries changed by {guardrails.selfieRetriesDelta >= 0 ? "+" : ""}
            {guardrails.selfieRetriesDelta.toFixed(2)}
          </div>
        </div>

        <div
          className={`rounded-2xl border p-4 ${
            guardrails.falseAcceptPassed && guardrails.supportContactsPassed
              ? "border-[#e4ded1] bg-white"
              : "border-[#f2beb7] bg-[#fdeeed]"
          }`}
        >
          <div className="flex items-center justify-between text-xs font-semibold text-[#57534e]">
            <span>Safety &amp; Support</span>
            <ShieldCheck className="w-4 h-4 text-[#1b5e3f]" />
          </div>
          <div className="mt-1.5 space-y-1 text-xs font-mono tabular-nums">
            <div className="flex justify-between">
              <span className="text-[#57534e]">Wrong Approvals:</span>
              <strong
                className={
                  guardrails.falseAcceptPassed
                    ? "text-[#1b5e3f]"
                    : "text-[#b83b2b]"
                }
              >
                {guardrails.falseAcceptDeltaPctPoints >= 0 ? "+" : ""}
                {guardrails.falseAcceptDeltaPctPoints.toFixed(3)}%
              </strong>
            </div>
            <div className="flex justify-between">
              <span className="text-[#57534e]">Support / 100:</span>
              <strong
                className={
                  guardrails.supportContactsPassed
                    ? "text-[#1b5e3f]"
                    : "text-[#b83b2b]"
                }
              >
                {guardrails.supportContactsDeltaPer100 >= 0 ? "+" : ""}
                {guardrails.supportContactsDeltaPer100.toFixed(2)}
              </strong>
            </div>
            <div className="flex justify-between">
              <span className="text-[#57534e]">Finish Time:</span>
              <strong className="text-[#1c1917]">
                {guardrails.timeToFinishDeltaMinutes >= 0 ? "+" : ""}
                {guardrails.timeToFinishDeltaMinutes.toFixed(2)} min
              </strong>
            </div>
          </div>
        </div>
      </div>

      {/* Clean Grouped Before vs After Chart (Zero Overlapping Text) */}
      <section className="rounded-2xl border border-[#e4ded1] bg-white p-5 sm:p-6 shadow-[0_1px_2px_rgba(28,25,23,0.04)] space-y-4">
        <div>
          <h3 className="text-lg font-bold text-[#1c1917]">
            Before vs After by User Group
          </h3>
          <p className="text-sm text-[#57534e]">
            Verifies that every phone and lighting group improved, rather than
            one group hiding a drop in another.
          </p>
        </div>

        <BeforeAfterChart
          groups={chartGroups}
          overallLiftPp={liftPp}
          ciLowPp={ciLowPp}
          ciHighPp={ciHighPp}
          minGoalPp={config.experiment.decisionRules.minPracticalLiftPctPoints}
        />
      </section>

      {/* Step-by-Step Comparison Overlay */}
      <section className="rounded-2xl border border-[#e4ded1] bg-white p-5 sm:p-6 shadow-[0_1px_2px_rgba(28,25,23,0.04)] space-y-5">
        <div>
          <h3 className="text-lg font-bold text-[#1c1917]">
            Step-by-Step Comparison (Proof No Check Was Skipped)
          </h3>
          <p className="text-sm text-[#57534e]">
            Steps 1 to 3 behave almost identically in both groups. The lift
            starts cleanly at Step 4 (Selfie &amp; Liveness) and carries through
            Step 5 (Final Review).
          </p>
        </div>

        <FunnelChart
          controlFunnel={control.funnel}
          treatmentFunnel={treatment.funnel}
          showComparison
        />

        <div className="overflow-x-auto rounded-xl border border-[#e4ded1]">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#f3efe6] border-b border-[#e4ded1] text-[10px] font-semibold uppercase tracking-wider text-[#57534e]">
                <th className="py-2.5 px-3.5">Mandatory KYC Step</th>
                <th className="py-2.5 px-3.5 text-right">Old Step Pass</th>
                <th className="py-2.5 px-3.5 text-right">New Step Pass</th>
                <th className="py-2.5 px-3.5 text-right">Old Overall</th>
                <th className="py-2.5 px-3.5 text-right">New Overall</th>
                <th className="py-2.5 px-3.5 text-right">Net Gain</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e4ded1] font-mono tabular-nums">
              {stepComparisons.map((row) => (
                <tr key={row.step} className="hover:bg-[#faf8f4]">
                  <td className="py-2.5 px-3.5 font-sans font-semibold text-[#1c1917]">
                    <span className="inline-flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#1b5e3f]" />
                      {row.label}
                    </span>
                  </td>
                  <td className="py-2.5 px-3.5 text-right text-[#57534e]">
                    {(row.controlStepConv * 100).toFixed(1)}%
                  </td>
                  <td className="py-2.5 px-3.5 text-right text-[#1c1917]">
                    {(row.treatmentStepConv * 100).toFixed(1)}%
                  </td>
                  <td className="py-2.5 px-3.5 text-right text-[#57534e]">
                    {(row.controlOverall * 100).toFixed(1)}%
                  </td>
                  <td className="py-2.5 px-3.5 text-right font-semibold text-[#1c1917]">
                    {(row.treatmentOverall * 100).toFixed(1)}%
                  </td>
                  <td
                    className={`py-2.5 px-3.5 text-right font-semibold ${
                      row.overallLift > 0.005
                        ? "text-[#1b5e3f]"
                        : "text-[#57534e]"
                    }`}
                  >
                    {row.overallLift >= 0 ? "+" : ""}
                    {(row.overallLift * 100).toFixed(1)}% points
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
