# MediKiosk — SIH26047

**Status: Prototype / SIH Demonstration** (not a production hospital platform)

AI-assisted patient case-taking and hospital workflow prototype, built for
Smart India Hackathon 2026, problem statement **SIH26047**.

## Purpose

MediKiosk lets a patient describe their symptoms and history through a kiosk
or mobile flow, structures that intake for hospital staff, routes the case
to the right department and specialist, and gives the treating doctor a
consolidated view before consultation. The finished consultation becomes
part of that patient's visit history for future continuity of care.



## User Roles

- **Patient** — kiosk (walk-in) or mobile (pre-registration) intake
- **Hospital** — triage review, approval, department/specialist assignment
- **Doctor** — assigned-case workspace, consultation, finalization

## Main Workflow

```
Patient → Documents → Hospital Triage → Approval → Specialist Assignment
        → Doctor Consultation → Verified Record → Patient History
```

Supporting views, reachable from the Hospital Dashboard:
- **Analytics** — read-only operational metrics calculated from current cases
- **Integration Sandbox** — local FHIR R4 / HIS-simulator demonstration
- **Judge Mode** (Shift+Alt+W from the landing screen) — presenter/evidence layer

## Installation

```bash
npm install
```

## Development

```bash
npm run dev
```
Opens at http://localhost:5173

## Production

```bash
npm run build
npm run preview
```

## Environment Variables

None are required. The project has no external API keys — see
**AI Architecture** below for why.

## AI Architecture

`src/services/demoAiService.js` is an adapter boundary for an optional
future AI provider. No live AI service is wired up: every call in that
file returns a deterministic "unavailable" response, and the caller falls
back to the existing structured, rule-based intake/summary logic. This
means the demo:

- has **zero external API calls** and works fully offline
- never fabricates an AI-generated result — `available: false` is always
  accurate, not a fallback message dressed up as an AI answer
- uses deterministic logic (red-flag rules, department routing, FHIR
  generation) everywhere reliability during a live demo matters

## Human-in-the-Loop

| Actor | Responsibility |
|---|---|
| System (deterministic logic) | Collect intake, structure it, surface a suggested priority/department |
| Hospital staff | Review, approve or send back, assign department/specialist |
| Doctor | Verify sources, assess, diagnose, prescribe, finalize the record |

The system never makes a clinical decision. Every screen that shows a
system suggestion also carries a "human-in-the-loop" note stating that
staff/clinicians make the final call.

## Prototype Integrations

- **FHIR R4** (`src/services/fhirExport.js`) — builds a FHIR-shaped Bundle
  from a case's own captured fields. Fields the case doesn't have are
  omitted, never filled with placeholder values.
- **HIS Simulator** (Integration Sandbox, Hospital Dashboard) — a local,
  deterministic simulation of a hospital information system receiving a
  FHIR bundle. No network request is made; the "Demo HIS" reference ID is
  generated locally.
- **ABDM** — labeled as an *integration-ready prototype* only. There is no
  live ABDM connection, no NHA certification, and the UI does not claim
  either.

## Demo Data

All patient and doctor data in the app is fictional demo data
(`src/data/cases.js`, `src/data/specialists.js`, `src/services/demoEngine.js`):
no real names, ABHA numbers, phone numbers, or medical records are used
anywhere in the source.

## SIH Demo Guide

Recommended order, using **Reset Demo** (War Room / Shift+Alt+W) before
starting:

1. **Emergency case** — Rajesh Patil, 48, chest pain, breathlessness,
   sweating, hypertension, penicillin allergy → expect HIGH priority,
   Cardiology routing, specialist assignment, doctor consultation,
   completed record.
2. **Routine case** — Anita Sharma, fever → expect NORMAL priority,
   General Medicine routing, to show the system isn't emergency-only.
3. **Ayurveda case** — joint/body pain → expect AYUSH intake and Ayurveda
   department routing, to show AYUSH support.

After the live flow, open **Judge Mode** to show why a case was flagged
high priority, why it was routed to a given department, where the
information came from, and what the doctor verified.

## Known Limitations

Documented honestly, not hidden or exaggerated:

- **Persistence is local only** (browser `localStorage`) — there is no
  backend database. Clearing browser storage clears demo state.
- **FHIR export is a prototype** — it reflects only fields the case
  actually captured; it has not been through conformance certification.
- **HIS Simulator is local-only** — it does not contact any real hospital
  information system.
- **AI is a local fallback by design** — there is no live model call in
  this build (see AI Architecture above).
- **Staff-facing screens (Hospital/Doctor) are English-only** by design;
  only the patient-facing kiosk/mobile flow is translated into Hindi and
  Marathi (`src/i18n/dict.js`).
- **No authentication or role-based access control.** The landing screen's
  role selector is a workspace switcher, not a login — any user of the
  running app can open any of the Patient, Hospital, or Doctor views.
  This is a real gap for anything beyond a supervised demo and should be
  treated as unimplemented, not "prototype-level," access control.
- **No dedicated notification system.** In-app confirmation toasts exist
  after actions (e.g. "Case approved", "Assigned to Dr. X"), but there is
  no cross-portal or asynchronous notification layer.

## Technology Stack

(Only what's actually in `package.json` / source.)

- React + Vite
- Plain CSS (`src/styles/layout.css`, `src/index.css`) — no CSS framework
- No state-management library beyond React context (`src/context/DemoContext.jsx`)
- No backend, no database, no external API dependency

## Project Structure

- `src/i18n/dict.js` — patient-facing UI strings (Hindi default, Marathi, English)
- `src/context/DemoContext.jsx` — shared demo state across all portals
- `src/components/Kiosk/` — patient kiosk flow (registration → intake → documents → confirm)
- `src/components/Mobile/` — patient mobile pre-registration flow
- `src/components/Portals/` — Hospital Dashboard (triage, analytics, integration sandbox) and Doctor Portal
- `src/components/WarRoom/` — presenter Judge Mode and demo-reset overlay
- `src/services/` — deterministic demo/red-flag/FHIR/queue logic

## Final Product Status

**Prototype / SIH Demonstration.** This is not a production hospital
platform: it has no backend, no authentication, and no live external
integrations. Real deployment would require clinical validation, a
security audit, genuine authentication/RBAC, and certified ABDM/HIS
integration.

## Demo users and seeded records

This build includes demo patient data for presentation/testing:

### General OPD demo patients (5)
- Aarav Patil — 9999999101 — PIN 1234
- Neha Deshmukh — 9999999102 — PIN 1234
- Rohan Jadhav — 9999999103 — PIN 1234
- Snehal More — 9999999104 — PIN 1234
- Vikram Kulkarni — 9999999105 — PIN 1234

### AYUSH OPD demo patients (5)
- Kavya Joshi — 9999999201 — PIN 1234
- Suresh Pawar — 9999999202 — PIN 1234
- Meenal Shinde — 9999999203 — PIN 1234
- Aditya Bhosale — 9999999204 — PIN 1234
- Pooja Wankhede — 9999999205 — PIN 1234

The kiosk and mobile login screens include one-click demo-user shortcuts. The build also seeds 15 fictional clinical records across General OPD and AYUSH OPD with mixed categories (cardiology, fever, headache, cough, hypertension, diabetes, knee pain, acidity, sleep disturbance, constipation, migraine, etc.) and distributes them across the demo admin and doctor queues.

### Demo staff
All demo staff accounts use password **demo1234** and belong to **H001 — MediKiosk Demo Hospital**.

#### Admins (5)
- ADM-001 — Demo Admin — admin@demo.medikiosk
- ADM-002 — Admin Two — admin2@demo.medikiosk
- ADM-003 — Admin Three — admin3@demo.medikiosk
- ADM-004 — Admin Four — admin4@demo.medikiosk
- ADM-005 — Admin Five — admin5@demo.medikiosk

#### Specialist doctors (5)
- Dr. Anjali Sharma — Cardiology — doctor@demo.medikiosk
- Dr. Priya Shah — General Medicine — priya@demo.medikiosk
- Dr. Neha Rao — Neurology — neha@demo.medikiosk
- Dr. Arjun Joshi — Dermatology — arjun@demo.medikiosk
- Vd. S. Kulkarni — Ayurveda / Kayachikitsa — kulkarni@demo.medikiosk

The demo queue contains 15 fictional clinical records, distributed across all five admin queues and all five specialist doctor queues.

## Demo Queue Data (2026-09-12)
The demo seed now provides a populated hospital/admin experience: 12 Pending Review, 12 Assignment Pending, 12 Assigned, 12 Completed, 12 Waiting for Arrival, and 12 Recycle Bin records, plus 12 Pending Staff doctor applications. The Hospital Dashboard opens in Hospital-wide scope by default so these queues are visible immediately; My Queue remains available for per-admin filtering.

Demo patient logins, five admin accounts, five active specialist doctor accounts, and fictional multi-category cases remain available for demonstrations.

## Incremental backend foundation

The repository now includes an Express + SQLite API foundation under `server/`, an API fetch wrapper at `src/services/apiClient.js`, a Socket.IO client helper, and a Vite proxy. The original demo mode remains the default. Copy `.env.example` to `.env` and keep `VITE_USE_API=false` to retain the existing localStorage-only behaviour. To start the API locally, install root dependencies and run `npm run server`; to start both dev processes use `npm run dev:all`. The API server reads `server/.env` (copy `server/.env.example` there), defaults to port 4000, and seeds fictional H001 staff accounts with password `demo1234` on first database creation.

**Important:** this is an incremental backend foundation, not completion of all requested eight phases. The current portals have not yet all been migrated to API mode, and uploads, bookings, full realtime UI, PWA/offline sync, voice input, patient history, expanded analytics, and complete validation are still pending. SMS/email and LLM integrations are not active by default. Do not deploy this as a production clinical system.

## Additional API routes (incremental build)
- `POST /api/bookings` (public demo booking creation); `GET /api/bookings`, `PATCH /api/bookings/:id/reschedule`, `PATCH /api/bookings/:id/cancel` (staff session required)
- `POST /api/consultations/:caseId/draft`, `POST /api/consultations/:caseId/finalize`, `GET /api/consultations/:caseId`
- `POST /api/uploads/:caseId` (multipart field `file`; PDF/JPG/PNG, max 10 MB), `GET /api/uploads/:documentId/download`
- `POST /api/xray`, `GET /api/xray/:caseId`
- `GET /api/notifications` (admin)

See `docs/IMPLEMENTATION_STATUS_FINAL_BUILD.md` for verified and outstanding work. This is a demo system; do not enter real patient data.
