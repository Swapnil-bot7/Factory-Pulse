"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import Link from "next/link";
import type { ReactNode } from "react";

const workflow = [
  { number: "01", label: "Report issue" },
  { number: "02", label: "Assign maintenance" },
  { number: "03", label: "Log repair" },
  { number: "04", label: "Verify resolution" },
];

const features = [
  {
    title: "Capture reports with context",
    description: "Keep symptoms, shift details, and actions together.",
    icon: "report",
  },
  {
    title: "Preserve machine history",
    description: "Give each shift a clear record of earlier issues.",
    icon: "history",
  },
  {
    title: "Verify repairs before closure",
    description: "Record technician work and supervisor sign-off.",
    icon: "verify",
  },
];

function PulseMark() {
  return (
    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-500 text-slate-950 shadow-sm">
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 12h4l3-7 4 14 3-7h4" />
      </svg>
    </span>
  );
}

function FeatureIcon({ type }: { type: string }) {
  const paths: Record<string, ReactNode> = {
    report: <><path d="M8 4h8l4 4v12H4V4h4Z" /><path d="M8 10h8M8 14h8M8 18h4" /></>,
    history: <><path d="M3 12a9 9 0 1 0 2.6-6.4L3 8" /><path d="M3 3v5h5M12 7v5l3 2" /></>,
    verify: <><path d="m5 12 4 4L19 6" /><circle cx="12" cy="12" r="10" /></>,
  };
  const key = type === "history" ? "history" : type === "verify" ? "verify" : "report";
  return (
    <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-orange-50 text-orange-700">
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {paths[key]}
      </svg>
    </span>
  );
}

export default function LandingPage() {
  const router = useRouter();
  const [isOpeningDemo, setIsOpeningDemo] = useState(false);

  const openDemo = () => {
    if (isOpeningDemo) return;
    setIsOpeningDemo(true);
    window.setTimeout(() => router.push("/dashboard"), 450);
  };

  return (
    <main className="min-h-dvh w-full overflow-x-hidden bg-white text-slate-900">
      <div className="flex min-h-dvh w-full flex-col bg-white">
        <header className="flex items-center justify-between gap-4 border-b border-slate-200 px-5 py-4 sm:px-10">
          <Link href="/" className="flex items-center gap-3" aria-label="FactoryPulse home">
            <PulseMark />
            <span className="text-xl font-bold tracking-tight sm:text-2xl">FactoryPulse</span>
          </Link>
        </header>

        <div className="flex flex-1 flex-col justify-center px-6 py-14 sm:px-12 sm:py-20">
          <section className="mx-auto w-full max-w-6xl text-center">
            <p className="mb-5 text-sm font-bold uppercase tracking-[0.22em] text-orange-700 sm:text-base">Shift continuity for industrial teams</p>
            <h1 className="text-5xl font-bold leading-[1.04] tracking-tight text-slate-950 sm:text-6xl lg:text-8xl">
              Keep every shift in sync.
            </h1>
            <p className="mx-auto mt-6 max-w-4xl text-lg leading-8 text-slate-600 sm:text-xl sm:leading-9 lg:text-2xl">
              Turn machine issue reports into tracked repairs and verified handoffs—so every shift knows what happened and what’s next.
            </p>
            <button
              type="button"
              onClick={openDemo}
              disabled={isOpeningDemo}
              aria-busy={isOpeningDemo}
              className="mt-9 inline-flex min-h-14 items-center justify-center gap-2 rounded-xl bg-orange-500 px-10 text-lg font-semibold text-slate-950 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-orange-400 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-700 active:translate-y-0 active:scale-[0.98] disabled:cursor-wait disabled:bg-orange-400"
            >
              {isOpeningDemo && (
                <svg viewBox="0 0 24 24" className="h-4 w-4 motion-safe:animate-spin" fill="none" aria-hidden="true">
                  <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
                  <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                </svg>
              )}
              <span aria-live="polite">{isOpeningDemo ? "Opening..." : "Explore"}</span>
            </button>
          </section>

          <section className="mx-auto mt-16 w-full max-w-7xl" aria-label="FactoryPulse workflow">
            <ol className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {workflow.map((step, index) => (
                <li key={step.number} className="flex min-h-20 items-center gap-4 rounded-2xl border border-slate-200 bg-slate-50 px-5 py-4 transition-colors hover:border-orange-200 hover:bg-orange-50/40 sm:px-5">
                  <span className="font-mono text-base font-semibold text-orange-700">{step.number}</span>
                  <span className="text-base font-semibold text-slate-800 sm:text-lg">{step.label}</span>
                  {index < workflow.length - 1 && <span className="ml-auto hidden text-lg text-slate-400 lg:inline" aria-hidden="true">→</span>}
                </li>
              ))}
            </ol>
          </section>

          <section className="mx-auto mt-6 grid w-full max-w-7xl grid-cols-1 gap-5 sm:grid-cols-3" aria-label="Key benefits">
            {features.map((feature) => (
              <article key={feature.title} className="h-full rounded-2xl border border-slate-200 bg-white p-7 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-orange-200 hover:shadow-md sm:p-8">
                <FeatureIcon type={feature.icon} />
                <h2 className="mt-5 text-xl font-semibold leading-7 tracking-tight text-slate-900 sm:text-2xl">{feature.title}</h2>
                <p className="mt-3 text-base leading-7 text-slate-600 sm:text-lg sm:leading-8">{feature.description}</p>
              </article>
            ))}
          </section>
        </div>
      </div>
    </main>
  );
}
