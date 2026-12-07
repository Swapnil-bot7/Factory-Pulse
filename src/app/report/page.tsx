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
const MAX_REPORT_LENGTH = 1500;

interface ExtractedIncidentSuggestion {
  machineId: string | null;
  symptom: string | null;
  component: string | null;
  severity: IncidentSeverity | null;
  shift: ShiftName | null;
  actionAlreadyTaken: string | null;
}

function ShiftReportFormInner() {
  const searchParams = useSearchParams();
  const initialMachine = searchParams.get("machine") || "CNC-04";

  const {
    machines,
    incidents,
    role,
    setRole,
    authProfile,
    reportIncident,
    dataSourceMode,
    isSaving,
  } = useFactoryPulse();

  const [machineId, setMachineId] = useState(initialMachine);
  const [shift, setShift] = useState<ShiftName>(ROLE_PERSONAS.Operator.shift);
  const [reportedBy, setReportedBy] = useState(
    authProfile
      ? `${authProfile.fullName} (${authProfile.role})`
      : `${ROLE_PERSONAS.Operator.name} (Operator)`
  );
  const [category, setCategory] = useState<IncidentCategory>("Vibration");
  const [severity, setSeverity] = useState<IncidentSeverity>("High");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [rawReportText, setRawReportText] = useState("");
  const [simulatedSpotReading, setSimulatedSpotReading] = useState("");
  const [submittedIncident, setSubmittedIncident] =
    useState<ShiftIncident | null>(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [extracting, setExtracting] = useState(false);
  const [extractError, setExtractError] = useState<string | null>(null);
  const [extractedSuggestion, setExtractedSuggestion] =
    useState<ExtractedIncidentSuggestion | null>(null);

  useEffect(() => {
    const paramMachine = searchParams.get("machine");
    if (paramMachine && machines.some((m) => m.id === paramMachine)) {
      setMachineId(paramMachine);
    }
  }, [searchParams, machines]);

  useEffect(() => {
    if (authProfile) {
      setReportedBy(`${authProfile.fullName} (${authProfile.role})`);
    }
  }, [authProfile]);

  const canSubmitReport =
    dataSourceMode === "demo" || role === "Operator";

  const handleQuickFillDemo = () => {
    if (dataSourceMode === "demo") {
      setRole("Operator");
      setReportedBy("Maya Lin (Operator)");
    }
    const demoTitle = "Unusual spindle vibration during aluminum finishing pass";
    const demoDescription =
      "Strong cyclic vibration felt through fixture plate at 8,200 RPM with audible spindle hum. Paused cycle and logged for supervisor review.";
    setMachineId("CNC-04");
    setShift("Shift A (06:00–14:00)");
    setCategory("Vibration");
    setSeverity("High");
    setTitle(demoTitle);
    setDescription(demoDescription);
    setRawReportText(
      "On Shift A, CNC-04 developed strong cyclic vibration on the spindle and fixture plate at 8,200 RPM during an aluminum finishing pass. High severity. Paused cycle for supervisor review."
    );
    setSimulatedSpotReading("6.4 mm/s RMS (Simulated)");
    setErrorMsg("");
    setExtractError(null);
    setExtractedSuggestion(null);
  };

  const handleExtractWithGemini = async () => {
    const trimmed = rawReportText.trim();
    if (trimmed.length < 5) {
      setExtractError(
        "Enter at least 5 characters in the raw report box before extracting."
      );
      return;
    }

    setExtracting(true);
    setExtractError(null);

    try {
      const response = await fetch("/api/extract-incident", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reportText: trimmed }),
      });

      const data = (await response.json().catch(() => null)) as {
        extracted?: ExtractedIncidentSuggestion;
        error?: string;
      } | null;

      if (!response.ok || !data?.extracted) {
        setExtractError(
          data?.error ||
            "Gemini extraction is unavailable right now. Continue filling out the form manually."
        );
        setExtracting(false);
        return;
      }

      const ext = data.extracted;
      setExtractedSuggestion(ext);

      if (ext.machineId && machines.some((m) => m.id === ext.machineId)) {
        setMachineId(ext.machineId);
      }
      if (ext.shift && SHIFTS.includes(ext.shift)) {
        setShift(ext.shift);
      }
      if (ext.severity && SEVERITIES.includes(ext.severity)) {
        setSeverity(ext.severity);
      }

      if (ext.symptom) {
        const lowerSymptom = ext.symptom.toLowerCase();
        if (lowerSymptom.includes("vibrat") || lowerSymptom.includes("chatter")) {
          setCategory("Vibration");
        } else if (
          lowerSymptom.includes("heat") ||
          lowerSymptom.includes("temp") ||
          lowerSymptom.includes("hot")
        ) {
          setCategory("Thermal");
        } else if (lowerSymptom.includes("leak") || lowerSymptom.includes("weep")) {
          setCategory("Leak");
        } else if (lowerSymptom.includes("noise") || lowerSymptom.includes("hum")) {
          setCategory("Noise");
        } else if (lowerSymptom.includes("align")) {
          setCategory("Alignment");
        } else if (
          lowerSymptom.includes("electr") ||
          lowerSymptom.includes("fault")
        ) {
          setCategory("Electrical");
        }
        setTitle(
          ext.component ? `${ext.symptom} (${ext.component})` : ext.symptom
        );
      }

      const parts: string[] = [];
      if (ext.symptom) parts.push(`Symptom: ${ext.symptom}`);
      if (ext.component) parts.push(`Component: ${ext.component}`);
      if (ext.actionAlreadyTaken) {
        parts.push(`Action already taken: ${ext.actionAlreadyTaken}`);
      }
      if (parts.length > 0) {
        setDescription(parts.join(" · "));
      } else if (!description.trim()) {
        setDescription(trimmed);
      }
    } catch {
      setExtractError(
        "Network error while contacting Gemini extraction endpoint. Continue filling out the form manually."
      );
    } finally {
      setExtracting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) {
      setErrorMsg("Please provide both a short summary title and observations.");
      return;
    }
    setErrorMsg("");
    try {
      const created = await reportIncident({
        machineId,
        shift,
        reportedBy: reportedBy.trim() || `${ROLE_PERSONAS[role].name} (${role})`,
        category,
        severity,
        title: title.trim(),
        description: description.trim(),
        originalReportText:
          rawReportText.trim() || `${title.trim()} — ${description.trim()}`,
        simulatedSpotReading: simulatedSpotReading.trim() || undefined,
      });
      setSubmittedIncident(created);
    } catch {
      setErrorMsg(
        "Could not persist report to Supabase. Check the error banner above."
      );
    }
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
            <SimulatedBadge
              label={
                dataSourceMode === "demo" ? "Demo mode" : "Supabase Persisted"
              }
            />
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

          <div className="mt-3 rounded border border-emerald-200 bg-white p-2.5 text-xs text-slate-700">
            <span className="font-semibold uppercase tracking-wide text-slate-500">
              Preserved Original Report Text:
            </span>{" "}
            {submittedIncident.originalReportText}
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
          {!canSubmitReport && (
            <div className="rounded border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-950">
              Signed in as <strong>{role}</strong>. In authenticated Supabase
              mode, only users with the <strong>Operator</strong> role can
              submit shift incident reports.
            </div>
          )}
          {errorMsg && (
            <div className="rounded border border-red-300 bg-red-50 px-3 py-2 text-xs font-semibold text-red-800">
              {errorMsg}
            </div>
          )}

          {/* Raw Shift Report + Gemini Extraction */}
          <div className="rounded-md border border-slate-200 bg-slate-50 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="rawReportText"
                className="block text-xs font-semibold uppercase tracking-wide text-slate-800"
              >
                Original Shift Report Text (Preserved Verbatim)
              </label>
              <span className="font-mono text-[11px] text-slate-500">
                {rawReportText.length}/{MAX_REPORT_LENGTH}
              </span>
            </div>
            <textarea
              id="rawReportText"
              rows={3}
              maxLength={MAX_REPORT_LENGTH}
              value={rawReportText}
              onChange={(e) => setRawReportText(e.target.value)}
              placeholder="Paste or type what happened in your own words (e.g. 'On Shift A, CNC-04 spindle started vibrating heavily at 8,200 RPM. High severity. Paused cycle.')"
              className="mt-1.5 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-amber-500 focus:outline-none"
            />
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] text-slate-500">
                Optional: use Gemini to prefill editable fields below, or skip
                and enter manually.
              </span>
              <button
                type="button"
                disabled={extracting || !canSubmitReport}
                onClick={() => void handleExtractWithGemini()}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-900 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <SparkleIcon className="h-3.5 w-3.5 text-amber-400" />
                {extracting ? "Extracting..." : "Extract details with Gemini"}
              </button>
            </div>

            {extractError && (
              <div className="mt-2.5 rounded border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-950">
                <strong>Manual fallback:</strong> {extractError}
              </div>
            )}

            {extractedSuggestion && (
              <div className="mt-2.5 rounded-md border border-amber-300 bg-white p-3 text-xs">
                <p className="font-bold text-amber-950">
                  Gemini-Extracted Suggestions — Review & Edit Below Before
                  Submitting
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Nothing has been saved yet. Fields not stated in your report
                  are shown as not specified.
                </p>
                <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 sm:grid-cols-3">
                  <div>
                    <dt className="font-semibold text-slate-600">Machine ID</dt>
                    <dd className="font-mono text-slate-900">
                      {extractedSuggestion.machineId ?? "Not stated (null)"}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-slate-600">Symptom</dt>
                    <dd className="text-slate-900">
                      {extractedSuggestion.symptom ?? "Not stated (null)"}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-slate-600">Component</dt>
                    <dd className="text-slate-900">
                      {extractedSuggestion.component ?? "Not stated (null)"}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-slate-600">Severity</dt>
                    <dd className="text-slate-900">
                      {extractedSuggestion.severity ?? "Not stated (null)"}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-slate-600">Shift</dt>
                    <dd className="text-slate-900">
                      {extractedSuggestion.shift ?? "Not stated (null)"}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-slate-600">
                      Action Taken
                    </dt>
                    <dd className="text-slate-900">
                      {extractedSuggestion.actionAlreadyTaken ??
                        "Not stated (null)"}
                    </dd>
                  </div>
                </dl>
              </div>
            )}
          </div>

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
              {dataSourceMode === "supabase"
                ? "Saves to Supabase and persists across refreshes."
                : "Demo mode: saves locally in browser memory."}
            </span>
            <button
              type="submit"
              disabled={isSaving || !canSubmitReport}
              className="rounded-md bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSaving ? "Saving Report..." : "Submit Shift Incident Report"}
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
