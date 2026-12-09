"use client";

import type { SampleSizeResult } from "@/lib/types";

interface PowerCurveChartProps {
  curve: SampleSizeResult[];
  activeMdeLift: number;
  activeUsersPerGroup: number;
}

export function PowerCurveChart({
  curve,
  activeMdeLift,
  activeUsersPerGroup,
}: PowerCurveChartProps) {
  if (curve.length === 0) return null;

  const width = 580;
  const height = 225;
  const padLeft = 64;
  const padRight = 24;
  const padTop = 26;
  const padBottom = 42;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const minLift = curve[0].mdeLift;
  const maxLift = curve[curve.length - 1].mdeLift;
  const maxN = Math.max(...curve.map((c) => c.usersPerGroup), activeUsersPerGroup);

  const toX = (lift: number) =>
    padLeft + ((lift - minLift) / Math.max(0.01, maxLift - minLift)) * plotW;
  const toY = (n: number) =>
    padTop + plotH - (n / Math.max(1, maxN)) * plotH;

  const pathD = curve
    .map(
      (pt, i) =>
        `${i === 0 ? "M" : "L"} ${toX(pt.mdeLift).toFixed(1)} ${toY(pt.usersPerGroup).toFixed(1)}`,
    )
    .join(" ");

  const clampedX = toX(
    Math.min(maxLift, Math.max(minLift, activeMdeLift)),
  );
  const clampedY = toY(Math.min(maxN, activeUsersPerGroup));

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full min-w-[440px] h-auto"
        role="img"
        aria-label="Users Needed Per Group vs Target Improvement Size"
      >
        {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
          const val = Math.round(maxN * frac);
          const y = toY(val);
          return (
            <g key={frac}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="#e4ded1"
                strokeWidth={1}
              />
              <text
                x={padLeft - 8}
                y={y + 3.5}
                textAnchor="end"
                className="fill-[#78716c] text-[10px] font-mono tabular-nums"
              >
                {val >= 1000 ? `${(val / 1000).toFixed(0)}k` : val}
              </text>
            </g>
          );
        })}

        <path
          d={pathD}
          fill="none"
          stroke="#1b5e3f"
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {curve.map((pt) => (
          <g key={pt.mdeLift}>
            <circle
              cx={toX(pt.mdeLift)}
              cy={toY(pt.usersPerGroup)}
              r={3.5}
              fill="#ffffff"
              stroke="#1b5e3f"
              strokeWidth={2}
            />
            <text
              x={toX(pt.mdeLift)}
              y={height - 18}
              textAnchor="middle"
              className="fill-[#78716c] text-[10px] font-mono"
            >
              +{(pt.mdeLift * 100).toFixed(1)}%
            </text>
          </g>
        ))}

        <line
          x1={clampedX}
          y1={padTop}
          x2={clampedX}
          y2={height - padBottom}
          stroke="#b45309"
          strokeDasharray="3 3"
          strokeWidth={1.2}
        />
        <circle
          cx={clampedX}
          cy={clampedY}
          r={6}
          fill="#b45309"
          stroke="#ffffff"
          strokeWidth={2}
        />
        <text
          x={Math.min(width - 115, Math.max(padLeft + 10, clampedX + 10))}
          y={Math.max(padTop + 14, clampedY - 8)}
          className="fill-[#92400e] text-[11px] font-mono font-semibold"
        >
          {activeUsersPerGroup.toLocaleString()} / group
        </text>

        <text
          x={padLeft + plotW / 2}
          y={height - 2}
          textAnchor="middle"
          className="fill-[#57534e] text-[10px] font-medium"
        >
          Target Improvement Size (% points)
        </text>
      </svg>
    </div>
  );
}
