"use client";

interface ComparisonGroup {
  id: string;
  label: string;
  beforePct: number;
  afterPct: number;
}

interface BeforeAfterChartProps {
  groups: ComparisonGroup[];
  overallLiftPp: number;
  ciLowPp: number;
  ciHighPp: number;
  minGoalPp: number;
}

export function BeforeAfterChart({
  groups,
  overallLiftPp,
  ciLowPp,
  ciHighPp,
  minGoalPp,
}: BeforeAfterChartProps) {
  return (
    <div className="space-y-6">
      {/* Clean Legend */}
      <div className="flex flex-wrap items-center gap-4 text-xs">
        <div className="flex items-center gap-2">
          <span className="inline-block h-3 w-3 rounded-sm bg-[#a8a093]" />
          <span className="font-medium text-[#57534e]">
            Old Flow (Before Fix)
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-block h-3 w-3 rounded-sm bg-[#1b5e3f]" />
          <span className="font-medium text-[#1c1917]">
            New Selfie Guide (After Fix)
          </span>
        </div>
      </div>

      {/* Before vs After Grouped Horizontal Bars (Zero Overlapping Text) */}
      <div className="space-y-3.5">
        {groups.map((g) => {
          const diff = g.afterPct - g.beforePct;
          const isPositive = diff >= 0;
          return (
            <div
              key={g.id}
              className="rounded-xl border border-[#e4ded1] bg-white p-3.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <span className="text-sm font-semibold text-[#1c1917]">
                  {g.label}
                </span>
                <div className="flex items-center gap-2.5 text-xs font-mono tabular-nums">
                  <span className="text-[#57534e]">
                    {g.beforePct.toFixed(1)}% to{" "}
                    <strong className="text-[#1c1917]">
                      {g.afterPct.toFixed(1)}%
                    </strong>
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 font-semibold ${
                      isPositive
                        ? "bg-[#e8f3ec] text-[#1b5e3f]"
                        : "bg-[#fdeeed] text-[#992b1e]"
                    }`}
                  >
                    {isPositive ? "+" : ""}
                    {diff.toFixed(1)}% points
                  </span>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="w-14 text-[11px] text-[#78716c] shrink-0">
                    Old
                  </span>
                  <div className="h-2.5 flex-1 rounded-full bg-[#f3efe6] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#a8a093] transition-all duration-300"
                      style={{
                        width: `${Math.min(100, Math.max(2, g.beforePct))}%`,
                      }}
                    />
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-14 text-[11px] font-semibold text-[#1b5e3f] shrink-0">
                    New
                  </span>
                  <div className="h-2.5 flex-1 rounded-full bg-[#f3efe6] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        isPositive ? "bg-[#1b5e3f]" : "bg-[#b83b2b]"
                      }`}
                      style={{
                        width: `${Math.min(100, Math.max(2, g.afterPct))}%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Plain-English Lift Range Meter (Replaces colliding SVG labels) */}
      <div className="rounded-xl border border-[#e4ded1] bg-white p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-sm font-bold text-[#1c1917]">
              How Sure Are We About the Overall Gain?
            </h4>
            <p className="text-xs text-[#57534e]">
              Because this is a sample of users, the true improvement is likely between{" "}
              <strong className="font-mono text-[#1c1917]">
                {ciLowPp >= 0 ? "+" : ""}
                {ciLowPp.toFixed(1)}%
              </strong>{" "}
              and{" "}
              <strong className="font-mono text-[#1c1917]">
                {ciHighPp >= 0 ? "+" : ""}
                {ciHighPp.toFixed(1)}%
              </strong>{" "}
              percentage points (95% confidence).
            </p>
          </div>
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${
              ciLowPp > minGoalPp
                ? "bg-[#e8f3ec] text-[#1b5e3f]"
                : ciLowPp > 0
                  ? "bg-[#fef4e4] text-[#92400e]"
                  : "bg-[#fdeeed] text-[#992b1e]"
            }`}
          >
            {ciLowPp > minGoalPp
              ? `Safely above +${minGoalPp.toFixed(1)}% goal`
              : ciLowPp > 0
                ? "Positive gain, close to goal"
                : "Not clearly above 0%"}
          </span>
        </div>

        {/* Simple non-overlapping 3-column summary pills */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
          <div className="rounded-lg bg-[#faf8f4] border border-[#e4ded1] px-3 py-2">
            <div className="text-[#78716c]">Minimum Goal to Launch</div>
            <div className="font-mono font-bold text-[#b45309] text-sm mt-0.5">
              +{minGoalPp.toFixed(1)}% points
            </div>
          </div>
          <div className="rounded-lg bg-[#faf8f4] border border-[#e4ded1] px-3 py-2">
            <div className="text-[#78716c]">Observed Average Gain</div>
            <div className="font-mono font-bold text-[#1b5e3f] text-sm mt-0.5">
              {overallLiftPp >= 0 ? "+" : ""}
              {overallLiftPp.toFixed(2)}% points
            </div>
          </div>
          <div className="rounded-lg bg-[#faf8f4] border border-[#e4ded1] px-3 py-2">
            <div className="text-[#78716c]">95% Likely True Range</div>
            <div className="font-mono font-bold text-[#1c1917] text-sm mt-0.5">
              {ciLowPp >= 0 ? "+" : ""}
              {ciLowPp.toFixed(2)}% to {ciHighPp >= 0 ? "+" : ""}
              {ciHighPp.toFixed(2)}%
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
