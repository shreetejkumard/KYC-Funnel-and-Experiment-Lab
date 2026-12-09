"use client";

import { useState } from "react";
import {
  BarChart3,
  CheckSquare,
  FlaskConical,
  ShieldCheck,
} from "lucide-react";
import { TabChecksDecision } from "./TabChecksDecision";
import { TabFixAndAbResult } from "./TabFixAndAbResult";
import { TabFunnelSegments } from "./TabFunnelSegments";
import type { ExperimentResult } from "@/lib/types";

type ActiveTab = "funnel" | "fix" | "checks";

interface KycLabDashboardProps {
  initialResult: ExperimentResult;
}

export function KycLabDashboard({ initialResult }: KycLabDashboardProps) {
  const [result, setResult] = useState<ExperimentResult>(initialResult);
  const [activeTab, setActiveTab] = useState<ActiveTab>("funnel");

  const [seed, setSeed] = useState<number>(initialResult.params.seed);
  const [sampleSizePerGroup, setSampleSizePerGroup] = useState<number>(
    initialResult.params.sampleSizePerGroup,
  );
  const [selfieBoostPp, setSelfieBoostPp] = useState<number>(
    Math.round(initialResult.params.selfieBoost * 1000) / 10,
  );
  const [alpha, setAlpha] = useState<number>(initialResult.params.alpha);
  const [livenessBypassSeverity, setLivenessBypassSeverity] =
    useState<number>(0);

  const [isRunning, setIsRunning] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function executeExperiment(overrides?: {
    seed?: number;
    sampleSizePerGroup?: number;
    selfieBoost?: number;
    alpha?: number;
    livenessBypassSeverity?: number;
  }) {
    setIsRunning(true);
    setErrorMsg(null);
    const nextSeed = overrides?.seed ?? seed;
    const nextN = overrides?.sampleSizePerGroup ?? sampleSizePerGroup;
    const nextBoost = overrides?.selfieBoost ?? selfieBoostPp / 100;
    const nextAlpha = overrides?.alpha ?? alpha;
    const nextBypass =
      overrides?.livenessBypassSeverity ?? livenessBypassSeverity;

    setSeed(nextSeed);
    setSampleSizePerGroup(nextN);
    setSelfieBoostPp(Math.round(nextBoost * 1000) / 10);
    setAlpha(nextAlpha);
    setLivenessBypassSeverity(nextBypass);

    try {
      const response = await fetch("/api/experiment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          seed: nextSeed,
          sampleSizePerGroup: nextN,
          selfieBoost: nextBoost,
          alpha: nextAlpha,
          livenessBypassSeverity: nextBypass,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to run simulation on server.");
      }

      const data = (await response.json()) as ExperimentResult;
      setResult(data);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to run experiment.",
      );
    } finally {
      setIsRunning(false);
    }
  }

  function handleApplyPreset(preset: {
    sampleSizePerGroup?: number;
    selfieBoost?: number;
    livenessBypassSeverity?: number;
    seed?: number;
  }) {
    void executeExperiment({
      seed: preset.seed ?? seed,
      sampleSizePerGroup: preset.sampleSizePerGroup ?? sampleSizePerGroup,
      selfieBoost: preset.selfieBoost ?? selfieBoostPp / 100,
      livenessBypassSeverity: preset.livenessBypassSeverity ?? 0,
    });
  }

  function handleResetDefaults() {
    const def = initialResult.config;
    void executeExperiment({
      seed: def.simulation.defaultSeed,
      sampleSizePerGroup: def.simulation.defaultSampleSizePerGroup,
      selfieBoost: def.experiment.selfieBoost,
      alpha: def.experiment.alpha,
      livenessBypassSeverity: 0,
    });
  }

  const verdictStyle =
    result.decision.verdict === "SHIP"
      ? "border-[#b8dac4] bg-[#e8f3ec] text-[#1b5e3f]"
      : result.decision.verdict === "ITERATE"
        ? "border-[#f3cfa0] bg-[#fef4e4] text-[#92400e]"
        : "border-[#f2beb7] bg-[#fdeeed] text-[#992b1e]";

  return (
    <div className="min-h-screen bg-[#faf8f4] text-[#1c1917]">
      {/* Clean Header */}
      <header className="border-b border-[#e4ded1] bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-5">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-[#b8dac4] bg-[#e8f3ec] px-3 py-0.5 text-[11px] font-medium text-[#1b5e3f]">
                <ShieldCheck className="w-3.5 h-3.5" />
                Assumptions Notice: Synthetic Data Only (All baseline rates,
                penalties, and thresholds in this simulator are assumptions)
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1c1917]">
                KYC Funnel &amp; Experiment Lab
              </h1>
              <p className="text-sm text-[#57534e]">
                {result.params.sampleSizePerGroup.toLocaleString()} simulated
                signups try a 5-step KYC flow. See where they drop off, test a
                selfie fix, and check whether it is safe to launch.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="rounded-xl border border-[#e4ded1] bg-[#faf8f4] px-3.5 py-2 text-xs font-mono tabular-nums">
                <div className="text-[10px] uppercase tracking-wider text-[#78716c]">
                  Test Size
                </div>
                <div className="font-semibold text-[#1c1917]">
                  {result.params.sampleSizePerGroup.toLocaleString()} / group
                  (Run #{result.params.seed})
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab("checks")}
                className={`rounded-xl border px-4 py-2 text-center transition-opacity hover:opacity-90 cursor-pointer ${verdictStyle}`}
              >
                <div className="text-[10px] font-semibold uppercase tracking-wider opacity-80">
                  Final Decision
                </div>
                <div className="text-base font-bold tracking-wide">
                  {result.decision.verdict}
                </div>
              </button>
            </div>
          </div>

          <p className="mt-3 text-xs text-[#78716c]">
            Example KYC steps only, not a legal checklist. Real KYC rules depend
            on the regulator (for India, see RBI Know Your Customer Direction on
            rbi.org.in).
          </p>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Clean 3-Page Guided Flow */}
        <nav
          aria-label="Experiment Flow"
          className="flex flex-wrap gap-2 border-b border-[#e4ded1] pb-3"
        >
          <button
            type="button"
            onClick={() => setActiveTab("funnel")}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors cursor-pointer ${
              activeTab === "funnel"
                ? "bg-[#1c1917] text-white shadow-xs"
                : "bg-white border border-[#e4ded1] text-[#57534e] hover:bg-[#f3efe6] hover:text-[#1c1917]"
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            1. Where Users Drop Off
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("fix")}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors cursor-pointer ${
              activeTab === "fix"
                ? "bg-[#1c1917] text-white shadow-xs"
                : "bg-white border border-[#e4ded1] text-[#57534e] hover:bg-[#f3efe6] hover:text-[#1c1917]"
            }`}
          >
            <FlaskConical className="w-4 h-4" />
            2. The Fix &amp; Results
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("checks")}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors cursor-pointer ${
              activeTab === "checks"
                ? "bg-[#1c1917] text-white shadow-xs"
                : "bg-white border border-[#e4ded1] text-[#57534e] hover:bg-[#f3efe6] hover:text-[#1c1917]"
            }`}
          >
            <CheckSquare className="w-4 h-4" />
            3. Checks &amp; Final Decision
          </button>
        </nav>

        {activeTab === "funnel" && (
          <TabFunnelSegments
            result={result}
            onGoToFix={() => setActiveTab("fix")}
          />
        )}

        {activeTab === "fix" && (
          <TabFixAndAbResult
            result={result}
            seed={seed}
            sampleSizePerGroup={sampleSizePerGroup}
            selfieBoostPp={selfieBoostPp}
            alpha={alpha}
            livenessBypassSeverity={livenessBypassSeverity}
            isRunning={isRunning}
            errorMsg={errorMsg}
            onUpdateAndRun={(overrides) => void executeExperiment(overrides)}
            onResetDefaults={handleResetDefaults}
            onGoToChecks={() => setActiveTab("checks")}
          />
        )}

        {activeTab === "checks" && (
          <TabChecksDecision
            result={result}
            onApplyPreset={handleApplyPreset}
            onResetDefaults={handleResetDefaults}
          />
        )}
      </main>
    </div>
  );
}
