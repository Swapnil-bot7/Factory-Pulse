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
    isAnonymousSession,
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
    router.push("/");
    router.refresh();
  };

  const openIncidentCount = incidents.filter(
    (i) => i.status !== "Verified & Closed"
  ).length;
  const openTaskCount = tasks.filter(
    (t) => t.status !== "Verified & Closed"
  ).length;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Industrial Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-800 bg-slate-950 text-slate-100">
        <div className="flex w-full flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-500 text-slate-950">
                <PulseIcon className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-base font-semibold tracking-tight text-white">
                    FactoryPulse
                  </span>
                  
                </div>
                <p className="hidden text-[11px] text-slate-400 sm:block">
                  Shift Continuity & Verified Resolution Log
                </p>
              </div>
            </Link>
          </div>

          {/* Authenticated Role Badge OR Demo Role Switcher */}
          {dataSourceMode === "supabase" && !isAnonymousSession && authProfile ? (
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
                  <span className="rounded-full bg-white px-2.5 py-1 text-xs font-medium text-slate-900">
                    {authProfile.role}
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleSignOut()}
                    className="rounded-full border border-slate-600 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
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
<div
                className="inline-flex rounded-full border border-slate-700 bg-slate-900 p-1"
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
                      className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                        active
                          ? "bg-white text-slate-900"
                          : "text-slate-300 hover:bg-slate-800 hover:text-white"
                      }`}
                      aria-pressed={active}
                    >
                      {active ? "✓ " : ""}{r}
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
          <span className="rounded-full border border-slate-600 bg-slate-800 px-2.5 py-1 text-[11px] font-medium text-slate-200" title={dataSourceMode === "supabase" ? "Demo records are simulated and stored in your Supabase guest workspace. Role buttons preview workflows; they are not staff authentication." : "Demo records stay in this browser and reset on refresh. Role buttons preview workflows; they are not staff authentication."}>Demo · simulated data</span>
        </div>
      </header>

      {/* Main Layout: Desktop Sidebar + Content */}
      <div className="flex w-full">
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
                    className={`relative flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                      isActive
                        ? "bg-orange-50 text-orange-800 before:absolute before:inset-y-1 before:left-0 before:w-[3px] before:rounded-full before:bg-orange-500"
                        : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon
                        className={`h-4 w-4 ${
                          isActive ? "text-orange-700" : "text-slate-500"
                        }`}
                      />
                      {item.label}
                    </span>
                    {badge !== null && (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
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

            <div className="space-y-1.5 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
              <p className="font-semibold text-slate-800">
                {dataSourceMode === "supabase" && !isAnonymousSession
                  ? `${role}: ${authProfile?.fullName || authProfile?.email || "User"}`
                  : `Demo Role: ${persona.role} (${persona.name})`}
              </p>
              <p className="leading-relaxed">{persona.permissionsSummary}</p>
              <p className="pt-1 text-[11px] text-slate-500">{dataSourceMode === "supabase" ? "Supabase connected" : "Browser-only demo data"}</p>
            </div>
          </div>
        </aside>

        {/* Main View Area */}
        <main className="mx-auto min-w-0 w-full max-w-6xl flex-1 px-4 pb-28 pt-6 sm:px-6 md:pb-10">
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
          ) : dataSourceMode === "supabase" && !authProfile && !isAnonymousSession ? (
            <div className="rounded-lg border border-amber-300 bg-white p-6 text-center shadow-xs">
              <h2 className="text-base font-bold text-slate-900">
                Guest demo is not ready
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Enable anonymous sign-ins in Supabase and confirm migrations 002 and 003 are applied, then reload this page.
              </p>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="mt-4 rounded-md bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
              >
                Retry
              </button>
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
