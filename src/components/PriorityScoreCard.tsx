"use client";

import React from "react";
import { PriorityScoreBreakdown } from "@/types/factory";
import { PriorityTierBadge } from "@/components/StatusBadges";

export function PriorityScoreCard({
  breakdown,
  compact = false,
}: {
  breakdown: PriorityScoreBreakdown;
  compact?: boolean;
}) {
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-700">
            Prototype Maintenance Priority Score
          </p>
          <p className="text-[11px] text-slate-500">
            Rule-based triage score (not a failure prediction)
          </p>
        </div>
        <PriorityTierBadge breakdown={breakdown} />
      </div>

      {!compact && (
        <>
          <div className="mt-3 space-y-2">
            {breakdown.factors.map((factor) => {
              const pct = Math.round((factor.points / factor.maxPoints) * 100);
              return (
                <div key={factor.name} className="text-xs">
                  <div className="flex items-center justify-between text-slate-700">
                    <span className="font-medium">{factor.name}</span>
                    <span className="font-mono font-semibold text-slate-800">
                      {factor.points}/{factor.maxPoints} pts
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full rounded-full bg-amber-500 transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    {factor.reason}
                  </p>
                </div>
              );
            })}
          </div>
          <p className="mt-3 border-t border-slate-200 pt-2 text-[11px] text-slate-500">
            {breakdown.methodologyNote}
          </p>
        </>
      )}
    </div>
  );
}
