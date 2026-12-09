"use client";

import { useMemo } from "react";
import type { LightingCondition, PhoneTier, SimulatedUser, StepId } from "@/lib/types";

export interface CohortFilters {
  group: "all" | "control" | "treatment";
  phone: "all" | PhoneTier;
  light: "all" | LightingCondition;
  outcome: "all" | "completed" | StepId;
}

interface CohortLedgerProps {
  controlUsers: SimulatedUser[];
  treatmentUsers: SimulatedUser[];
  filters: CohortFilters;
  onChangeFilters: (next: CohortFilters) => void;
}

function getStoppedAtLabel(u: SimulatedUser): string {
  if (u.review) return "Approved";
  if (!u.otp) return "Stopped at OTP";
  if (!u.pan) return "Stopped at PAN";
  if (!u.id_check) return "Stopped at ID";
  if (!u.selfie) return "Stopped at Selfie";
  return "Stopped at Review";
}

export function CohortLedger({
  controlUsers,
  treatmentUsers,
  filters,
  onChangeFilters,
}: CohortLedgerProps) {
  const combined = useMemo(
    () => [...controlUsers, ...treatmentUsers],
    [controlUsers, treatmentUsers],
  );

  const matchingAll = useMemo(() => {
    return combined
      .filter((u) =>
        filters.group === "all" ? true : u.group === filters.group,
      )
      .filter((u) =>
        filters.phone === "all" ? true : u.phone === filters.phone,
      )
      .filter((u) =>
        filters.light === "all" ? true : u.light === filters.light,
      )
      .filter((u) => {
        if (filters.outcome === "all") return true;
        if (filters.outcome === "completed") return u.review;
        if (filters.outcome === "otp") return !u.otp;
        if (filters.outcome === "pan") return u.otp && !u.pan;
        if (filters.outcome === "id_check") return u.pan && !u.id_check;
        if (filters.outcome === "selfie") return u.id_check && !u.selfie;
        return u.selfie && !u.review;
      });
  }, [combined, filters]);

  const visibleRows = matchingAll.slice(0, 20);

  const badge = (passed: boolean) =>
    passed ? (
      <span className="inline-block rounded px-1.5 py-0.5 text-[10px] font-mono font-semibold bg-[#e8f3ec] text-[#1b5e3f]">
        PASS
      </span>
    ) : (
      <span className="inline-block rounded px-1.5 py-0.5 text-[10px] font-mono font-semibold bg-[#fdeeed] text-[#992b1e]">
        DROP
      </span>
    );

  const hasActiveFilter =
    filters.group !== "all" ||
    filters.phone !== "all" ||
    filters.light !== "all" ||
    filters.outcome !== "all";

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h4 className="text-sm font-semibold text-[#1c1917]">
            Sample Simulated Users ({visibleRows.length} shown of{" "}
            {matchingAll.length} matching users)
          </h4>
          <p className="text-xs text-[#78716c]">
            Filter individual simulated users to check that every step runs in order and no step is skipped.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            aria-label="Filter by group"
            value={filters.group}
            onChange={(e) =>
              onChangeFilters({
                ...filters,
                group: e.target.value as CohortFilters["group"],
              })
            }
            className="rounded-lg border border-[#e4ded1] bg-white px-2.5 py-1.5 text-[#1c1917] cursor-pointer"
          >
            <option value="all">Flow: All</option>
            <option value="control">Old Flow</option>
            <option value="treatment">New Selfie Guide</option>
          </select>

          <select
            aria-label="Filter by phone tier"
            value={filters.phone}
            onChange={(e) =>
              onChangeFilters({
                ...filters,
                phone: e.target.value as CohortFilters["phone"],
              })
            }
            className="rounded-lg border border-[#e4ded1] bg-white px-2.5 py-1.5 text-[#1c1917] cursor-pointer"
          >
            <option value="all">Phone: All</option>
            <option value="low">Low-end phone</option>
            <option value="mid">Mid-tier phone</option>
            <option value="high">High-end phone</option>
          </select>

          <select
            aria-label="Filter by lighting"
            value={filters.light}
            onChange={(e) =>
              onChangeFilters({
                ...filters,
                light: e.target.value as CohortFilters["light"],
              })
            }
            className="rounded-lg border border-[#e4ded1] bg-white px-2.5 py-1.5 text-[#1c1917] cursor-pointer"
          >
            <option value="all">Lighting: All</option>
            <option value="poor">Poor lighting</option>
            <option value="good">Good lighting</option>
          </select>

          <select
            aria-label="Filter by step outcome"
            value={filters.outcome}
            onChange={(e) =>
              onChangeFilters({
                ...filters,
                outcome: e.target.value as CohortFilters["outcome"],
              })
            }
            className="rounded-lg border border-[#e4ded1] bg-white px-2.5 py-1.5 text-[#1c1917] cursor-pointer"
          >
            <option value="all">Outcome: All</option>
            <option value="completed">Approved (All 5 Steps)</option>
            <option value="otp">Stopped at Mobile OTP</option>
            <option value="pan">Stopped at PAN Check</option>
            <option value="id_check">Stopped at ID Check</option>
            <option value="selfie">Stopped at Selfie</option>
            <option value="review">Stopped at Final Review</option>
          </select>

          {hasActiveFilter && (
            <button
              type="button"
              onClick={() =>
                onChangeFilters({
                  group: "all",
                  phone: "all",
                  light: "all",
                  outcome: "all",
                })
              }
              className="rounded-lg border border-[#e4ded1] bg-[#f3efe6] px-2.5 py-1.5 font-semibold text-[#1c1917] hover:bg-[#eae4d7] transition-colors cursor-pointer"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-[#e4ded1] bg-white">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-[#e4ded1] bg-[#f3efe6] text-[10px] font-semibold uppercase tracking-wider text-[#57534e]">
              <th className="py-2 px-3">User</th>
              <th className="py-2 px-3">Flow</th>
              <th className="py-2 px-3">Phone</th>
              <th className="py-2 px-3">Lighting</th>
              <th className="py-2 px-3 text-center">OTP</th>
              <th className="py-2 px-3 text-center">PAN</th>
              <th className="py-2 px-3 text-center">ID</th>
              <th className="py-2 px-3 text-center">Selfie</th>
              <th className="py-2 px-3 text-center">Review</th>
              <th className="py-2 px-3">Result</th>
              <th className="py-2 px-3 text-right">Retries</th>
              <th className="py-2 px-3 text-right">Time</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#e4ded1] font-mono tabular-nums">
            {visibleRows.length === 0 ? (
              <tr>
                <td
                  colSpan={12}
                  className="py-6 text-center text-[#78716c] font-sans"
                >
                  No matching rows in this sample. Try clicking Clear above.
                </td>
              </tr>
            ) : (
              visibleRows.map((u) => (
                <tr key={`${u.group}-${u.id}`} className="hover:bg-[#faf8f4]">
                  <td className="py-2 px-3 text-[#57534e]">#{u.id}</td>
                  <td className="py-2 px-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-sans font-semibold ${
                        u.group === "treatment"
                          ? "bg-[#e8f3ec] text-[#1b5e3f]"
                          : "bg-[#f3efe6] text-[#57534e]"
                      }`}
                    >
                      {u.group === "treatment" ? "New Fix" : "Old Flow"}
                    </span>
                  </td>
                  <td className="py-2 px-3 text-[#1c1917] font-sans capitalize">
                    {u.phone}
                  </td>
                  <td className="py-2 px-3 text-[#1c1917] font-sans capitalize">
                    {u.light}
                  </td>
                  <td className="py-2 px-3 text-center">{badge(u.otp)}</td>
                  <td className="py-2 px-3 text-center">{badge(u.pan)}</td>
                  <td className="py-2 px-3 text-center">{badge(u.id_check)}</td>
                  <td className="py-2 px-3 text-center">{badge(u.selfie)}</td>
                  <td className="py-2 px-3 text-center">{badge(u.review)}</td>
                  <td className="py-2 px-3 font-sans font-medium text-[#1c1917]">
                    {getStoppedAtLabel(u)}
                  </td>
                  <td className="py-2 px-3 text-right text-[#1c1917]">
                    {u.selfieReached ? u.selfieRetries : "-"}
                  </td>
                  <td className="py-2 px-3 text-right text-[#57534e]">
                    {u.timeToFinishMinutes !== null
                      ? `${u.timeToFinishMinutes}m`
                      : "-"}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
