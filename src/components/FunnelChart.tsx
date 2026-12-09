"use client";

import { AlertTriangle, CheckCircle2 } from "lucide-react";
import type { FunnelStepRow, StepId } from "@/lib/types";

interface FunnelChartProps {
  controlFunnel: FunnelStepRow[];
  treatmentFunnel?: FunnelStepRow[];
  showComparison?: boolean;
  selectedStep?: "start" | StepId | null;
  onSelectStep?: (step: "start" | StepId) => void;
}

export function FunnelChart({
  controlFunnel,
  treatmentFunnel,
  showComparison = false,
  selectedStep = null,
  onSelectStep,
}: FunnelChartProps) {
  const biggestDrop = controlFunnel.find((r) => r.isBiggestDrop);

  return (
    <div className="space-y-5">
      {biggestDrop && !showComparison && (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-xl border border-[#f2beb7] bg-[#fdeeed] px-4 py-3">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-5 h-5 text-[#b83b2b] shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-[#992b1e]">
                Biggest Drop: {biggestDrop.label}
              </p>
              <p className="text-xs text-[#7f281d] mt-0.5">
                Loses{" "}
                <span className="font-mono font-semibold tabular-nums">
                  {biggestDrop.dropUsers.toLocaleString()}
                </span>{" "}
                users (
                <span className="font-mono font-semibold tabular-nums">
                  {(biggestDrop.dropRate * 100).toFixed(1)}%
                </span>{" "}
                of people reaching this step drop out here).
              </p>
            </div>
          </div>
          <span className="inline-flex items-center self-start sm:self-center rounded-full border border-[#f2beb7] bg-white px-3 py-1 text-xs font-mono font-semibold text-[#b83b2b] tabular-nums">
            Step Pass Rate: {((biggestDrop.stepConv ?? 0) * 100).toFixed(1)}%
          </span>
        </div>
      )}

      {/* Visual Funnel Bars */}
      <div className="space-y-2.5">
        {controlFunnel.map((row, idx) => {
          const treatRow = treatmentFunnel?.[idx];
          const overallPct = row.overall * 100;
          const treatPct = treatRow ? treatRow.overall * 100 : null;
          const isDrop = row.isBiggestDrop;
          const isSelected = selectedStep === row.step;

          const Wrapper = onSelectStep ? "button" : "div";

          return (
            <Wrapper
              key={row.step}
              {...(onSelectStep
                ? {
                    type: "button" as const,
                    onClick: () => onSelectStep(row.step),
                  }
                : {})}
              className={`w-full text-left rounded-xl border p-3.5 transition-all ${
                onSelectStep ? "cursor-pointer hover:border-[#1c1917]" : ""
              } ${
                isSelected
                  ? "border-[#1c1917] ring-1 ring-[#1c1917] bg-[#faf8f4]"
                  : isDrop
                    ? "border-[#f2beb7] bg-[#fff9f8]"
                    : "border-[#e4ded1] bg-white"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2.5">
                  <span
                    className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-mono font-semibold ${
                      isDrop
                        ? "bg-[#b83b2b] text-white"
                        : row.step === "start"
                          ? "bg-[#eae4d7] text-[#1c1917]"
                          : "bg-[#e8f3ec] text-[#1b5e3f]"
                    }`}
                  >
                    {idx === 0 ? "0" : idx}
                  </span>
                  <span className="text-sm font-semibold text-[#1c1917]">
                    {idx === 0 ? row.label : `Step ${idx}: ${row.label}`}
                  </span>
                  {isDrop && (
                    <span className="rounded-full bg-[#fdeeed] border border-[#f2beb7] px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-[#b83b2b]">
                      Biggest Drop
                    </span>
                  )}
                  {row.step === "review" && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#e8f3ec] border border-[#b8dac4] px-2 py-0.5 text-[11px] font-semibold text-[#1b5e3f]">
                      <CheckCircle2 className="w-3 h-3" />
                      Approved
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2.5 text-xs font-mono tabular-nums">
                  <span className="text-[#57534e]">
                    Users:{" "}
                    <strong className="text-[#1c1917]">
                      {row.users.toLocaleString()}
                    </strong>
                  </span>
                  {row.stepConv !== null && (
                    <span
                      className={`rounded-md px-2 py-0.5 font-medium ${
                        isDrop
                          ? "bg-[#fdeeed] text-[#992b1e]"
                          : "bg-[#f3efe6] text-[#57534e]"
                      }`}
                    >
                      Step Pass: {(row.stepConv * 100).toFixed(1)}%
                    </span>
                  )}
                  <span className="rounded-md bg-[#f3efe6] px-2 py-0.5 font-semibold text-[#1c1917]">
                    Overall: {overallPct.toFixed(1)}%
                  </span>
                  {showComparison && treatPct !== null && (
                    <span className="rounded-md bg-[#e8f3ec] border border-[#b8dac4] px-2 py-0.5 font-semibold text-[#1b5e3f]">
                      New Flow: {treatPct.toFixed(1)}% (
                      {treatPct - overallPct >= 0 ? "+" : ""}
                      {(treatPct - overallPct).toFixed(1)}%)
                    </span>
                  )}
                </div>
              </div>

              {/* Proportional Bar(s) */}
              <div className="space-y-1.5">
                <div className="h-3.5 w-full rounded-full bg-[#f3efe6] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      isDrop
                        ? "bg-[#b83b2b]"
                        : row.step === "start"
                          ? "bg-[#8c8478]"
                          : "bg-[#4f4940]"
                    }`}
                    style={{ width: `${Math.max(2, overallPct)}%` }}
                  />
                </div>
                {showComparison && treatPct !== null && (
                  <div className="h-2.5 w-full rounded-full bg-[#f3efe6] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#1b5e3f] transition-all duration-300"
                      style={{ width: `${Math.max(2, treatPct)}%` }}
                    />
                  </div>
                )}
              </div>

              {row.dropUsers > 0 && (
                <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#78716c]">
                  <span>
                    Dropped at {row.label}:{" "}
                    <strong className="font-mono text-[#57534e] tabular-nums">
                      -{row.dropUsers.toLocaleString()}
                    </strong>{" "}
                    users (
                    <span className="font-mono tabular-nums">
                      {(row.dropRate * 100).toFixed(1)}%
                    </span>{" "}
                    lost here)
                  </span>
                  {showComparison && treatRow && (
                    <span className="font-mono text-[#1b5e3f] tabular-nums">
                      New flow drop: -{treatRow.dropUsers.toLocaleString()} (
                      {(treatRow.dropRate * 100).toFixed(1)}%)
                    </span>
                  )}
                </div>
              )}
            </Wrapper>
          );
        })}
      </div>

      {/* Structured Funnel Table */}
      <div className="overflow-x-auto rounded-xl border border-[#e4ded1] bg-white">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-[#e4ded1] bg-[#f3efe6] text-[11px] font-semibold uppercase tracking-wider text-[#57534e]">
              <th className="py-2.5 px-3.5">Step</th>
              <th className="py-2.5 px-3.5 text-right">Users Reaching</th>
              <th className="py-2.5 px-3.5 text-right">Users Dropped</th>
              <th className="py-2.5 px-3.5 text-right">Step Pass Rate</th>
              <th className="py-2.5 px-3.5 text-right">Overall Remaining</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#e4ded1]">
            {controlFunnel.map((row) => (
              <tr
                key={row.step}
                onClick={() => onSelectStep?.(row.step)}
                className={`${onSelectStep ? "cursor-pointer" : ""} ${
                  selectedStep === row.step
                    ? "bg-[#f3efe6]"
                    : row.isBiggestDrop
                      ? "bg-[#fdeeed]/70 font-medium"
                      : "hover:bg-[#faf8f4]"
                }`}
              >
                <td className="py-2.5 px-3.5 text-[#1c1917]">
                  <div className="flex items-center gap-2">
                    <span>{row.label}</span>
                    {row.isBiggestDrop && (
                      <span className="rounded bg-[#b83b2b] px-1.5 py-0.5 text-[10px] font-semibold uppercase text-white">
                        Weakest
                      </span>
                    )}
                  </div>
                </td>
                <td className="py-2.5 px-3.5 text-right font-mono tabular-nums text-[#1c1917]">
                  {row.users.toLocaleString()}
                </td>
                <td className="py-2.5 px-3.5 text-right font-mono tabular-nums text-[#992b1e]">
                  {row.dropUsers > 0
                    ? `-${row.dropUsers.toLocaleString()}`
                    : "-"}
                </td>
                <td className="py-2.5 px-3.5 text-right font-mono tabular-nums text-[#57534e]">
                  {row.stepConv !== null
                    ? `${(row.stepConv * 100).toFixed(1)}%`
                    : "-"}
                </td>
                <td className="py-2.5 px-3.5 text-right font-mono tabular-nums font-semibold text-[#1c1917]">
                  {(row.overall * 100).toFixed(1)}%
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
