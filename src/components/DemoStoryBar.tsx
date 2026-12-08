"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useFactoryPulse } from "@/context/FactoryPulseContext";
import { CheckCircleIcon } from "@/components/Icons";

export function DemoStoryBar() {
  const {
    demoProgress,
    setRole,
    resetDemoState,
    isSaving,
    dataSourceMode,
    isAnonymousSession,
  } = useFactoryPulse();
  const [expanded, setExpanded] = useState(false);
  const [showSteps, setShowSteps] = useState(false);

  const steps = [
    { num: 1, title: "Operator reports CNC-04 vibration", done: demoProgress.step1ReportedCnc04, actionLabel: "Open report", href: "/report?machine=CNC-04", targetRole: "Operator" as const },
    { num: 2, title: "Review new and earlier CNC-04 incidents", done: demoProgress.step2ViewedRelatedHistory, actionLabel: "Open machine", href: "/machines/CNC-04", targetRole: "Supervisor" as const },
    { num: 3, title: "Supervisor reviews matches and creates a task", done: demoProgress.step3SupervisorCreatedTask, actionLabel: "Open tasks", href: "/tasks", targetRole: "Supervisor" as const },
    { num: 4, title: "Technician records inspection and repair", done: demoProgress.step4TechnicianLoggedRepair, actionLabel: "Log repair", href: "/tasks", targetRole: "Technician" as const },
    { num: 5, title: "Supervisor verifies and closes the task", done: demoProgress.step5SupervisorVerifiedClosed, actionLabel: "Verify task", href: "/tasks", targetRole: "Supervisor" as const },
    { num: 6, title: "Inspect the complete machine timeline", done: demoProgress.step6TimelineComplete, actionLabel: "View timeline", href: "/machines/CNC-04", targetRole: "Supervisor" as const },
  ];
  const completedCount = steps.filter((step) => step.done).length;

  return (
    <div className={`fixed bottom-20 right-4 z-40 ${expanded ? "w-[min(22rem,calc(100vw-2rem))]" : "w-fit max-w-[calc(100vw-2rem)]"} md:bottom-5 md:right-6`}>
      {expanded ? (
        <section className="overflow-hidden rounded-2xl bg-white shadow-xl ring-1 ring-slate-200" aria-label="CNC-04 walkthrough">
          <div className="flex items-start justify-between gap-3 px-4 pt-4">
            <div>
              <p className="text-sm font-semibold text-slate-900">CNC-04 walkthrough</p>
              <p className="mt-0.5 text-xs text-slate-600">{completedCount} of 6 steps complete</p>
            </div>
            <button type="button" onClick={() => setExpanded(false)} aria-label="Close walkthrough" className="rounded-lg px-2 py-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900">×</button>
          </div>
          <div className="mx-4 mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-label="Walkthrough progress" aria-valuemin={0} aria-valuemax={6} aria-valuenow={completedCount}>
            <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${(completedCount / 6) * 100}%` }} />
          </div>
          <div className="flex gap-2 px-4 py-3">
            <button type="button" onClick={() => setShowSteps((current) => !current)} className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-200">
              {showSteps ? "Hide steps" : "Show steps"}
            </button>
            <button type="button" disabled={isSaving} onClick={() => void resetDemoState()} className="rounded-lg px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-50">
              {isAnonymousSession ? "Reset demo workspace" : dataSourceMode === "supabase" ? "Refresh data" : "Reset demo data"}
            </button>
          </div>
          {showSteps && (
            <ol className="max-h-[min(55vh,26rem)] space-y-1 overflow-y-auto border-t border-slate-100 p-2">
              {steps.map((step) => {
                const isNext = !step.done && steps.findIndex((item) => !item.done) === step.num - 1;
                return (
                  <li key={step.num} className={`flex items-center gap-2 rounded-xl px-2.5 py-2 text-xs ${step.done ? "bg-emerald-50 text-emerald-900" : isNext ? "bg-amber-50 text-slate-900" : "text-slate-600"}`}>
                    {step.done ? <CheckCircleIcon className="h-4 w-4 shrink-0 text-emerald-700" /> : <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-medium ${isNext ? "bg-amber-200 text-amber-900" : "bg-slate-100 text-slate-600"}`}>{step.num}</span>}
                    <span className="min-w-0 flex-1">{step.title}</span>
                    <Link href={step.href} onClick={() => { if (dataSourceMode === "demo" || isAnonymousSession) setRole(step.targetRole); }} className="shrink-0 rounded-md px-2 py-1 font-medium text-slate-700 underline-offset-2 hover:bg-white hover:underline">
                      {step.actionLabel}
                    </Link>
                  </li>
                );
              })}
            </ol>
          )}
        </section>
      ) : (
        <button type="button" onClick={() => setExpanded(true)} aria-label={`Open walkthrough, ${completedCount} of 6 steps complete`} className="inline-flex items-center gap-3 rounded-full bg-slate-900 px-4 py-3 text-left text-sm font-medium text-white shadow-lg transition hover:bg-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900">
          <span className="min-w-0 flex-1">Walkthrough {completedCount}/6</span>
          <span className="h-1.5 w-16 overflow-hidden rounded-full bg-white/20"><span className="block h-full rounded-full bg-emerald-400" style={{ width: `${(completedCount / 6) * 100}%` }} /></span>
        </button>
      )}
    </div>
  );
}
