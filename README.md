# FactoryPulse (Milestone 3 · Supabase Auth & Role-Based RLS)

FactoryPulse is a responsive web application built for a manufacturing hackathon to preserve machine issue history across shifts and help shop-floor teams follow incidents through to verified resolution.

## Persistence & Auth Modes

1. **Demo mode (No Supabase configured):**
   - If `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are not set (or still use placeholder values), the app displays a **Demo mode** badge and runs entirely in browser memory with a **Demo Role Switcher** (`Operator`, `Technician`, `Supervisor`). Refreshing resets changes.
2. **Supabase Authenticated mode:**
   - When configured, FactoryPulse uses cookie-based sessions via `@supabase/ssr` and requires email-and-password sign-in at `/login` before accessing factory data.
   - The Demo Role Switcher is replaced by your authenticated user's assigned role from `public.profiles` (`operator`, `technician`, or `supervisor`).
   - All authenticated users in the factory can read shared machine/incident/timeline history, while Postgres Row Level Security (RLS) restricts writes by role:
     - **Operator**: read factory records + submit incidents.
     - **Technician**: read factory records + update assigned maintenance tasks + add/update work logs.
     - **Supervisor**: read factory records + create/assign maintenance tasks + link related incidents + verify & close completed work.

## Running in Demo Mode (Zero Setup)

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Without `.env.local`, FactoryPulse automatically runs in **Demo mode**.

## Supabase Setup & Incremental Migration

### 1. Apply Database Migrations
- **If you already ran `001_initial_schema.sql`:** Do **not** rerun `001_initial_schema.sql`. Open **Supabase Dashboard -> SQL Editor** and run only [`supabase/migrations/002_auth_profiles_and_rls.sql`](supabase/migrations/002_auth_profiles_and_rls.sql).
- **If setting up a brand-new database:** Run `001_initial_schema.sql` first, then run `002_auth_profiles_and_rls.sql`.

Migration `002_auth_profiles_and_rls.sql`:
- Creates `public.profiles` linked to `auth.users` with roles `'operator'`, `'technician'`, and `'supervisor'` (new users default to `'operator'`).
- Revokes all `anon` access to factory tables and `profiles`, sets explicit `authenticated` grants, drops the old `demo_*` policies, and enforces role-specific RLS policies.
- Prevents authenticated users from inserting, updating, or changing their own `role` in `public.profiles`.

### 2. Create Test Users & Assign Roles Safely (Supabase Dashboard)
1. In **Supabase Dashboard -> Authentication -> Users**, click **Add user -> Create new user** and create three test accounts with email & password (check **Auto Confirm User** for quick local testing):
   - Operator test user (e.g., `operator@factory.local`)
   - Technician test user (e.g., `technician@factory.local`)
   - Supervisor test user (e.g., `supervisor@factory.local`)
2. The `on_auth_user_created` trigger automatically creates a `public.profiles` row for each user with `role = 'operator'`.
3. Open **Supabase Dashboard -> Table Editor -> `profiles`** (or **SQL Editor**) to assign the Technician and Supervisor roles safely as an admin:
   ```sql
   update public.profiles
   set role = 'technician', full_name = 'Carlos Vega', badge_id = 'TECH-208'
   where email = 'technician@factory.local';

   update public.profiles
   set role = 'supervisor', full_name = 'Priya Nair', badge_id = 'SUP-042'
   where email = 'supervisor@factory.local';
   ```
   *(Users cannot self-assign or elevate roles from the client app.)*

### 3. Configure Local Environment Variables
1. Copy `.env.example` to `.env.local`:
   ```powershell
   Copy-Item .env.example .env.local
   ```
2. In **Supabase Dashboard -> Settings -> API**, copy:
   - **Project URL** -> `NEXT_PUBLIC_SUPABASE_URL`
   - **anon / publishable key** -> `NEXT_PUBLIC_SUPABASE_ANON_KEY`
3. *(Optional, for Gemini extraction)* In **Google AI Studio**, create an API key and add it as a **server-only** variable in `.env.local`:
   - `GEMINI_API_KEY=<your-key>`
   - Optional: `GEMINI_MODEL=gemini-3.5-flash-lite` (defaults to `gemini-3.5-flash-lite`)
4. **Security Warning:** Never place a Supabase `service_role` key or `GEMINI_API_KEY` under `NEXT_PUBLIC_*` or in browser code, and never commit `.env.local`.

### 4. Start the App
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000). You will be redirected to `/login` to sign in with one of your test accounts.

## Gemini Shift Report Extraction

- Available on `/report` for authenticated **Operator** accounts (`POST /api/extract-incident`).
- Uses `@google/genai` on the server only with structured JSON output (`machineId`, `symptom`, `component`, `severity`, `shift`, `actionAlreadyTaken`), returning `null` for unstated fields and validating enums/machine IDs on the server.
- Extracted fields are shown as editable suggestions; nothing is saved until the Operator reviews and clicks **Submit Shift Incident Report**.
- The exact original report text is preserved in `incidents.original_report_text` and displayed in incident details.
- If `GEMINI_API_KEY` is missing, the model fails, or the app is in Demo mode, a fallback message is shown and manual entry continues working normally.

## Deploying to Vercel

FactoryPulse uses standard Next.js App Router structure (`src/app/`, `src/middleware.ts`, server route `src/app/api/extract-incident/route.ts`) and deploys directly to Vercel.

### 1. Vercel Project & Build Settings
- **Framework Preset:** Next.js
- **Build Command:** `npm run build`
- **Install Command:** `npm install`
- **Output Directory:** Leave as default (`.next`)

### 2. Configure Vercel Environment Variables
In **Vercel -> Project Settings -> Environment Variables**, add:
- `NEXT_PUBLIC_SUPABASE_URL` — your Supabase Project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — your Supabase anon / publishable key
- `GEMINI_API_KEY` — your Google AI Studio Gemini API key (server-side only; **never** prefix with `NEXT_PUBLIC_`)
- `GEMINI_MODEL` *(optional)* — defaults to `gemini-3.5-flash-lite`

> **Security:** Never add a Supabase `service_role` key to Vercel environment variables for this app or commit `.env.local`.

### 3. Configure Supabase Auth & Redirect URLs for Your Deployed URL
In **Supabase Dashboard -> Authentication -> URL Configuration**:
- Set **Site URL** to your deployed Vercel URL (for example, `https://your-app.vercel.app`).
- Under **Redirect URLs**, add:
  - `https://your-app.vercel.app/**`
  - `https://*-your-team-or-user.vercel.app/**` *(optional, if using Vercel Preview Deployments)*
  - `http://localhost:3000/**` *(to keep local development working)*

## Available Checks

```bash
npm run typecheck
npm run lint
npm run build
```
