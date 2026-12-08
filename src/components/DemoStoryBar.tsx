"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useFactoryPulse } from "@/context/FactoryPulseContext";
import { CheckCircleIcon } from "@/components/Icons";

export function DemoStoryBar() {
  const { demoProgress, setRole, resetDemoState, isSaving, dataSourceMode, isAnonymousSession } =
    useFactoryPulse();
  const [expanded, setExpanded] = useState(false);

  const steps = [
    {
      num: 1,
      title: "Operator reports CNC-04 vibration",
      done: demoProgress.step1ReportedCnc04,
      actionLabel: "Go to Report Form",
      href: "/report?machine=CNC-04",
      targetRole: "Operator" as const,
    },
    {
      num: 2,
      title: "View new + earlier CNC-04 incidents",
      done: demoProgress.step2ViewedRelatedHistory,
      actionLabel: "Open CNC-04",
      href: "/machines/CNC-04",
      targetRole: "Supervisor" as const,
    },
    {
      num: 3,
      title: "Supervisor reviews suggestions & creates task",
      done: demoProgress.step3SupervisorCreatedTask,
      actionLabel: "Open Tasks",
      href: "/tasks",
      targetRole: "Supervisor" as const,
    },
    {
      num: 4,
      title: "Technician records inspection & repair",
      done: demoProgress.step4TechnicianLoggedRepair,
      actionLabel: "Log Repair",
      href: "/tasks",
      targetRole: "Technician" as const,
    },
    {
      num: 5,
      title: "Supervisor verifies & closes task",
      done: demoProgress.step5SupervisorVerifiedClosed,
      actionLabel: "Verify Task",
      href: "/tasks",
      targetRole: "Supervisor" as const,
    },
    {
      num: 6,
      title: "Inspect full chronological timeline",
      done: demoProgress.step6TimelineComplete,
      actionLabel: "View Timeline",
      href: "/machines/CNC-04",
      targetRole: "Supervisor" as const,
    },
  ];

  const completedCount = steps.filter((s) => s.done).length;

  return (
    <div className="mb-5 rounded-lg border border-slate-300 bg-white shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-2.5">
        <div className="flex items-center gap-2.5">
          <span className="rounded bg-slate-900 px-2 py-0.5 font-mono text-[11px] font-bold uppercase tracking-wider text-amber-400">
            Demo Story
          </span>
          <span className="text-sm font-semibold text-slate-800">
            CNC-04 Shift Handoff Walkthrough ({completedCount}/6)
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={isSaving}
            onClick={() => void resetDemoState()}
            className="rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
          >
            {isAnonymousSession ? "Reset Demo Workspace" : dataSourceMode === "supabase" ? "Refresh DB" : "Reset Demo Data"}
          </button>
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
          >
            {expanded ? "Hide Steps" : "Show Steps"}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="grid grid-cols-1 gap-2 p-3 sm:grid-cols-2 lg:grid-cols-3">
          {steps.map((step) => {
            const isNext =
              !step.done &&
              steps.findIndex((s) => !s.done) === step.num - 1;
            return (
              <div
                key={step.num}
                className={`flex items-center justify-between gap-2 rounded-md border px-3 py-2 text-xs ${
                  step.done
                    ? "border-emerald-200 bg-emerald-50/70 text-emerald-950"
                    : isNext
                    ? "border-amber-400 bg-amber-50/80 text-slate-900 ring-1 ring-amber-300"
                    : "border-slate-200 bg-slate-50/60 text-slate-600"
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  {step.done ? (
                    <CheckCircleIcon className="h-4 w-4 shrink-0 text-emerald-600" />
                  ) : (
                    <span
                      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full font-mono text-[10px] font-bold ${
                        isNext
                          ? "bg-amber-500 text-slate-950"
                          : "bg-slate-300 text-slate-700"
                      }`}
                    >
                      {step.num}
                    </span>
                  )}
                  <span className="truncate font-medium">{step.title}</span>
                </div>
                <Link
                  href={step.href}
                  onClick={() => {
                    if (dataSourceMode === "demo" || isAnonymousSession) setRole(step.targetRole);
                  }}
                  className="shrink-0 rounded border border-slate-300 bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-800 hover:bg-slate-100"
                >
                  {step.actionLabel}
                </Link>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
