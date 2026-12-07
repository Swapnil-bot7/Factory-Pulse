"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useFactoryPulse } from "@/context/FactoryPulseContext";
import {
  SimulatedBadge,
  TimelineEventBadge,
} from "@/components/StatusBadges";
import { TimelineEventType } from "@/types/factory";

const EVENT_TYPES: Array<"ALL" | TimelineEventType> = [
  "ALL",
  "Incident Reported",
  "Task Created",
  "Repair Logged",
  "Verified & Closed",
];

export default function TimelinePage() {
  const { machines, timelineEvents } = useFactoryPulse();
  const [machineFilter, setMachineFilter] = useState<string>("ALL");
  const [typeFilter, setTypeFilter] = useState<"ALL" | TimelineEventType>(
    "ALL"
  );
  const [search, setSearch] = useState("");
  const [chronologicalAsc, setChronologicalAsc] = useState(true);

  const filteredEvents = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = timelineEvents.filter((evt) => {
      if (machineFilter !== "ALL" && evt.machineId !== machineFilter)
        return false;
      if (typeFilter !== "ALL" && evt.type !== typeFilter) return false;
      if (!q) return true;
      return (
        evt.title.toLowerCase().includes(q) ||
        evt.details.toLowerCase().includes(q) ||
        evt.machineId.toLowerCase().includes(q) ||
        evt.actorName.toLowerCase().includes(q) ||
        (evt.incidentId?.toLowerCase().includes(q) ?? false) ||
        (evt.taskId?.toLowerCase().includes(q) ?? false)
      );
    });
    return chronologicalAsc ? list : [...list].reverse();
  }, [timelineEvents, machineFilter, typeFilter, search, chronologicalAsc]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              Incident History & Shift Timeline
            </h1>
            <SimulatedBadge label="Simulated Ledger" />
          </div>
          <p className="mt-1 text-sm text-slate-600">
            Chronological record of shift reports, maintenance tasks, repair
            notes, and supervisor verifications across shifts.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setChronologicalAsc((prev) => !prev)}
          className="rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 shadow-xs hover:bg-slate-50"
        >
          Sort: {chronologicalAsc ? "Chronological (Oldest → Newest)" : "Latest First (Newest → Oldest)"}
        </button>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-white p-3 shadow-xs sm:grid-cols-3">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search incident, task ID, actor, notes..."
          className="rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-amber-500 focus:outline-none"
        />

        <select
          value={machineFilter}
          onChange={(e) => setMachineFilter(e.target.value)}
          aria-label="Filter by machine"
          className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-amber-500 focus:outline-none"
        >
          <option value="ALL">All Machines</option>
          {machines.map((m) => (
            <option key={m.id} value={m.id}>
              {m.id} · {m.line}
            </option>
          ))}
        </select>

        <select
          value={typeFilter}
          onChange={(e) =>
            setTypeFilter(e.target.value as "ALL" | TimelineEventType)
          }
          aria-label="Filter by event type"
          className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-amber-500 focus:outline-none"
        >
          {EVENT_TYPES.map((t) => (
            <option key={t} value={t}>
              {t === "ALL" ? "All Event Types" : t}
            </option>
          ))}
        </select>
      </div>

      {/* Quick CNC-04 Story Filter */}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="font-semibold text-slate-600">Quick Filter:</span>
        <button
          type="button"
          onClick={() => setMachineFilter("CNC-04")}
          className={`rounded border px-2.5 py-1 font-semibold ${
            machineFilter === "CNC-04"
              ? "border-slate-900 bg-slate-900 text-white"
              : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
          }`}
        >
          CNC-04 Vibration Story
        </button>
        <button
          type="button"
          onClick={() => {
            setMachineFilter("ALL");
            setTypeFilter("ALL");
            setSearch("");
          }}
          className="rounded border border-slate-300 bg-white px-2.5 py-1 font-semibold text-slate-700 hover:bg-slate-50"
        >
          Clear Filters
        </button>
      </div>

      {/* Timeline List */}
      <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-xs sm:p-6">
        {filteredEvents.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500">
            No timeline events match the current filters.
          </p>
        ) : (
          <ol className="space-y-4 border-l-2 border-slate-200 pl-4 sm:pl-6">
            {filteredEvents.map((evt, index) => (
              <li key={evt.id} className="relative">
                <span
                  className={`absolute -left-[21px] sm:-left-[29px] top-2 h-3 w-3 rounded-full border-2 border-white ${
                    evt.type === "Verified & Closed"
                      ? "bg-emerald-500"
                      : evt.type === "Repair Logged"
                      ? "bg-purple-500"
                      : evt.type === "Task Created"
                      ? "bg-sky-500"
                      : "bg-amber-500"
                  }`}
                />
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-slate-500">
                        #{chronologicalAsc ? index + 1 : filteredEvents.length - index}
                      </span>
                      <Link
                        href={`/machines/${evt.machineId}`}
                        className="rounded bg-slate-900 px-2 py-0.5 font-mono text-xs font-bold text-white hover:bg-slate-700"
                      >
                        {evt.machineId}
                      </Link>
                      <TimelineEventBadge type={evt.type} />
                      {evt.badgeText && (
                        <span className="rounded border border-slate-300 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700">
                          {evt.badgeText}
                        </span>
                      )}
                    </div>
                    <span className="font-mono text-xs text-slate-500">
                      {evt.timestamp}
                    </span>
                  </div>

                  <h2 className="mt-2 text-sm font-bold text-slate-900">
                    {evt.title}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-slate-700">
                    {evt.details}
                  </p>

                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-2 text-[11px] text-slate-500">
                    <span>
                      Logged by <strong className="text-slate-700">{evt.actorName}</strong>{" "}
                      ({evt.actorRole}) · {evt.shift}
                    </span>
                    <div className="flex items-center gap-3 font-mono">
                      {evt.incidentId && <span>{evt.incidentId}</span>}
                      {evt.taskId && <span>{evt.taskId}</span>}
                    </div>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}
