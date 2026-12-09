"use client";

import { useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  ShieldCheck,
  Users,
} from "lucide-react";
import { CohortLedger, type CohortFilters } from "./CohortLedger";
import { FunnelChart } from "./FunnelChart";
import type {
  ExperimentResult,
  LightingCondition,
  PhoneTier,
  StepId,
} from "@/lib/types";

interface TabFunnelSegmentsProps {
  result: ExperimentResult;
  onGoToFix: () => void;
}

export function TabFunnelSegments({
  result,
  onGoToFix,
}: TabFunnelSegmentsProps) {
  const [showInspector, setShowInspector] = useState(false);
  const [selectedStep, setSelectedStep] = useState<"start" | StepId | null>(
    null,
  );
  const [selectedPhone, setSelectedPhone] = useState<PhoneTier | null>(null);
  const [selectedLight, setSelectedLight] = useState<LightingCondition | null>(
    null,
  );
  const [filters, setFilters] = useState<CohortFilters>({
    group: "control",
    phone: "all",
    light: "all",
    outcome: "all",
  });

  const { control, treatment, config } = result;
  const s = control.summary;
  const drop = control.biggestDropStep;

  const lowPhonePenaltyPp = (
    config.simulation.segments.phone.find((p) => p.id === "low")!
      .selfiePenalty * 100
  ).toFixed(0);
  const poorLightPenaltyPp = (
    config.simulation.segments.light.find((l) => l.id === "poor")!
      .selfiePenalty * 100
  ).toFixed(0);

  function handleSelectStep(step: "start" | StepId) {
    const nextStep = selectedStep === step ? null : step;
    setSelectedStep(nextStep);
    setFilters((prev) => ({
      ...prev,
      group: "control",
      outcome:
        nextStep === null
          ? "all"
          : nextStep === "start"
            ? "all"
            : nextStep === "review"
              ? "completed"
              : nextStep,
    }));
    setShowInspector(true);
  }

  function handleSelectPhone(phone: PhoneTier) {
    const next = selectedPhone === phone ? null : phone;
    setSelectedPhone(next);
    setFilters((prev) => ({
      ...prev,
      group: "control",
      phone: next ?? "all",
    }));
    setShowInspector(true);
  }

  function handleSelectLight(light: LightingCondition) {
    const next = selectedLight === light ? null : light;
    setSelectedLight(next);
    setFilters((prev) => ({
      ...prev,
      group: "control",
      light: next ?? "all",
    }));
    setShowInspector(true);
  }

  return (
    <div className="space-y-6">
      {/* Clear 1-Line Story Banner */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 rounded-2xl border border-[#e4ded1] bg-white px-5 py-4 shadow-[0_1px_2px_rgba(28,25,23,0.04)]">
        <div className="space-y-0.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#b83b2b]">
            Step 1: Find Where Users Quit
          </p>
          <p className="text-sm sm:text-base font-semibold text-[#1c1917]">
            {s.sampleSize.toLocaleString()} new users start KYC, and{" "}
            {s.reviewCompleted.toLocaleString()} finish (
            {(s.overallCompletionRate * 100).toFixed(1)}%).{" "}
            <span className="text-[#b83b2b]">{drop.label}</span> loses the most
            users (-{drop.dropUsers.toLocaleString()}), especially on low-end
            phones and in poor lighting.
          </p>
        </div>
        <button
          type="button"
          onClick={onGoToFix}
          className="inline-flex items-center gap-1.5 self-start md:self-center shrink-0 rounded-xl bg-[#1b5e3f] px-4 py-2 text-xs font-semibold text-white hover:bg-[#144830] transition-colors cursor-pointer"
        >
          Next: See the Fix &amp; Results
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* 4 Clean Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-[#e4ded1] bg-white p-4 shadow-[0_1px_2px_rgba(28,25,23,0.04)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#78716c]">
              Total Signups Started
            </span>
            <Users className="w-4 h-4 text-[#57534e]" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono tabular-nums text-[#1c1917]">
              {s.sampleSize.toLocaleString()}
            </span>
            <span className="text-xs text-[#57534e] font-mono tabular-nums">
              {s.reviewCompleted.toLocaleString()} approved
            </span>
          </div>
          <p className="mt-1.5 text-xs text-[#57534e]">
            {(s.overallCompletionRate * 100).toFixed(1)}% complete all 5 KYC
            steps; {(100 - s.overallCompletionRate * 100).toFixed(1)}% drop out.
          </p>
        </div>

        <div className="rounded-2xl border border-[#e4ded1] bg-white p-4 shadow-[0_1px_2px_rgba(28,25,23,0.04)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#78716c]">
              Finished Within 24 Hours
            </span>
            <Clock className="w-4 h-4 text-[#57534e]" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono tabular-nums text-[#1c1917]">
              {(s.finish24hRate * 100).toFixed(1)}%
            </span>
            <span className="text-xs text-[#57534e] font-mono tabular-nums">
              {s.finished24hCount.toLocaleString()} users
            </span>
          </div>
          <p className="mt-1.5 text-xs text-[#57534e]">
            Main goal: share of signups who finish KYC inside 24 hours.
          </p>
        </div>

        <div className="rounded-2xl border border-[#f2beb7] bg-[#fff9f8] p-4 shadow-[0_1px_2px_rgba(28,25,23,0.04)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#992b1e]">
              Biggest Problem Step
            </span>
            <AlertCircle className="w-4 h-4 text-[#b83b2b]" />
          </div>
          <div className="mt-2">
            <span className="text-xl font-bold text-[#992b1e]">
              {drop.label}
            </span>
          </div>
          <p className="mt-1.5 text-xs text-[#7f281d] font-mono tabular-nums">
            -{drop.dropUsers.toLocaleString()} users lost (
            {(drop.dropRate * 100).toFixed(1)}%) · {s.avgSelfieRetries.toFixed(2)}{" "}
            avg retries
          </p>
        </div>

        <div className="rounded-2xl border border-[#e4ded1] bg-white p-4 shadow-[0_1px_2px_rgba(28,25,23,0.04)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#78716c]">
              Safety &amp; Support Baseline
            </span>
            <ShieldCheck className="w-4 h-4 text-[#1b5e3f]" />
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-lg bg-[#f3efe6] px-2.5 py-1.5">
              <div className="text-[10px] text-[#78716c]">Wrong Approvals</div>
              <div className="font-mono font-semibold text-[#1c1917] tabular-nums">
                {s.falseAcceptRatePct.toFixed(2)}%
              </div>
            </div>
            <div className="rounded-lg bg-[#f3efe6] px-2.5 py-1.5">
              <div className="text-[10px] text-[#78716c]">Support / 100</div>
              <div className="font-mono font-semibold text-[#1c1917] tabular-nums">
                {s.supportContactsPer100.toFixed(1)}
              </div>
            </div>
          </div>
          <p className="mt-1.5 text-[11px] text-[#78716c]">
            Avg completion time: {s.avgTimeToFinishMinutes.toFixed(1)} min
          </p>
        </div>
      </div>

      {/* Interactive 5-Step KYC Funnel */}
      <section className="rounded-2xl border border-[#e4ded1] bg-white p-5 sm:p-6 shadow-[0_1px_2px_rgba(28,25,23,0.04)]">
        <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
          <div>
            <h2 className="text-lg font-bold text-[#1c1917]">
              5-Step KYC Onboarding Funnel
            </h2>
            <p className="text-sm text-[#57534e]">
              Every signup goes through Step 1 (Mobile OTP) to Step 5 (Final
              Review) in order. Click any step to inspect users at that step.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#b8dac4] bg-[#e8f3ec] px-3 py-1 text-xs font-medium text-[#1b5e3f]">
            <CheckCircle2 className="w-3.5 h-3.5" />
            All 5 Steps Mandatory
          </span>
        </div>

        <FunnelChart
          controlFunnel={control.funnel}
          selectedStep={selectedStep}
          onSelectStep={handleSelectStep}
        />
      </section>

      {/* Who Struggles Most: Phone Type & Room Lighting */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-2xl border border-[#e4ded1] bg-white p-5 shadow-[0_1px_2px_rgba(28,25,23,0.04)]">
          <div className="mb-4">
            <h3 className="text-base font-bold text-[#1c1917]">
              Who Struggles Most: By Phone Quality
            </h3>
            <p className="text-xs text-[#57534e]">
              Low-end phone cameras take a -{lowPhonePenaltyPp}% point selfie
              penalty. Click any card to filter sample users below.
            </p>
          </div>

          <div className="space-y-3">
            {control.byPhone.map((seg) => {
              const isWeak = seg.key === "low";
              const isSelected = selectedPhone === seg.key;
              return (
                <button
                  key={seg.key}
                  type="button"
                  onClick={() => handleSelectPhone(seg.key as PhoneTier)}
                  className={`w-full text-left rounded-xl border p-3.5 transition-all cursor-pointer ${
                    isSelected
                      ? "border-[#1c1917] ring-1 ring-[#1c1917]"
                      : "hover:border-[#1c1917]"
                  } ${
                    isWeak
                      ? "border-[#f2beb7] bg-[#fff9f8]"
                      : "border-[#e4ded1] bg-[#faf8f4]"
                  }`}
                >
                  <div className="flex items-center justify-between text-sm mb-2">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-[#1c1917]">
                        {seg.label}
                      </span>
                      <span className="text-xs font-mono text-[#78716c] tabular-nums">
                        ({seg.users.toLocaleString()} users)
                      </span>
                    </div>
                    <div className="flex items-center gap-2 font-mono text-xs tabular-nums">
                      <span className="text-[#57534e]">
                        Selfie:{" "}
                        <strong>{(seg.selfieConv * 100).toFixed(1)}%</strong>
                      </span>
                      <span
                        className={`rounded px-2 py-0.5 font-semibold ${
                          isWeak
                            ? "bg-[#fdeeed] text-[#992b1e]"
                            : "bg-[#e8f3ec] text-[#1b5e3f]"
                        }`}
                      >
                        Overall: {(seg.overallConv * 100).toFixed(1)}%
                      </span>
                    </div>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-[#eae4d7] overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        isWeak ? "bg-[#b83b2b]" : "bg-[#1b5e3f]"
                      }`}
                      style={{ width: `${seg.overallConv * 100}%` }}
                    />
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[11px] text-[#78716c] font-mono tabular-nums">
                    <span>Avg Selfie Retries: {seg.avgSelfieRetries.toFixed(2)}</span>
                    <span>
                      Support Tickets / 100: {seg.supportContactsPer100.toFixed(1)}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        <section className="rounded-2xl border border-[#e4ded1] bg-white p-5 shadow-[0_1px_2px_rgba(28,25,23,0.04)] space-y-5">
          <div>
            <h3 className="text-base font-bold text-[#1c1917]">
              Who Struggles Most: By Room Lighting
            </h3>
            <p className="text-xs text-[#57534e]">
              Poor room lighting imposes a -{poorLightPenaltyPp}% point selfie
              penalty. Click a card to filter sample users below.
            </p>

            <div className="mt-3 space-y-3">
              {control.byLight.map((seg) => {
                const isWeak = seg.key === "poor";
                const isSelected = selectedLight === seg.key;
                return (
                  <button
                    key={seg.key}
                    type="button"
                    onClick={() =>
                      handleSelectLight(seg.key as LightingCondition)
                    }
                    className={`w-full text-left rounded-xl border p-3.5 transition-all cursor-pointer ${
                      isSelected
                        ? "border-[#1c1917] ring-1 ring-[#1c1917]"
                        : "hover:border-[#1c1917]"
                    } ${
                      isWeak
                        ? "border-[#f3cfa0] bg-[#fefaf2]"
                        : "border-[#e4ded1] bg-[#faf8f4]"
                    }`}
                  >
                    <div className="flex items-center justify-between text-sm mb-2">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-[#1c1917]">
                          {seg.label}
                        </span>
                        <span className="text-xs font-mono text-[#78716c] tabular-nums">
                          ({seg.users.toLocaleString()} users)
                        </span>
                      </div>
                      <div className="flex items-center gap-2 font-mono text-xs tabular-nums">
                        <span className="text-[#57534e]">
                          Selfie:{" "}
                          <strong>{(seg.selfieConv * 100).toFixed(1)}%</strong>
                        </span>
                        <span
                          className={`rounded px-2 py-0.5 font-semibold ${
                            isWeak
                              ? "bg-[#fef4e4] text-[#92400e]"
                              : "bg-[#e8f3ec] text-[#1b5e3f]"
                          }`}
                        >
                          Overall: {(seg.overallConv * 100).toFixed(1)}%
                        </span>
                      </div>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-[#eae4d7] overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          isWeak ? "bg-[#b45309]" : "bg-[#1b5e3f]"
                        }`}
                        style={{ width: `${seg.overallConv * 100}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <h4 className="text-sm font-bold text-[#1c1917] mb-1">
              Phone Quality x Room Lighting Matrix
            </h4>
            <p className="text-xs text-[#57534e] mb-2.5">
              Low-end phones in poor lighting have the lowest completion rate.
            </p>
            <div className="overflow-x-auto rounded-xl border border-[#e4ded1]">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#f3efe6] border-b border-[#e4ded1] text-[10px] font-semibold uppercase tracking-wider text-[#57534e]">
                    <th className="py-2 px-3">Phone Quality</th>
                    <th className="py-2 px-3">Poor Light (Selfie / Finish)</th>
                    <th className="py-2 px-3">Good Light (Selfie / Finish)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e4ded1] font-mono tabular-nums">
                  {(["low", "mid", "high"] as const).map((phone) => {
                    const poor = control.matrix.find(
                      (c) => c.phone === phone && c.light === "poor",
                    )!;
                    const good = control.matrix.find(
                      (c) => c.phone === phone && c.light === "good",
                    )!;
                    return (
                      <tr key={phone}>
                        <td className="py-2.5 px-3 font-sans font-semibold text-[#1c1917] capitalize">
                          {phone}
                        </td>
                        <td className="py-2.5 px-3">
                          <span
                            className={`inline-block rounded-md px-2 py-1 ${
                              phone === "low"
                                ? "bg-[#fdeeed] text-[#992b1e] font-semibold"
                                : "bg-[#fef4e4] text-[#92400e]"
                            }`}
                          >
                            {(poor.selfieConv * 100).toFixed(1)}% /{" "}
                            {(poor.overallConv * 100).toFixed(1)}%
                          </span>
                        </td>
                        <td className="py-2.5 px-3">
                          <span className="inline-block rounded-md bg-[#e8f3ec] text-[#1b5e3f] px-2 py-1">
                            {(good.selfieConv * 100).toFixed(1)}% /{" "}
                            {(good.overallConv * 100).toFixed(1)}%
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </div>

      {/* Collapsible Sample User Browser */}
      <section className="rounded-2xl border border-[#e4ded1] bg-white shadow-[0_1px_2px_rgba(28,25,23,0.04)] overflow-hidden">
        <button
          type="button"
          onClick={() => setShowInspector((prev) => !prev)}
          className="w-full flex items-center justify-between px-5 py-3.5 text-left hover:bg-[#faf8f4] transition-colors cursor-pointer"
        >
          <div>
            <span className="text-sm font-semibold text-[#1c1917]">
              Browse Sample Simulated Users (Check Individual Paths)
            </span>
            <span className="block text-xs text-[#78716c]">
              Filter synthetic users by flow, phone, lighting, or where they stopped.
            </span>
          </div>
          {showInspector ? (
            <ChevronUp className="w-4 h-4 text-[#57534e] shrink-0" />
          ) : (
            <ChevronDown className="w-4 h-4 text-[#57534e] shrink-0" />
          )}
        </button>

        {showInspector && (
          <div className="border-t border-[#e4ded1] p-5">
            <CohortLedger
              controlUsers={control.sampleUsers}
              treatmentUsers={treatment.sampleUsers}
              filters={filters}
              onChangeFilters={(next) => {
                setFilters(next);
                setSelectedPhone(next.phone === "all" ? null : next.phone);
                setSelectedLight(next.light === "all" ? null : next.light);
                if (next.outcome === "all") setSelectedStep(null);
              }}
            />
          </div>
        )}
      </section>
    </div>
  );
}
