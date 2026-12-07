"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useFactoryPulse } from "@/context/FactoryPulseContext";
import { ROLE_PERSONAS } from "@/data/simulatedData";
import { UserRole } from "@/types/factory";
import {
  DashboardIcon,
  MachineIcon,
  PulseIcon,
  ReportIcon,
  TimelineIcon,
  WrenchIcon,
} from "@/components/Icons";
import { SimulatedBadge } from "@/components/StatusBadges";
import { DemoStoryBar } from "@/components/DemoStoryBar";

const NAV_ITEMS = [
  { href: "/", label: "Overview", icon: DashboardIcon },
  { href: "/machines", label: "Machines", icon: MachineIcon },
  { href: "/report", label: "Shift Report", icon: ReportIcon },
  { href: "/timeline", label: "Timeline", icon: TimelineIcon },
  { href: "/tasks", label: "Tasks", icon: WrenchIcon },
];

const ROLES: UserRole[] = ["Operator", "Technician", "Supervisor"];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    role,
    setRole,
    authProfile,
    authLoading,
    signOut,
    incidents,
    tasks,
    dataSourceMode,
    isLoading,
    isSaving,
    syncError,
    clearSyncError,
    refreshFromDatabase,
  } = useFactoryPulse();
  const persona = ROLE_PERSONAS[role];

  if (pathname.startsWith("/login")) {
    return <>{children}</>;
  }

  const handleSignOut = async () => {
    await signOut();
    router.push("/login");
    router.refresh();
  };

  const openIncidentCount = incidents.filter(
    (i) => i.status !== "Verified & Closed"
  ).length;
  const openTaskCount = tasks.filter(
    (t) => t.status !== "Verified & Closed"
  ).length;

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      {/* Top Industrial Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-800 bg-slate-950 text-slate-100">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-md bg-amber-500 text-slate-950">
                <PulseIcon className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-base font-bold tracking-tight text-white">
                    FactoryPulse
                  </span>
                  {dataSourceMode === "demo" ? (
                    <span className="rounded border border-amber-400/60 bg-amber-500/20 px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-amber-300">
                      Demo mode
                    </span>
                  ) : (
                    <span className="rounded border border-emerald-400/60 bg-emerald-500/20 px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                      Supabase Connected
                    </span>
                  )}
                </div>
                <p className="hidden text-[11px] text-slate-400 sm:block">
                  Shift Continuity & Verified Resolution Log
                </p>
              </div>
            </Link>
          </div>

          {/* Authenticated Role Badge OR Demo Role Switcher */}
          {dataSourceMode === "supabase" ? (
            <div className="flex flex-wrap items-center gap-3">
              {authProfile ? (
                <>
                  <div className="text-right">
                    <p className="text-xs font-semibold text-white">
                      {authProfile.fullName || authProfile.email}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {authProfile.email}
                    </p>
                  </div>
                  <span className="rounded bg-amber-500 px-2.5 py-1 text-xs font-bold text-slate-950">
                    {authProfile.role}
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleSignOut()}
                    className="rounded border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs font-semibold text-slate-200 hover:bg-slate-800"
                  >
                    Sign Out
                  </button>
                </>
              ) : (
                <Link
                  href="/login"
                  className="rounded bg-amber-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-400"
                >
                  Sign In
                </Link>
              )}
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="hidden text-[11px] font-medium uppercase tracking-wider text-slate-400 md:inline"
                title="Demo role switcher only — not secure authentication"
              >
                Demo Role Switcher:
              </span>
              <div
                className="inline-flex rounded-md border border-slate-700 bg-slate-900 p-0.5"
                role="group"
                aria-label="Demo role switcher (not secure authentication)"
              >
                {ROLES.map((r) => {
                  const active = role === r;
                  return (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setRole(r)}
                      className={`rounded px-2.5 py-1 text-xs font-semibold transition-colors ${
                        active
                          ? "bg-amber-500 text-slate-950"
                          : "text-slate-300 hover:bg-slate-800 hover:text-white"
                      }`}
                    >
                      {r}
                    </button>
                  );
                })}
              </div>
              <div className="hidden border-l border-slate-800 pl-3 text-right lg:block">
                <p className="text-xs font-semibold text-slate-200">
                  {persona.name} ·{" "}
                  <span className="font-mono text-amber-400">
                    {persona.badgeId}
                  </span>
                </p>
                <p className="text-[11px] text-slate-400">{persona.shift}</p>
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Main Layout: Desktop Sidebar + Content */}
      <div className="mx-auto flex max-w-7xl">
        <aside className="hidden w-60 shrink-0 border-r border-slate-200 bg-white md:block">
          <div className="sticky top-[57px] flex h-[calc(100vh-57px)] flex-col justify-between p-4">
            <nav className="space-y-1" aria-label="Primary navigation">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname.startsWith(item.href);
                const badge =
                  item.href === "/tasks" && openTaskCount > 0
                    ? openTaskCount
                    : item.href === "/machines" && openIncidentCount > 0
                    ? openIncidentCount
                    : null;

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center justify-between rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                      isActive
                        ? "bg-slate-900 text-white"
                        : "text-slate-700 hover:bg-slate-100 hover:text-slate-950"
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon
                        className={`h-4 w-4 ${
                          isActive ? "text-amber-400" : "text-slate-500"
                        }`}
                      />
                      {item.label}
                    </span>
                    {badge !== null && (
                      <span
                        className={`rounded-full px-2 py-0.5 font-mono text-[11px] font-bold ${
                          isActive
                            ? "bg-amber-500 text-slate-950"
                            : "bg-amber-100 text-amber-900"
                        }`}
                      >
                        {badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>

            <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
              <SimulatedBadge
                label={
                  dataSourceMode === "demo"
                    ? "Demo mode (Browser Only)"
                    : "Supabase Authenticated"
                }
              />
              <div>
                <p className="font-semibold text-slate-800">
                  {dataSourceMode === "supabase"
                    ? `${role}: ${authProfile?.fullName || authProfile?.email || "Signed out"}`
                    : `Demo Role: ${persona.role} (${persona.name})`}
                </p>
                <p className="mt-1 leading-relaxed text-slate-600">
                  {persona.permissionsSummary}
                </p>
              </div>
              <p className="border-t border-slate-200 pt-2 text-[11px] text-slate-500">
                {dataSourceMode === "demo"
                  ? "Demo mode: Supabase is not configured. Changes stay in browser memory and reset on refresh. Role switcher is for demo preview only, not secure auth."
                  : "Authenticated via Supabase Auth. Role permissions are enforced by Postgres Row Level Security."}
              </p>
            </div>
          </div>
        </aside>

        {/* Main View Area */}
        <main className="min-w-0 flex-1 px-4 pb-24 pt-5 sm:px-6 md:pb-10">
          {dataSourceMode === "demo" && (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-md border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs text-amber-950">
              <span>
                <strong>Demo mode:</strong> Supabase env vars are not
                configured, so records run in browser memory (resets on
                refresh). Demo role switcher is not secure authentication.
              </span>
            </div>
          )}
          {syncError && (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-md border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs text-red-900">
              <span>
                <strong>Supabase sync error:</strong> {syncError}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void refreshFromDatabase()}
                  className="rounded border border-red-300 bg-white px-2 py-1 font-semibold text-red-900 hover:bg-red-100"
                >
                  Retry
                </button>
                <button
                  type="button"
                  onClick={clearSyncError}
                  className="rounded border border-red-200 px-2 py-1 font-medium text-red-800 hover:bg-red-100"
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}
          {dataSourceMode === "supabase" && authLoading ? (
            <div className="mb-4 rounded-lg border border-slate-200 bg-white p-6 text-center text-sm text-slate-600 shadow-xs">
              Verifying Supabase session...
            </div>
          ) : dataSourceMode === "supabase" && !authProfile ? (
            <div className="rounded-lg border border-amber-300 bg-white p-6 text-center shadow-xs">
              <h2 className="text-base font-bold text-slate-900">
                Sign-In Required
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Please sign in with your Supabase account to access factory
                records.
              </p>
              <Link
                href="/login"
                className="mt-4 inline-block rounded-md bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
              >
                Go to Sign In →
              </Link>
            </div>
          ) : (
            <>
              {isLoading ? (
                <div className="mb-4 rounded-lg border border-slate-200 bg-white p-6 text-center text-sm text-slate-600 shadow-xs">
                  Loading persisted records from Supabase...
                </div>
              ) : null}
              {isSaving ? (
                <div className="mb-3 rounded border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-medium text-sky-900">
                  Saving update to Supabase...
                </div>
              ) : null}
              <DemoStoryBar />
              {children}
            </>
          )}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-300 bg-white md:hidden"
      >
        <div className="grid grid-cols-5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center justify-center gap-1 py-2 text-[11px] font-medium ${
                  isActive
                    ? "bg-slate-900 text-amber-400"
                    : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
