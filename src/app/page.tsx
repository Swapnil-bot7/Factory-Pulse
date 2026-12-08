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
    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-500 text-slate-950">
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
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
    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-orange-700">
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {paths[key]}
      </svg>
    </span>
  );
}

export default function LandingPage() {
  return (
    <main className="min-h-screen bg-slate-100 px-3 py-3 text-slate-900 sm:px-6 sm:py-6">
      <div className="mx-auto flex min-h-[calc(100vh-1.5rem)] w-full max-w-[1360px] flex-col overflow-hidden rounded-2xl border border-slate-300 bg-white shadow-sm sm:min-h-[calc(100vh-3rem)]">
        <header className="flex items-center justify-between gap-4 border-b border-slate-200 px-5 py-4 sm:px-9">
          <Link href="/" className="flex items-center gap-3" aria-label="FactoryPulse home">
            <PulseMark />
            <span className="text-lg font-bold tracking-tight">FactoryPulse</span>
          </Link>
          <Link href="/dashboard" className="inline-flex min-h-10 items-center rounded-full border border-slate-300 px-4 text-sm font-semibold text-slate-800 transition hover:border-slate-500 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600">
            Open Live Demo <span className="ml-2" aria-hidden="true">→</span>
          </Link>
        </header>

        <div className="flex flex-1 flex-col justify-center px-5 py-12 sm:px-10 sm:py-14">
          <section className="mx-auto max-w-3xl text-center">
            <p className="mb-4 text-xs font-semibold uppercase tracking-[0.18em] text-orange-700">Shift continuity for industrial teams</p>
            <h1 className="text-4xl font-bold tracking-tight text-slate-950 sm:text-5xl lg:text-6xl">Keep every shift in sync.</h1>
            <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-slate-600 sm:text-lg">
              Turn machine issue reports into tracked repairs and verified handoffs—so every shift knows what happened and what’s next.
            </p>
            <Link href="/dashboard" className="mt-8 inline-flex min-h-12 items-center justify-center rounded-lg bg-orange-500 px-6 text-sm font-semibold text-slate-950 shadow-sm transition hover:bg-orange-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-700">
              Explore the Demo <span className="ml-2" aria-hidden="true">→</span>
            </Link>
          </section>

          <section className="mx-auto mt-14 w-full max-w-5xl" aria-label="FactoryPulse workflow">
            <ol className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {workflow.map((step, index) => (
                <li key={step.number} className="flex min-h-16 items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                  <span className="font-mono text-xs font-semibold text-orange-700">{step.number}</span>
                  <span className="text-sm font-medium text-slate-800">{step.label}</span>
                  {index < workflow.length - 1 && <span className="ml-auto hidden text-slate-400 lg:inline" aria-hidden="true">→</span>}
                </li>
              ))}
            </ol>
          </section>

          <section className="mx-auto mt-5 grid w-full max-w-5xl grid-cols-1 gap-3 sm:grid-cols-3" aria-label="Key benefits">
            {features.map((feature) => (
              <article key={feature.title} className="rounded-xl border border-slate-200 bg-white p-5 transition hover:border-slate-300">
                <FeatureIcon type={feature.icon} />
                <h2 className="mt-4 text-base font-semibold tracking-tight text-slate-900">{feature.title}</h2>
                <p className="mt-1.5 text-sm leading-6 text-slate-600">{feature.description}</p>
              </article>
            ))}
          </section>
        </div>

        <footer className="border-t border-slate-200 bg-slate-50 px-5 py-4 text-center text-sm text-slate-600">
          Built for operators, technicians, and supervisors.
        </footer>
      </div>
    </main>
  );
}
