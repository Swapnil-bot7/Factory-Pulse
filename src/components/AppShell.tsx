"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useFactoryPulse } from "@/context/FactoryPulseContext";
import { UserRole } from "@/types/factory";
import {
  DashboardIcon,
  MachineIcon,
  PulseIcon,
  ReportIcon,
  TimelineIcon,
  WrenchIcon,
} from "@/components/Icons";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Overview", icon: DashboardIcon },
  { href: "/machines", label: "Machines", icon: MachineIcon },
  { href: "/report", label: "Shift Report", icon: ReportIcon },
  { href: "/timeline", label: "Timeline", icon: TimelineIcon },
  { href: "/tasks", label: "Tasks", icon: WrenchIcon },
];

const ROLES: UserRole[] = ["Operator", "Technician", "Supervisor"];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [navigationOpen, setNavigationOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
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

  if (pathname === "/" || pathname.startsWith("/login")) {
    return <>{children}</>;
  }

  const handleSignOut = async () => {
    await signOut();
    router.push("/");
    router.refresh();
  };

  const openIncidentCount = incidents.filter(
    (incident) => incident.status !== "Verified & Closed"
  ).length;
  const openTaskCount = tasks.filter(
    (task) => task.status !== "Verified & Closed"
  ).length;

  const closeNavigation = () => {
    setNavigationOpen(false);
    menuButtonRef.current?.focus();
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-30 border-b border-slate-800 bg-slate-950 text-slate-100">
        <div className="flex w-full flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setNavigationOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={navigationOpen}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-200 transition hover:bg-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            <Link href="/" className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-orange-500 text-slate-950">
                <PulseIcon className="h-5 w-5" />
              </span>
              <span className="min-w-0">
                <span className="block text-base font-semibold tracking-tight text-white">FactoryPulse</span>
                <span className="hidden text-[11px] text-slate-400 sm:block">Shift Continuity &amp; Verified Resolution Log</span>
              </span>
            </Link>
          </div>

          {dataSourceMode === "supabase" && !isAnonymousSession && authProfile ? (
            <div className="ml-auto flex items-center gap-3">
              <div className="text-right">
                <p className="text-xs font-medium text-white">{authProfile.fullName || authProfile.email}</p>
                <p className="text-[11px] text-slate-400">{authProfile.email}</p>
              </div>
              <span className="rounded-full bg-white px-2.5 py-1 text-xs font-medium text-slate-900">{authProfile.role}</span>
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="rounded-full border border-slate-600 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
              >
                Sign Out
              </button>
            </div>
          ) : (
            <div
              className="ml-auto inline-flex max-w-full items-center gap-0.5 rounded-full border border-slate-700 bg-slate-900 p-1"
              role="group"
              aria-label="Switch workflow role (preview only)"
            >
              {ROLES.map((nextRole) => {
                const active = role === nextRole;
                return (
                  <button
                    key={nextRole}
                    type="button"
                    onClick={() => setRole(nextRole)}
                    aria-pressed={active}
                    className={`whitespace-nowrap rounded-full px-2.5 py-2 text-[11px] font-medium transition-colors sm:px-3 sm:text-xs ${active ? "bg-white text-slate-900" : "text-slate-300 hover:bg-slate-800 hover:text-white"}`}
                  >
                    {active ? "✓ " : ""}{nextRole}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </header>

      {navigationOpen && (
        <>
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={closeNavigation}
            className="fixed inset-0 z-40 cursor-default bg-slate-950/35"
          />
          <aside
            id="factorypulse-navigation"
            role="dialog"
            aria-modal="true"
            aria-label="Main navigation"
            onKeyDown={(event) => {
              if (event.key === "Escape") closeNavigation();
            }}
            className="fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] flex-col bg-white shadow-2xl ring-1 ring-slate-900/10"
          >
            <div className="flex h-16 items-center justify-between border-b border-slate-100 px-5">
              <span className="text-sm font-semibold text-slate-900">Navigation</span>
              <button
                type="button"
                onClick={closeNavigation}
                autoFocus
                aria-label="Close navigation menu"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-slate-500"
              >
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <path d="m6 6 12 12M18 6 6 18" />
                </svg>
              </button>
            </div>

            <nav className="flex-1 space-y-1 p-4" aria-label="Primary navigation">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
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
                    onClick={closeNavigation}
                    className={`relative flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${isActive ? "bg-orange-50 text-orange-800 before:absolute before:inset-y-1 before:left-0 before:w-[3px] before:rounded-full before:bg-orange-500" : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"}`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className={`h-4 w-4 ${isActive ? "text-orange-700" : "text-slate-500"}`} />
                      {item.label}
                    </span>
                    {badge !== null && (
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-900">{badge}</span>
                    )}
                  </Link>
                );
              })}
            </nav>

            {dataSourceMode === "supabase" && (
              <div className="border-t border-slate-100 px-5 py-4">
                <p className="flex items-center gap-2 text-xs font-medium text-slate-600">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
                  Supabase connected
                </p>
              </div>
            )}
          </aside>
        </>
      )}

      <main className="mx-auto min-w-0 w-full max-w-[1680px] px-4 pb-10 pt-6 sm:px-6 xl:px-8">
        {syncError && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
            <span><strong>Supabase sync error:</strong> {syncError}</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void refreshFromDatabase()}
                className="rounded-lg border border-red-300 bg-white px-3 py-1.5 font-medium text-red-900 hover:bg-red-100"
              >
                Retry
              </button>
              <button
                type="button"
                onClick={clearSyncError}
                className="rounded-lg px-3 py-1.5 font-medium text-red-800 hover:bg-red-100"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {dataSourceMode === "supabase" && authLoading ? (
          <div className="mb-4 rounded-xl bg-white p-6 text-center text-sm text-slate-600 shadow-sm">
            Verifying Supabase session...
          </div>
        ) : dataSourceMode === "supabase" && !authProfile && !isAnonymousSession ? (
          <div className="rounded-xl bg-white p-6 text-center shadow-sm ring-1 ring-amber-200">
            <h2 className="text-base font-semibold text-slate-900">Guest session is not ready</h2>
            <p className="mt-1 text-sm text-slate-600">
              Enable anonymous sign-ins in Supabase and confirm migrations 002 and 003 are applied, then reload this page.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
            >
              Retry
            </button>
          </div>
        ) : (
          <>
            {isLoading && (
              <div className="mb-4 rounded-xl bg-white p-6 text-center text-sm text-slate-600 shadow-sm">
                Loading persisted records from Supabase...
              </div>
            )}
            {isSaving && (
              <div className="mb-3 rounded-lg bg-sky-50 px-3 py-2 text-sm font-medium text-sky-900">
                Saving update to Supabase...
              </div>
            )}
            {children}
          </>
        )}
      </main>
    </div>
  );
}
