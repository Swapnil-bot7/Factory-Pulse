# FactoryPulse

**FactoryPulse** is an industrial shift-handoff and maintenance continuity app. It helps teams preserve machine incident context from the first operator report through inspection, repair, supervisor verification, and closure.

- **Chosen vertical:** Industries — manufacturing operations and industrial maintenance.
- **Source repository:** https://github.com/Swapnil-bot7/Factory-Pulse
- **Live application:** https://factory-pulse-snowy.vercel.app/

<img width="1917" height="1076" alt="Screenshot 2026-12-08 131054" src="https://github.com/user-attachments/assets/5929166c-1f61-423e-afe5-aca194398acd" />

## Problem Identified

Machine problems frequently recur across shifts when operator observations, past incidents, repair notes, and verification results are scattered or lost during handoff. Without accessible history, technicians waste time restarting investigations from scratch, while supervisors lack clear visibility into whether repairs were properly verified and closed.

FactoryPulse eliminates this continuity gap by consolidating every incident log, diagnostic note, and maintenance record into a single, chronological machine timeline—giving every shift instant context and full accountability.

## Target Audience

- Machine operators who report abnormal conditions during a shift.
- Maintenance technicians who inspect equipment and record repairs.
- Supervisors who connect recurring incidents, assign work, and verify closure.
- Manufacturing teams that need a clear, reviewable handoff record.

## Proposed Solution

FactoryPulse provides one workflow for reporting, reviewing, repairing, and verifying machine incidents. It retains the operator's original report alongside structured fields, surfaces earlier related incidents for human review, tracks the maintenance task, and records a chronological resolution trail.

The application is a hackathon prototype. It demonstrates workflow continuity; it is not connected to live industrial equipment.

## Approach and Workflow Logic

1. **Operator reports an incident.** The operator selects a machine, shift, category, and severity, then enters a title and observation. A simulated spot reading is optional. The original report text is preserved.
2. **The report is structured.** Optional Gemini extraction proposes fields explicitly supported by the report. The operator can edit every suggestion. Extraction does not diagnose a root cause or issue maintenance instructions, and it never submits the report automatically. Manual entry remains available.
3. **Earlier history is reviewed.** The app displays historical incidents and simulated AI match suggestions. A supervisor reviews the matches and chooses which prior incidents to link; suggestions do not create links or tasks on their own.
4. **A supervisor creates a maintenance task.** The selected incident, linked history, priority, assignee, and instructions are retained together.
5. **A technician records work.** The technician records inspection findings, root cause, repair actions, and a simulated post-repair check.
6. **A supervisor verifies and closes the task.** Verification notes and checklist confirmation are recorded.
7. **The timeline shows the sequence.** Incident, task, repair, and verification events appear in chronological order for the machine.

### Role and data boundaries

- The public demo starts an anonymous Supabase session when Supabase is configured. Its role buttons are **workflow previews**, not secure user identities or authorization.
- Each guest's demo state is stored in a separate `demo_workspaces` row. Row Level Security (RLS) binds the row to that guest session. Anonymous sessions cannot access the shared normalized factory tables.
- Optional staff sessions use roles stored in `public.profiles`; RLS policies enforce staff permissions in the database. No staff sign-in page is shown in the public demo.
- The Gemini API key is used only by the server route. The endpoint validates request size and returned values, checks same-origin browser requests, and applies per-session limits.

## Technology Stack

- **Application:** Next.js 15 App Router, React 19, TypeScript
- **UI:** Tailwind CSS
- **Database and sessions:** Supabase Postgres, Supabase Auth anonymous sessions, Row Level Security, `@supabase/ssr`, `@supabase/supabase-js`
- **AI-assisted report structuring:** Google Gemini through the server-side `@google/genai` SDK
- **Hosting:** Vercel
- **Source control:** GitHub

## Main Features and How to Use the App

Open the [live application](https://factory-pulse-snowy.vercel.app/). When connected mode is configured, the app starts a guest workspace automatically; there is no sign-in step.

- Use the **Operator / Technician / Supervisor** buttons in the upper-right header to preview the workflow from each role's perspective. These buttons are workflow previews, not staff accounts. Open the left navigation with the hamburger button.
- Go to **Shift Report** to enter an incident. Try the CNC-04 quick-fill example or enter a custom observation.
- Use Gemini extraction to get editable field suggestions, or fill out the form manually.
- Visit **Machines** to inspect machine details and prior incidents.
- Use **Tasks** to review suggestions, create a task, log repair details, and verify closure as the role preview changes.
- Open the machine **Timeline** to review the recorded sequence.

The optional Gemini feature requires the server environment variable `GEMINI_API_KEY`. Without it, the report form remains usable manually. Gemini suggestions are not authoritative and require human review.

## Running Locally

### Requirements

- Node.js 20 or later and npm
- A Supabase project for connected guest workspaces
- A Google AI Studio Gemini API key for extraction (optional)

### Install and start

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Without Supabase environment variables, the app starts in browser-only Demo mode; changes reset on refresh and Gemini extraction is unavailable. For connected guest workspaces, configure Supabase as below.

### Supabase setup

1. In the Supabase SQL Editor, apply migrations in order:
   - `supabase/migrations/001_initial_schema.sql`
   - `supabase/migrations/002_auth_profiles_and_rls.sql`
   - `supabase/migrations/003_anonymous_demo_workspaces.sql`
2. If migrations 001 and 002 are already applied, apply **only** migration 003. Do not rerun the earlier migrations.
3. In Supabase **Authentication -> Sign In / Providers**, enable **Anonymous sign-ins**. Do not enable Supabase CAPTCHA protection unless the app is updated to display a challenge and send its token; this version does not include that flow. Supabase applies an IP-based anonymous sign-in rate limit by default.
4. Copy `.env.example` to `.env.local`. In Supabase **Settings -> API**, copy the Project URL and publishable/anon key into:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
5. For Gemini extraction, add `GEMINI_API_KEY` to `.env.local`. Optionally set `GEMINI_MODEL`; the default is `gemini-3.5-flash-lite`.
6. Restart the development server after changing environment variables.

Never place `GEMINI_API_KEY` or the Supabase `service_role` key in a `NEXT_PUBLIC_*` variable, browser code, or Git. Do not commit `.env.local`.

## Deployment

The live demo is hosted at [https://factory-pulse-snowy.vercel.app/](https://factory-pulse-snowy.vercel.app/).

To deploy your own copy:

1. Import the GitHub repository into Vercel. Use the repository root as the project root and the Next.js preset.
2. Add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and server-only `GEMINI_API_KEY` to Vercel Project Environment Variables. `GEMINI_MODEL` is optional.
3. Apply the Supabase migrations and enable Anonymous sign-ins as described above.
4. In Supabase Auth URL Configuration, set the deployed app as the Site URL. Add the deployed URL and any required preview/local URLs to Redirect URLs if using staff authentication redirects.
5. Deploy and open the live URL. Confirm that the guest role switcher appears, a report can be submitted, and Gemini extraction either returns editable suggestions or a clear manual-entry fallback.

Vercel's normal Next.js defaults are suitable: install with `npm install`, build with `npm run build`, and leave Output Directory at its default.

## Assumptions and Limitations

- Machine readings and the seeded CNC-04 incident history are simulated. The app does not ingest PLC, SCADA, sensor, or CMMS data.
- Historical match suggestions are mock/demo suggestions, not a trained predictive-maintenance model.
- Gemini extracts explicitly supported report fields only. It can make mistakes, so staff must review suggestions; manual entry is the fallback.
- The public role switcher previews workflows. It must not be presented as production authentication or access control.
- Anonymous workspaces are tied to the browser's Supabase session. Clearing browser storage, using a different browser/device, or losing the guest session creates a different workspace.
- Demo data is not a safety system and must not be used to make real machine operation or maintenance decisions.

## Verification and Testing

Run the repository checks locally:

```bash
npm run typecheck
npm run lint
npm run build
```

Before submission, verify these workflows on the deployed app and record screenshots or a short screen recording as evidence:

- [ ] Open the live URL in a fresh/private browser and confirm no sign-in page appears.
- [ ] Switch among all three role previews and complete the CNC-04 report → task → repair → supervisor verification → timeline workflow.
- [ ] Refresh the page and confirm the same guest workspace persists; use another private session and confirm it gets a separate workspace.
- [ ] Submit a custom report manually and confirm the original text is retained.
- [ ] Try Gemini extraction with a valid report; verify fields remain editable and no report is submitted until the operator submits it.
- [ ] Try an empty/too-short report, a report over the character limit, a Gemini failure, and a rate-limited request; confirm clear errors and manual entry fallback.
- [ ] Confirm anonymous visitors cannot access the shared normalized factory tables, and verify the server key is absent from browser bundles and client-visible environment variables.
- [ ] Check keyboard operation, visible focus, readable contrast, narrow mobile layout, and desktop layout.

The optional staff account RLS path uses database roles; the public demo role switcher is only a workflow preview.

## Submission Links

- **GitHub repository:** [Swapnil-bot7/Factory-Pulse](https://github.com/Swapnil-bot7/Factory-Pulse)
- **Live application:** [factory-pulse-snowy.vercel.app](https://factory-pulse-snowy.vercel.app/)
