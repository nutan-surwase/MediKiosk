# MediKiosk – implementation status for this build

This package extends the previous Full-Stack Foundation Phase 1–2 ZIP. It is an incremental implementation, not a claim that every item in the original eight-phase specification is production-complete.

## Added in this build
- Express routes for diagnostic bookings, consultation draft/finalize/read, notification listing, authenticated document upload/download, and X-ray request/read.
- Upload limits (10 MB), MIME/extension allow-list, random server-side filenames, hospital-scoped document lookup, and authenticated download.
- Hospital-scoped booking listing and management for authenticated staff.
- Consultation writes are doctor-role restricted; finalization requires notes.
- API helper methods for the new endpoints.
- Reusable patient-field validators, browser speech input, loading/empty/error states, token-only queue display, and a basic printable patient-history component.
- Five additional symptom intake JSON modules: pregnancy/antenatal, child health, eye, ENT, and mental wellbeing. These are intake prompts only, not validated clinical protocols.
- Production startup now refuses a missing/short JWT secret.

## Existing behavior
- Existing pages, DemoContext, DoTests localStorage booking flow, language dictionaries, and existing demo flows were not replaced. API mode remains opt-in (`VITE_USE_API=true`); the existing local demo mode remains the default.

## Not complete / not verified
- DemoContext is not fully migrated to API mode; auth and all case actions are not fully wired end-to-end from every portal.
- Socket.IO is not subscribed to by DemoContext/portals for live UI refresh.
- Full demo-seed parity, booking capacity/slot conflict enforcement, patient portal history integration, frontend upload progress/retry, complete notifications UI/provider integrations, audit UI/CSV, real AI adapter, PWA/offline sync, Recharts analytics, dark mode, comprehensive accessibility, and E2E automation remain outstanding.
- The frontend production build could not be verified in this environment: `vite` was unavailable in the current node_modules, and `npm install` timed out. Backend runtime/integration tests were not run because server dependencies/native SQLite module were not installed here.

## Run
1. Root: `npm install`
2. Server: `npm --prefix server install`
3. Copy `server/.env.example` to `server/.env`; set a unique JWT_SECRET (32+ characters).
4. Root `.env` should contain `VITE_USE_API=false` for legacy demo mode. API mode is experimental until the remaining frontend wiring is completed.
5. `npm run server:dev` starts the API; `npm run dev` starts Vite.

Do not use real patient information. This remains a demo/research build and is not a certified clinical system.
