import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { INITIAL_MACHINES } from "@/data/simulatedData";
import { IncidentSeverity, ShiftName } from "@/types/factory";

const MAX_REPORT_LENGTH = 1500;
const MIN_REPORT_LENGTH = 5;

const ALLOWED_SEVERITIES: readonly IncidentSeverity[] = [
  "Low",
  "Medium",
  "High",
  "Critical",
];

const ALLOWED_SHIFTS: readonly ShiftName[] = [
  "Shift A (06:00–14:00)",
  "Shift B (14:00–22:00)",
  "Shift C (22:00–06:00)",
];

export interface ExtractedIncidentFields {
  machineId: string | null;
  symptom: string | null;
  component: string | null;
  severity: IncidentSeverity | null;
  shift: ShiftName | null;
  actionAlreadyTaken: string | null;
}

function asNullableTrimmedString(value: unknown): string | null | undefined {
  if (value === null || value === undefined) return null;
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export async function POST(request: NextRequest) {
  try {
    const origin = request.headers.get("origin");
    if (origin && origin !== new URL(request.url).origin) {
      return NextResponse.json({ error: "Cross-origin requests are not allowed." }, { status: 403 });
    }
    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return NextResponse.json(
        {
          error:
            "Supabase Auth is not configured (Demo mode). Please continue entering details manually.",
        },
        { status: 503 }
      );
    }

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Authentication required. Please sign in as an Operator." },
        { status: 401 }
      );
    }

    if (!user.is_anonymous) {
      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .maybeSingle();

      if (profileError || !profile) {
        return NextResponse.json(
          { error: "Unable to verify user profile role." },
          { status: 403 }
        );
      }

      if (profile.role !== "operator") {
        return NextResponse.json(
          { error: "Gemini extraction is only available to operator accounts and guest demo sessions." },
          { status: 403 }
        );
      }
    }

    const body = (await request.json().catch(() => null)) as {
      reportText?: unknown;
    } | null;

    if (!body || typeof body.reportText !== "string") {
      return NextResponse.json(
        { error: "Request must include a reportText string." },
        { status: 400 }
      );
    }

    const reportText = body.reportText.trim();
    if (reportText.length < MIN_REPORT_LENGTH) {
      return NextResponse.json(
        {
          error: `Please enter at least ${MIN_REPORT_LENGTH} characters of report text before extracting.`,
        },
        { status: 400 }
      );
    }

    if (reportText.length > MAX_REPORT_LENGTH) {
      return NextResponse.json(
        {
          error: `Report text exceeds the ${MAX_REPORT_LENGTH}-character limit.`,
        },
        { status: 400 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey || apiKey === "your-gemini-api-key") {
      return NextResponse.json(
        {
          error:
            "Gemini extraction is unavailable because GEMINI_API_KEY is not configured on the server. You can continue filling out the form manually.",
        },
        { status: 503 }
      );
    }

    const { data: allowed, error: limitError } = await supabase.rpc(
      "consume_gemini_extraction_limit"
    );
    if (limitError) {
      return NextResponse.json(
        { error: "Gemini rate limiting is unavailable. Apply migration 003 before enabling extraction." },
        { status: 503 }
      );
    }
    if (!allowed) {
      return NextResponse.json(
        { error: "Extraction limit reached. Please wait before trying again." },
        { status: 429 }
      );
    }

    const { data: machineRows } = await supabase
      .from("machines")
      .select("id")
      .order("id", { ascending: true });

    const allowedMachineIds =
      machineRows && machineRows.length > 0
        ? machineRows.map((row) => String(row.id))
        : INITIAL_MACHINES.map((m) => m.id);

    const rawModelEnv = process.env.GEMINI_MODEL?.trim();
    const modelName = (
      rawModelEnv && rawModelEnv.length > 0
        ? rawModelEnv
        : "gemini-3.5-flash-lite"
    ).replace(/^models\//, "");

    const ai = new GoogleGenAI({ apiKey });

    const systemInstruction = [
      "You extract structured shift incident fields from a single manufacturing operator report.",
      "Return ONLY fields explicitly supported by the operator's report text.",
      "Use null for any field not stated or not clearly implied by the report.",
      "Do NOT invent sensor readings, diagnoses, root causes, or maintenance advice.",
      `Allowed machineId values: ${allowedMachineIds.join(", ")} (or null).`,
      `Allowed severity values: ${ALLOWED_SEVERITIES.join(", ")} (or null).`,
      `Allowed shift values: ${ALLOWED_SHIFTS.join(", ")} (or null).`,
    ].join("\n");

    const interaction = await ai.interactions.create({
      model: modelName,
      input: reportText,
      system_instruction: systemInstruction,
      store: false,
      generation_config: {
        temperature: 0,
      },
      response_format: {
        type: "object",
        additionalProperties: false,
        properties: {
          machineId: { type: ["string", "null"] },
          symptom: { type: ["string", "null"] },
          component: { type: ["string", "null"] },
          severity: { type: ["string", "null"] },
          shift: { type: ["string", "null"] },
          actionAlreadyTaken: { type: ["string", "null"] },
        },
        required: [
          "machineId",
          "symptom",
          "component",
          "severity",
          "shift",
          "actionAlreadyTaken",
        ],
      },
    });

    const rawJsonText = interaction.output_text;
    if (!rawJsonText) {
      return NextResponse.json(
        {
          error:
            "Gemini returned an empty response. Please fill out the form manually.",
        },
        { status: 422 }
      );
    }

    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(rawJsonText) as Record<string, unknown>;
    } catch {
      return NextResponse.json(
        {
          error:
            "Gemini response was not valid JSON. Please fill out the form manually.",
        },
        { status: 422 }
      );
    }

    const machineId = asNullableTrimmedString(parsed.machineId);
    const symptom = asNullableTrimmedString(parsed.symptom);
    const component = asNullableTrimmedString(parsed.component);
    const severity = asNullableTrimmedString(parsed.severity);
    const shift = asNullableTrimmedString(parsed.shift);
    const actionAlreadyTaken = asNullableTrimmedString(
      parsed.actionAlreadyTaken
    );

    if (
      machineId === undefined ||
      symptom === undefined ||
      component === undefined ||
      severity === undefined ||
      shift === undefined ||
      actionAlreadyTaken === undefined
    ) {
      return NextResponse.json(
        {
          error:
            "Gemini returned unexpected field types. Please fill out the form manually.",
        },
        { status: 422 }
      );
    }

    if (machineId !== null && !allowedMachineIds.includes(machineId)) {
      return NextResponse.json(
        {
          error: `Gemini suggested an unrecognized machine ID ("${machineId}"). Please select the machine manually.`,
        },
        { status: 422 }
      );
    }

    if (
      severity !== null &&
      !ALLOWED_SEVERITIES.includes(severity as IncidentSeverity)
    ) {
      return NextResponse.json(
        {
          error: `Gemini suggested an unrecognized severity ("${severity}"). Please choose severity manually.`,
        },
        { status: 422 }
      );
    }

    if (shift !== null && !ALLOWED_SHIFTS.includes(shift as ShiftName)) {
      return NextResponse.json(
        {
          error: `Gemini suggested an unrecognized shift ("${shift}"). Please choose shift manually.`,
        },
        { status: 422 }
      );
    }

    const extracted: ExtractedIncidentFields = {
      machineId,
      symptom,
      component,
      severity: severity as IncidentSeverity | null,
      shift: shift as ShiftName | null,
      actionAlreadyTaken,
    };

    return NextResponse.json({ extracted });
  } catch (err) {
    console.error(
      "Gemini extraction error:",
      err instanceof Error ? err.message : "Unknown error"
    );
    return NextResponse.json(
      {
        error:
          "Failed to extract details with Gemini. You can continue filling out the form manually.",
      },
      { status: 502 }
    );
  }
}
