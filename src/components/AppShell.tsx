"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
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
  const { role, setRole, incidents, tasks } = useFactoryPulse();
  const persona = ROLE_PERSONAS[role];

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
                  <span className="rounded border border-amber-400/50 bg-amber-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-amber-300">
                    Simulated Demo
                  </span>
                </div>
                <p className="hidden text-[11px] text-slate-400 sm:block">
                  Shift Continuity & Verified Resolution Log
                </p>
              </div>
            </Link>
          </div>

          {/* Role Switcher */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="hidden text-[11px] font-medium uppercase tracking-wider text-slate-400 md:inline">
              Active Role:
            </span>
            <div
              className="inline-flex rounded-md border border-slate-700 bg-slate-900 p-0.5"
              role="group"
              aria-label="Role switcher"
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
              <SimulatedBadge label="Local Demo State" />
              <div>
                <p className="font-semibold text-slate-800">
                  {persona.role}: {persona.name}
                </p>
                <p className="mt-1 leading-relaxed text-slate-600">
                  {persona.permissionsSummary}
                </p>
              </div>
              <p className="border-t border-slate-200 pt-2 text-[11px] text-slate-500">
                All machine metrics, incidents, and AI matches are simulated in
                memory. Refreshing resets demo changes.
              </p>
            </div>
          </div>
        </aside>

        {/* Main View Area */}
        <main className="min-w-0 flex-1 px-4 pb-24 pt-5 sm:px-6 md:pb-10">
          <DemoStoryBar />
          {children}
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
