"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useFactoryPulse } from "@/context/FactoryPulseContext";
import { ROLE_PERSONAS } from "@/data/simulatedData";
import {
  IncidentCategory,
  IncidentSeverity,
  ShiftIncident,
  ShiftName,
} from "@/types/factory";
import { SimulatedBadge } from "@/components/StatusBadges";
import { SparkleIcon } from "@/components/Icons";

const SHIFTS: ShiftName[] = [
  "Shift A (06:00–14:00)",
  "Shift B (14:00–22:00)",
  "Shift C (22:00–06:00)",
];

const CATEGORIES: IncidentCategory[] = [
  "Vibration",
  "Thermal",
  "Alignment",
  "Leak",
  "Noise",
  "Electrical",
];

const SEVERITIES: IncidentSeverity[] = ["Low", "Medium", "High", "Critical"];

function ShiftReportFormInner() {
  const searchParams = useSearchParams();
  const initialMachine = searchParams.get("machine") || "CNC-04";

  const { machines, incidents, role, setRole, reportIncident } =
    useFactoryPulse();

  const [machineId, setMachineId] = useState(initialMachine);
  const [shift, setShift] = useState<ShiftName>(ROLE_PERSONAS.Operator.shift);
  const [reportedBy, setReportedBy] = useState(
    `${ROLE_PERSONAS.Operator.name} (Operator)`
  );
  const [category, setCategory] = useState<IncidentCategory>("Vibration");
  const [severity, setSeverity] = useState<IncidentSeverity>("High");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [simulatedSpotReading, setSimulatedSpotReading] = useState("");
  const [submittedIncident, setSubmittedIncident] =
    useState<ShiftIncident | null>(null);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    const paramMachine = searchParams.get("machine");
    if (paramMachine && machines.some((m) => m.id === paramMachine)) {
      setMachineId(paramMachine);
    }
  }, [searchParams, machines]);

  const handleQuickFillDemo = () => {
    setRole("Operator");
    setMachineId("CNC-04");
    setShift("Shift A (06:00–14:00)");
    setReportedBy("Maya Lin (Operator)");
    setCategory("Vibration");
    setSeverity("High");
    setTitle("Unusual spindle vibration during aluminum finishing pass");
    setDescription(
      "Strong cyclic vibration felt through fixture plate at 8,200 RPM with audible spindle hum. Paused cycle and logged for supervisor review."
    );
    setSimulatedSpotReading("6.4 mm/s RMS (Simulated)");
    setErrorMsg("");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) {
      setErrorMsg("Please provide both a short summary title and observations.");
      return;
    }
    setErrorMsg("");
    const created = reportIncident({
      machineId,
      shift,
      reportedBy: reportedBy.trim() || `${ROLE_PERSONAS[role].name} (${role})`,
      category,
      severity,
      title: title.trim(),
      description: description.trim(),
      simulatedSpotReading: simulatedSpotReading.trim() || undefined,
    });
    setSubmittedIncident(created);
  };

  const priorMachineIncidents = incidents.filter(
    (i) => i.machineId === machineId && i.id !== submittedIncident?.id
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              Shift Incident Report Form
            </h1>
            <SimulatedBadge label="Local Demo Form" />
          </div>
          <p className="mt-1 text-sm text-slate-600">
            Log an observation during shift handoff. Submitting creates a
            timestamped incident and generates mock historical matches for human
            review.
          </p>
        </div>

        <button
          type="button"
          onClick={handleQuickFillDemo}
          className="rounded-md border border-amber-400 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-950 hover:bg-amber-100"
        >
          Quick Fill: CNC-04 Demo Vibration
        </button>
      </div>

      {submittedIncident && (
        <div className="rounded-lg border-2 border-emerald-400 bg-emerald-50 p-4 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="font-mono text-xs font-bold uppercase tracking-wider text-emerald-800">
                Report Logged · {submittedIncident.id}
              </span>
              <h2 className="mt-0.5 text-base font-bold text-slate-900">
                {submittedIncident.machineId} · {submittedIncident.title}
              </h2>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                href={`/machines/${submittedIncident.machineId}`}
                className="rounded-md bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
              >
                View {submittedIncident.machineId} History & Timeline →
              </Link>
              <Link
                href="/tasks"
                onClick={() => setRole("Supervisor")}
                className="rounded-md bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-400"
              >
                Switch to Supervisor & Review →
              </Link>
            </div>
          </div>

          {submittedIncident.mockSuggestion && (
            <div className="mt-3 rounded-md border border-amber-300 bg-white p-3 text-xs">
              <div className="flex items-center gap-1.5 font-bold text-amber-900">
                <SparkleIcon className="h-4 w-4" />
                Mock AI Suggestion — Requires Human Review
              </div>
              <p className="mt-1 text-slate-700">
                {submittedIncident.mockSuggestion.summarySuggestion}
              </p>
              {submittedIncident.mockSuggestion.relatedIncidents.length > 0 && (
                <ul className="mt-2 space-y-1">
                  {submittedIncident.mockSuggestion.relatedIncidents.map(
                    (match) => (
                      <li key={match.incidentId} className="text-slate-700">
                        <span className="font-mono font-bold">
                          {match.incidentId}
                        </span>{" "}
                        ({match.matchScorePct}% mock match): {match.rationale}
                      </li>
                    )
                  )}
                </ul>
              )}
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-lg border border-slate-200 bg-white p-4 shadow-xs sm:p-6 lg:col-span-7"
        >
          {errorMsg && (
            <div className="rounded border border-red-300 bg-red-50 px-3 py-2 text-xs font-semibold text-red-800">
              {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="machineId"
                className="block text-xs font-semibold uppercase tracking-wide text-slate-700"
              >
                Machine
              </label>
              <select
                id="machineId"
                value={machineId}
                onChange={(e) => setMachineId(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-amber-500 focus:outline-none"
              >
                {machines.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="shift"
                className="block text-xs font-semibold uppercase tracking-wide text-slate-700"
              >
                Shift
              </label>
              <select
                id="shift"
                value={shift}
                onChange={(e) => setShift(e.target.value as ShiftName)}
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-amber-500 focus:outline-none"
              >
                {SHIFTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="category"
                className="block text-xs font-semibold uppercase tracking-wide text-slate-700"
              >
                Issue Category
              </label>
              <select
                id="category"
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as IncidentCategory)
                }
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-amber-500 focus:outline-none"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="severity"
                className="block text-xs font-semibold uppercase tracking-wide text-slate-700"
              >
                Severity
              </label>
              <select
                id="severity"
                value={severity}
                onChange={(e) =>
                  setSeverity(e.target.value as IncidentSeverity)
                }
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-amber-500 focus:outline-none"
              >
                {SEVERITIES.map((sev) => (
                  <option key={sev} value={sev}>
                    {sev}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="reportedBy"
                className="block text-xs font-semibold uppercase tracking-wide text-slate-700"
              >
                Reported By
              </label>
              <input
                id="reportedBy"
                type="text"
                value={reportedBy}
                onChange={(e) => setReportedBy(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-amber-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="title"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-700"
            >
              Incident Summary Title
            </label>
            <input
              id="title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Unusual spindle vibration during finishing pass"
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-amber-500 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="description"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-700"
            >
              Detailed Operator Observation
            </label>
            <textarea
              id="description"
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe RPM/load conditions, sounds, part finish impact, or immediate action taken..."
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-amber-500 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="spotReading"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-700"
            >
              Simulated Spot Reading (Optional)
            </label>
            <input
              id="spotReading"
              type="text"
              value={simulatedSpotReading}
              onChange={(e) => setSimulatedSpotReading(e.target.value)}
              placeholder="e.g. 6.4 mm/s RMS (Simulated)"
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900 placeholder:text-slate-400 focus:border-amber-500 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
            <span className="text-xs text-slate-500">
              Saves locally in browser demo state.
            </span>
            <button
              type="submit"
              className="rounded-md bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
            >
              Submit Shift Incident Report
            </button>
          </div>
        </form>

        {/* Right Side: Existing History Context for Selected Machine */}
        <aside className="space-y-3 rounded-lg border border-slate-200 bg-white p-4 shadow-xs lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">
              Prior History for {machineId}
            </h2>
            <SimulatedBadge label="Simulated History" />
          </div>
          <p className="text-xs text-slate-600">
            Preserving earlier shift reports helps technicians spot recurring
            issues instead of starting from scratch each shift.
          </p>

          {priorMachineIncidents.length === 0 ? (
            <p className="rounded border border-dashed border-slate-200 bg-slate-50 p-4 text-xs text-slate-500">
              No prior incidents recorded for {machineId}.
            </p>
          ) : (
            <div className="space-y-2.5">
              {priorMachineIncidents.map((inc) => (
                <div
                  key={inc.id}
                  className="rounded-md border border-slate-200 bg-slate-50 p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-bold text-slate-900">
                      {inc.id}
                    </span>
                    <span className="rounded bg-slate-200 px-1.5 py-0.5 font-semibold text-slate-800">
                      {inc.category} · {inc.severity}
                    </span>
                  </div>
                  <p className="mt-1 font-semibold text-slate-800">
                    {inc.title}
                  </p>
                  <p className="mt-1 text-slate-600">{inc.description}</p>
                  <p className="mt-1.5 font-mono text-[11px] text-slate-500">
                    {inc.reportedAt} · {inc.status}
                  </p>
                </div>
              ))}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

export default function ShiftReportPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-lg border border-slate-200 bg-white p-6 text-sm text-slate-600">
          Loading shift report form...
        </div>
      }
    >
      <ShiftReportFormInner />
    </Suspense>
  );
}
