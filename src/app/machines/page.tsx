"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useFactoryPulse } from "@/context/FactoryPulseContext";
import { computePrototypePriorityScore } from "@/lib/priority";
import {
  MachineStatusBadge,
} from "@/components/StatusBadges";
import { MachineStatus } from "@/types/factory";

export default function MachinesListPage() {
  const { machines, incidents, tasks } = useFactoryPulse();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | MachineStatus>("ALL");

  const filtered = useMemo(() => {
    return machines
      .filter((m) => {
        if (statusFilter !== "ALL" && m.status !== statusFilter) return false;
        const q = search.trim().toLowerCase();
        if (!q) return true;
        return (
          m.id.toLowerCase().includes(q) ||
          m.name.toLowerCase().includes(q) ||
          m.bay.toLowerCase().includes(q) ||
          m.line.toLowerCase().includes(q)
        );
      })
      .map((machine) => ({
        machine,
        breakdown: computePrototypePriorityScore(machine, incidents, tasks),
        incidentCount: incidents.filter((i) => i.machineId === machine.id)
          .length,
        openIncidentCount: incidents.filter(
          (i) => i.machineId === machine.id && i.status !== "Verified & Closed"
        ).length,
      }));
  }, [machines, incidents, tasks, search, statusFilter]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              Shop-Floor Machines
            </h1>
          </div>
          <p className="mt-1 text-sm text-slate-600">
            Select any asset to inspect simulated readings, prior shift
            incidents, and its verified resolution timeline.
          </p>
        </div>

        <Link
          href="/report"
          className="rounded-md bg-orange-500 px-3.5 py-2 text-sm font-semibold text-slate-950 hover:bg-orange-600"
        >
          + Report Shift Incident
        </Link>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-xl bg-white shadow-sm p-3 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search machine ID, line, or bay (e.g. CNC-04)..."
          className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-amber-500 focus:outline-none sm:max-w-sm"
        />
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              "ALL",
              "Attention Needed",
              "Under Maintenance",
              "Operational",
            ] as const
          ).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-md border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                statusFilter === st
                  ? "border-slate-900 bg-slate-900 text-white"
                  : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              {st === "ALL" ? "All Statuses" : st}
            </button>
          ))}
        </div>
      </div>

      {/* Machine Cards Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {filtered.map(({ machine, breakdown }) => (
          <article key={machine.id} className="group relative overflow-hidden rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-100 transition hover:shadow-md">
            <Link
              href={`/machines/${machine.id}`}
              aria-label={`Open details for ${machine.id}, ${machine.name}`}
              className="absolute inset-0 z-0 rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600"
            />
            <div className="relative z-10 pointer-events-none">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-mono text-xs font-medium text-slate-500">{machine.id}</p>
                  <h2 className="mt-1 text-base font-semibold text-slate-900">{machine.name}</h2>
                  <p className="mt-1 text-sm text-slate-600">{machine.bay} · {machine.line}</p>
                </div>
                <MachineStatusBadge status={machine.status} />
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-slate-100 pt-4 text-sm text-slate-600">
                <span>Vib <strong className="font-medium tabular-nums text-slate-900">{machine.simulatedReadings.vibrationMmS} mm/s</strong></span>
                <span>Temp <strong className="font-medium tabular-nums text-slate-900">{machine.simulatedReadings.temperatureC} °C</strong></span>
                <span>Load <strong className="font-medium tabular-nums text-slate-900">{machine.simulatedReadings.spindleLoadPct}%</strong></span>
              </div>

              <div className="mt-4 flex items-center gap-3">
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-label={`Priority score ${breakdown.totalScore} of 100`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={breakdown.totalScore}>
                  <div className={`h-full rounded-full ${breakdown.tier === "Low" ? "bg-emerald-500" : "bg-amber-500"}`} style={{ width: `${breakdown.totalScore}%` }} />
                </div>
                <span className="shrink-0 text-xs font-medium text-slate-700">{breakdown.totalScore} · {breakdown.tier}</span>
              </div>
            </div>
            <div className="pointer-events-none relative z-10 mt-4 flex justify-end border-t border-slate-100 pt-3">
              <Link
                href={`/report?machine=${machine.id}`}
                className="pointer-events-auto rounded-md px-2 py-1 text-xs font-medium text-slate-600 underline-offset-2 hover:text-orange-700 hover:underline"
              >
                Report issue
              </Link>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
