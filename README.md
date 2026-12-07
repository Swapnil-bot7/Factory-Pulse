# FactoryPulse (Milestone 1 · Frontend Demo)

FactoryPulse is a responsive web application built for a manufacturing hackathon to preserve machine issue history across shifts and help shop-floor teams follow incidents through to verified resolution.

> **Simulated Prototype Notice:** All machine metrics, shift records, and AI-assisted incident matches in this Milestone 1 build use **clearly labeled simulated data** stored in local browser memory. Refreshing the page resets demo changes. No database, IoT hardware, or external AI service is connected yet.

## Screens Included

- **Overview Dashboard (`/`)**: Simulated operational KPIs, attention queue ranked by a transparent **Prototype Maintenance Priority Score** (Severity + Category Recurrence + Shift Carryover + Line Criticality — not a failure prediction), active incidents, and recent timeline activity.
- **Machines List & Details (`/machines`, `/machines/[id]`)**: Filterable machine fleet with simulated readings, mock AI suggestion panel (marked as requiring human review), incident log, and chronological machine timeline.
- **Shift Report Form (`/report`)**: Responsive shift incident intake form with a quick-fill option for the `CNC-04` vibration demo scenario.
- **Incident History / Timeline (`/timeline`)**: Chronological audit trail across shifts covering reports, tasks, repair notes, and supervisor verifications.
- **Maintenance Task View (`/tasks`)**: Role-aware workflow for Supervisors to review mock AI incident matches and create tasks, Technicians to log inspection and repair notes, and Supervisors to verify and close completed work.

## Roles

Use the **Role Switcher** in the top header to test each perspective:
- **Operator** (`Maya Lin · OP-114`): Submits shift incident reports and simulated spot readings.
- **Technician** (`Carlos Vega · TECH-208`): Inspects tasks and records root cause, repair actions, and post-repair checks.
- **Supervisor** (`Priya Nair · SUP-042`): Reviews mock AI incident matches (human review required), creates maintenance tasks, and verifies/closes repairs.

## Demo Walkthrough (`CNC-04` Story)

A collapsible **Demo Story** tracker at the top of the app guides you through all 6 steps:
1. As **Operator**, open **Shift Report** (`/report`), use **Quick Fill: CNC-04 Demo Vibration** (or enter your own vibration report), and submit.
2. Open **CNC-04** (`/machines/CNC-04`) to see the new report alongside earlier `CNC-04` vibration incidents (`INC-2041`, `INC-2068`) and the mock AI match suggestion.
3. Switch to **Supervisor**, open **Tasks** (`/tasks`), review the suggested related incidents, and click **Create Maintenance Task**.
4. Switch to **Technician**, open the new task, record inspection findings & repair notes, and submit for verification.
5. Switch to **Supervisor**, review the repair notes, confirm the checklist, and click **Verify & Close Task**.
6. View **CNC-04** (`/machines/CNC-04`) or **Timeline** (`/timeline`) to see the report, task, repair, and verification in chronological order.

## Running Locally

### Prerequisites
- Node.js 20+ and npm

### Setup & Start
```bash
npm install
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000) in your browser.

### Available Checks
```bash
npm run typecheck
npm run lint
npm run build
```
