# MediKiosk enhancement progress

## Batch 1 — Accessibility improvements

Implemented in the existing React/Vite frontend without adding a backend or third-party dependency:

1. **Large-text mode** — global typography scaling, controlled from the Accessibility panel.
2. **High-contrast mode** — stronger foreground/background contrast and visible focus outlines.
3. **Larger touch targets** — increases minimum control height and button padding for touch users.
4. **Reduced-motion mode** — disables animations/transitions and smooth scrolling when enabled.
5. **Keyboard and screen-reader navigation helper** — skip-to-main-content link, keyboard-operable settings disclosure/buttons, pressed-state announcements through an ARIA live region.

**Files changed:**
- `src/components/Shared/AccessibilityTools.jsx` — new accessible settings panel, persisted preferences, and announcements.
- `src/App.jsx` — mounts the accessibility controls and provides the skip-link target.
- `src/styles/layout.css` — responsive panel and global accessibility mode styles.

**Verification status:** source edits are in place and imports/paths were checked manually. A production build could not be run in this environment because dependency installation (`npm ci`) timed out twice; no successful build or browser end-to-end test is claimed. Existing demo accounts, seeded patient data, and workflow/context code were not edited in this batch.

## Deferred / not implemented in this batch

No backend, authentication, database, ABDM live connection, external AI, or other advanced server-dependent feature was added. Those items will be attempted only if the existing project supports a safe, testable implementation; otherwise they will be documented as skipped.


## Batch 2 — Patient history continuity improvements

Implemented as local UI/data-view improvements using existing case records (no new backend, external service, or fabricated clinical data):

1. **Archived visit history** — history view now combines active and archived cases.
2. **Duplicate-safe timeline** — visit records are de-duplicated by case ID and sorted by recorded completion/creation date.
3. **Latest vs previous visit comparison** — shows the two most recent completed visits' recorded complaints and diagnoses without claiming a clinical trend.
4. **Prescription history** — displays medication name, dose, frequency, and duration when recorded in the completed consultation.
5. **Follow-up and allergy history** — shows follow-up date/instructions and recorded allergies for each completed visit.

**Files changed:** `src/components/Portals/DoctorPortal.jsx`, `IMPLEMENTATION_PROGRESS.md`.

**Preservation:** Demo credentials, seed data, patient/case records, status transitions, and consultation save/finalize logic were not edited. The existing accessibility changes from Batch 1 were retained.

**Verification:** Static source checks are performed for the changed file and key wiring. A full Vite build/browser end-to-end run is blocked because `npm ci --offline` cannot find a required package in the local npm cache (`yallist@3.1.1`); network installation is unavailable in this environment. No successful production build is claimed.

## Batch 3 — Patient history usability improvements

Implemented with existing visit/case data only:
1. Patient history summary counts for total visits, completed visits, visits with recorded prescriptions, and visits with recorded follow-ups.
2. Search across complaint, diagnosis, department, doctor, follow-up instructions, and medication fields.
3. Filters for all visits, completed visits, and the current case.
4. Prescription indicator on timeline entries where medication details exist.
5. Follow-up indicator on timeline entries where a follow-up date exists.

**Files changed:** `src/components/Portals/DoctorPortal.jsx`, `src/styles/layout.css`, `IMPLEMENTATION_PROGRESS.md`, and new `VERIFICATION_BATCH_03.md`.

**Preservation:** No changes to DemoContext, demo credentials, seeded records, case status transitions, or consultation save/finalize logic. Batch 1 and Batch 2 changes are retained.

**Verification:** All 48 JS/JSX files passed TypeScript transpile/parser checks before and after this batch. Static wiring checks for Batch 1, Batch 2, and all five Batch 3 additions passed. `npm ci --no-audit --no-fund` timed out, so the Vite build, browser interaction tests, and end-to-end runtime flow remain unverified.

## Batch 4 — Patient history usability and clinical detail

Implemented with existing case and consultation data only:
1. Clear-search control for the patient history query.
2. Expand-all / collapse-all controls for the filtered visit timeline, with `aria-expanded` state on individual visit toggles.
3. Visit date fallback from consultation completion timestamp to case creation timestamp, with a safe missing/invalid-date label.
4. Historical management-plan display using the recorded description/plan fields.
5. Prescription history now includes recorded medication instructions.

**Files changed:** `src/components/Portals/DoctorPortal.jsx`, `src/styles/layout.css`, `IMPLEMENTATION_PROGRESS.md`, and new `VERIFICATION_BATCH_04.md`.

**Preservation:** No intentional edits to demo credentials, seeded records, case status transitions, or consultation save/finalize logic. Batch 1–3 changes remain in the source.

**Verification:** Static source assertions for Batch 4 and retained Batch 1–3 wiring passed. Dependency installation timed out; `npm run build` could not run because Vite is unavailable. Browser interaction and full end-to-end workflow tests remain unverified.

## Batch 5 — Patient history filters and export

Implemented using existing visit records only:
1. Visit date range filtering (From / To) using recorded completion or creation date.
2. Newest-first / oldest-first visit sorting.
3. Prescription-only visit filter.
4. Follow-up-only visit filter.
5. Export of the currently filtered visit history to CSV and browser print support. CSV cells are quoted and formula-leading values neutralized.

**Files changed:** `src/components/Portals/DoctorPortal.jsx`, `src/styles/layout.css`, `IMPLEMENTATION_PROGRESS.md`, and new `VERIFICATION_BATCH_05.md`.

**Preservation:** No changes to DemoContext, demo credentials, seeded patient data, patient identifiers, or consultation status transitions. Batch 1–4 changes remain in source.

**Verification:** See `VERIFICATION_BATCH_05.md`. Runtime build and browser workflow testing are only reported as passed if actually completed.

## Batch 6 — Patient history precision filters and reset

Implemented using existing patient visit fields only:
1. Recorded-allergies-only filter (ignores the `Not discussed` placeholder).
2. Visits-with-documents filter using the existing document-name normalizer.
3. Visits-with-diagnosis filter using recorded non-empty diagnosis text.
4. Reset-all-filters action clears every history filter, search, date range, and sort selection.
5. Accessible live status announces the active filter count and the number of visits shown relative to the total.

**Files changed:** `src/components/Portals/DoctorPortal.jsx`, `src/styles/layout.css`, `IMPLEMENTATION_PROGRESS.md`, and new `VERIFICATION_BATCH_06.md`.

**Preservation:** No changes to demo credentials, seeded patient data, DemoContext, patient/case records, case status transitions, consultation save/finalize logic, or integration adapters. Batch 1–5 features remain in source.

**Verification:** All 48 JS/JSX files passed TypeScript transpile/parser checks with zero syntax errors. Static source checks for Batch 1–6 wiring passed. The Batch 5 ZIP passed archive integrity testing before modification and the Batch 6 ZIP was checked after packaging. `npm run build` could not run because the local dependency tree lacks the Vite executable (`vite: not found`); browser and end-to-end runtime tests remain unverified.


## Batch 7 — Patient history search, summary and export completeness

Implemented using existing patient and visit fields only:
1. Expanded history search to include case/patient ID, recorded allergies, and normalized document names, in addition to the existing complaint, diagnosis, doctor, department, follow-up, and medication fields.
2. Added a summary count for visits with recorded allergies (excluding the `Not discussed` placeholder).
3. Added a summary count for visits with uploaded/recorded documents, using the existing `documentNames()` normalizer.
4. Added document names to the patient-history CSV export so exported rows include the same existing document metadata shown in the timeline.
5. Added timeline tags for recorded diagnosis, documents, and allergies; allergy tags receive a distinct warning-style visual treatment.

**Files changed:** `src/components/Portals/DoctorPortal.jsx`, `src/styles/layout.css`, `IMPLEMENTATION_PROGRESS.md`, and new `VERIFICATION_BATCH_07.md`.

**Preservation:** No changes to demo credentials, seeded patient data, DemoContext, case status transitions, consultation save/finalize logic, or integration adapters. Search, summary, tags, and CSV export read existing records only; no clinical information is generated.

**Verification:** See `VERIFICATION_BATCH_07.md`.


## Batch 8 — Patient history summaries, reset and print clarity

Implemented using existing patient and consultation records only:
1. Added a count of visits with a recorded diagnosis to the history summary.
2. Added a count of visits with recorded follow-up instructions (separate from the existing follow-up-date count).
3. Reset-all-filters now also collapses expanded timeline entries and returns the current visit to its default open state.
4. The no-results state now provides a one-click action to clear the search and all filters.
5. Added a print-only patient/case identification header with preparation timestamp; it remains hidden during normal on-screen use.

**Files changed:** `src/components/Portals/DoctorPortal.jsx`, `src/styles/layout.css`, `IMPLEMENTATION_PROGRESS.md`, and new `VERIFICATION_BATCH_08.md`.

**Preservation:** No changes to demo credentials, seeded patient records, DemoContext, case status transitions, consultation save/finalize logic, or integration adapters. All new counts and print metadata use existing patient/visit data.

**Verification:** See `VERIFICATION_BATCH_08.md`.

**Batch 8 verification detail:** All 48 JS/JSX files passed the TypeScript parser check with zero syntax errors; 12 static checks covering Batch 1–8 passed. The Vite build remains blocked by `vite: not found`; browser and full end-to-end runtime tests remain pending. See `VERIFICATION_BATCH_08.md`.

## Batch 9 — Patient History data consistency and navigation
1. Normalized document names: trims empty values and deduplicates case-insensitively while preserving the first display spelling (`src/components/Portals/DoctorPortal.jsx`).
2. Centralized recorded-allergy normalization: ignores blank and `Not discussed` placeholders consistently in counts, filters, timeline tags, detail view, and CSV export.
3. Added safe visit timestamp parsing and stable handling of visits with missing/invalid dates in sorting and date display.
4. Expanded history search to include patient mobile/ABHA identifiers, patient name, visit status, and clinical assessment text.
5. Added the visit Case ID to each timeline heading for easier record identification.

Preservation: no changes to DemoContext, demo credentials, seed patient records, consultation save/finalize behavior, or integration adapters.

## Batch 10 — Patient history clarity, export identity and accessible timeline

Implemented using existing patient and visit data only:
1. Added a dedicated date formatter for timeline entries so the heading and expanded details use the same safe date fallback (`Date not recorded`).
2. Added the visit date directly to each collapsed timeline heading so clinicians can scan dates without expanding every visit.
3. Improved the no-results state: patients with no visit records now see a distinct empty-history message, while filtered-out results still offer the clear-all action.
4. Improved timeline accordion accessibility with descriptive accessible names, `aria-controls`, stable per-visit panel IDs, and persistent hidden panels so the control target exists when collapsed.
5. Added Patient Name, Patient ID, and ABHA ID columns to the existing filtered-history CSV export for clearer record identification.

**Files changed:** `src/components/Portals/DoctorPortal.jsx`, `IMPLEMENTATION_PROGRESS.md`, and new `VERIFICATION_BATCH_10.md`.

**Preservation:** No changes to DemoContext, demo credentials, seeded patient/case data, case status transitions, consultation save/finalize logic, or integration adapters. New labels and export columns use existing patient/visit fields only.

## Batch 12 — Patient history consistency and export resilience
1. Deduplicated recorded allergy names case-insensitively while preserving the first recorded display spelling; blank and `Not discussed` entries remain excluded.
2. Centralized meaningful prescription detection and reused it for history summary counts, prescription filtering, and timeline indicators so placeholder-only medication rows are not treated as prescriptions.
3. Unified follow-up detection across follow-up dates and recorded instructions; the summary, follow-up-only filter, and timeline indicator now recognize either recorded field.
4. Centralized local visit-date keys for date-range filtering and made both initial and filtered timeline sorting deterministic for equal/missing dates using Case ID as a tie-breaker.
5. Hardened CSV export feedback: export errors are caught and announced accessibly, successful initiation reports the exported visit count, and the temporary object URL is revoked after the browser has had time to start the download.

**Files changed:** `src/components/Portals/DoctorPortal.jsx`, `src/styles/layout.css`, `IMPLEMENTATION_PROGRESS.md`, and new `VERIFICATION_BATCH_12.md`.

**Preservation:** No changes to DemoContext, demo credentials, seeded patient/case data, case status transitions, consultation save/finalize logic, or integration adapters. All changes normalize and present existing records only.

## Batch 13 — Patient history filtering and date navigation
1. Added a department filter populated dynamically from the patient's existing visit records.
2. Added a doctor filter populated dynamically from existing assigned/recorded doctor names.
3. Added an In progress status tab while retaining All, Completed, and Current case.
4. Added a Missing diagnosis filter to find visits without a recorded diagnosis.
5. Added quick date ranges for the last 30 days, last 90 days, and any date.

**Files changed:** `src/components/Portals/DoctorPortal.jsx`, `src/styles/layout.css`, `IMPLEMENTATION_PROGRESS.md`, and new `VERIFICATION_BATCH_13.md`.

**Preservation:** New filters use existing visit metadata only. No changes to DemoContext, demo credentials, seeded patient/case data, case status transitions, consultation save/finalize logic, or integration adapters. Reset-all-filters and active-filter counts include all new controls.

**Verification:** 48 JS/JSX/TS files passed TypeScript parser checks with zero syntax errors; Batch 13 static assertions passed 8/8. `npm run build` remains blocked by `vite: not found`; browser and full end-to-end runtime tests remain unverified. See `VERIFICATION_BATCH_13.md`.


## Batch 14 — Patient history follow-up precision and sharing
1. Added a Follow-up date recorded filter, separate from the broader follow-up filter, using the existing consultation follow-up date field.
2. Added a Follow-up instructions recorded filter using the existing follow-up instruction field.
3. Added a This year quick date range from January 1 through the current local date (not future dates).
4. Added an Export all visits (CSV) action that deliberately exports the full deduplicated patient history regardless of active filters, while retaining Export shown visits.
5. Added a Copy shown summary action that copies the currently filtered visit overview to the clipboard only after an explicit user click; clipboard permission/API failures are announced.

**Files changed:** `src/components/Portals/DoctorPortal.jsx`, `src/styles/layout.css`, `IMPLEMENTATION_PROGRESS.md`, and new `VERIFICATION_BATCH_14.md`.

**Preservation:** No changes to DemoContext, demo credentials, seeded patient/case data, patient identifiers, case status transitions, consultation save/finalize logic, or integration adapters. The new controls read and present existing records only. Reset-all-filters and active-filter counts include both new follow-up filters.

**Verification:** Batch 13 ZIP archive integrity passed before editing. Batch 14 parser and static checks are recorded in `VERIFICATION_BATCH_14.md`. Full Vite build and browser/E2E runtime checks are not claimed unless they actually pass.

## Batch 15 — Patient history plan and medication-instruction visibility
1. Added a Management plan recorded filter using only the existing consultation description/plan fields.
2. Added a Medication instructions recorded filter using non-empty recorded medication instruction text; placeholder `DOCTOR` values are excluded.
3. Added a summary count for visits with a recorded management plan.
4. Added a summary count for visits with recorded medication instructions.
5. Added timeline indicators for management plans and medication instructions, so clinicians can identify these details before expanding a visit.

**Files changed:** `src/components/Portals/DoctorPortal.jsx`, `src/styles/layout.css`, `IMPLEMENTATION_PROGRESS.md`, and new `VERIFICATION_BATCH_15.md`.

**Preservation:** These features read existing consultation fields only. No changes to DemoContext, demo credentials, seeded patient/case data, case status transitions, consultation save/finalize logic, or integration adapters. Both new filters are included in Reset all filters and the active-filter count.


## Batch 16 — Patient history clinical-record completeness filters

Implemented five additional filters using only existing visit fields:
1. **Clinical assessment recorded** — includes visits with non-empty `consultation.assessment`.
2. **Complaint recorded** — includes visits with non-empty complaint text.
3. **No documents recorded** — identifies visits with no normalized document names; it does not imply documents are clinically unnecessary.
4. **No allergy record** — identifies visits without a recorded allergy entry; it does not label the patient as allergy-free.
5. **Diagnosis and plan recorded** — includes visits with both a non-empty diagnosis and a recorded management plan.

**Files changed:** `src/components/Portals/DoctorPortal.jsx`, `IMPLEMENTATION_PROGRESS.md`, and new `VERIFICATION_BATCH_16.md`.

**Wiring:** All five filters are included in the combined visit predicate, Reset all filters, and the accessible active-filter count. No patient data is created or altered.

**Preservation:** Demo credentials, seed data, DemoContext, status transitions, consultation save/finalize logic, and integration adapters were not changed.

## Batch 17 — AYUSH, follow-up timing and prescription completeness filters
1. Added an AYUSH visits only filter using the existing care-category/department/mode classification.
2. Added a Non-AYUSH visits only filter using the inverse of the existing classification.
3. Added an Upcoming follow-ups filter for valid follow-up dates today or later.
4. Added an Overdue follow-ups filter for valid follow-up dates earlier than the local current date.
5. Added a Prescription missing instructions filter to identify visits with a recorded prescription but no meaningful medication instructions.

**Files changed:** `src/components/Portals/DoctorPortal.jsx`, `IMPLEMENTATION_PROGRESS.md`, and new `VERIFICATION_BATCH_17.md`.

**Wiring:** All five filters are included in the combined history predicate, active-filter count, and Reset all filters. Missing/invalid follow-up dates are not classified as upcoming or overdue.

**Preservation:** No changes to DemoContext, demo credentials, seed data, status transitions, consultation save/finalize behavior, or integration adapters.

**Verification:** Batch 16 ZIP integrity passed before editing. 48 JS/JSX/TS files passed TypeScript parser checks with zero syntax errors. Batch 17 static assertions passed 12/12, including checks that the five Batch 16 filters and existing history/export controls remain wired. `npm run build` is blocked because `vite` is not installed (`vite: not found`). Browser interactions and full end-to-end workflow remain unverified. See `VERIFICATION_BATCH_17.md`.

## Batch 18 — Patient history review and print-scope improvements

Implemented using the existing filtered visit list and existing patient/case fields only:

1. **Filtered-result summary cards** — shows the number of currently visible visits, completed visits, visits with prescriptions, and visits with follow-ups; all four counts recalculate from the active filters.
2. **Clear date range action** — appears only when a From/To date is set and clears both dates without disturbing other filters.
3. **Clear department action** — appears only when a department is selected and resets only that selection.
4. **Clear doctor action** — appears only when a doctor is selected and resets only that selection.
5. **Print scope metadata** — the printable patient-history header now records the included/total visit count and the selected status, date range, department, doctor, and search scope.

**Files changed:** `src/components/Portals/DoctorPortal.jsx`, `src/styles/layout.css`, `IMPLEMENTATION_PROGRESS.md`, and new `VERIFICATION_BATCH_18.md`.

**Preservation:** No patient records, demo credentials, backend services, consultation state transitions, medication data, or existing filter predicates were changed. New counts derive from `filteredVisits`.

**Verification:** The Batch 17 ZIP integrity was checked before editing. The 48-file source syntax check and targeted static assertions were run after editing. A production build and browser end-to-end test are reported separately in `VERIFICATION_BATCH_18.md`; no unrun test is claimed as passed.

## Batch 19 — Missing clinical-record completeness filters

Added five opt-in filters to the Doctor Portal patient-history view using existing visit fields only:
1. **No prescription recorded** — includes visits without a meaningful recorded medication entry.
2. **No follow-up recorded** — includes visits without either a follow-up date or follow-up instruction.
3. **Missing clinical assessment** — includes visits without recorded assessment text.
4. **Missing complaint** — includes visits without complaint text.
5. **Incomplete diagnosis or plan** — includes visits missing either a diagnosis or a management plan.

**Files changed:** `src/components/Portals/DoctorPortal.jsx`, `IMPLEMENTATION_PROGRESS.md`, and new `VERIFICATION_BATCH_19.md`.

**Wiring:** All five filters are included in the combined visit predicate, active-filter count, and Reset all filters. They do not modify clinical records; they only identify missing documentation. In particular, absence of a prescription or follow-up is not treated as a clinical recommendation.

**Preservation:** Existing Batch 1–18 features, demo credentials, seed data, DemoContext, status transitions, consultation save/finalize logic, and integration adapters were not intentionally changed.

## Batch 20 — Patient history export and scope clarity
1. Expanded print-scope metadata to list every active history flag filter, not only status/date/department/doctor/search.
2. Added a visible active-filter summary in the history controls for quick review of the current filter combination.
3. Added a focused Reset sort action when oldest-first sorting is active; other filters remain untouched.
4. Expanded CSV exports with care system (AYUSH/Non-AYUSH), clinical assessment, and diagnosis/plan completeness columns.
5. Expanded copied visit summaries with clinical assessment, management plan, medications, allergies, and documents; timestamped CSV filenames to avoid same-patient export name collisions.

**Files changed:** `src/components/Portals/DoctorPortal.jsx`, `IMPLEMENTATION_PROGRESS.md`, and new `VERIFICATION_BATCH_20.md`.

**Preservation:** No changes to demo credentials, patient seed data, DemoContext, case status transitions, consultation draft/finalize logic, or integration adapters. The new features read existing visit data only.

**Verification:** Batch 19 ZIP integrity passed before editing. After editing, 48 JS/JSX/TS files passed parser checks with zero syntax errors, and targeted static assertions passed 8/8. `npm run build` remains blocked because Vite is not installed (`vite: not found`). Browser interactions and complete runtime E2E were not run. See `VERIFICATION_BATCH_20.md`.

## Batch 21 — Mutually exclusive history filter pairs

Improved five opposing filter pairs in Doctor Portal Patient History so selecting one automatically turns off its direct opposite, avoiding impossible filter combinations:
1. **Prescription presence** — selecting `Prescriptions only` clears `No prescription recorded`, and vice versa.
2. **Follow-up presence** — selecting `Follow-ups only` clears `No follow-up recorded`, and vice versa.
3. **Clinical assessment presence** — selecting `Clinical assessment recorded` clears `Missing clinical assessment`, and vice versa.
4. **Complaint presence** — selecting `Complaint recorded` clears `Missing complaint`, and vice versa.
5. **Care system** — selecting `AYUSH visits only` clears `Non-AYUSH visits only`, and vice versa.

**Files changed:** `src/components/Portals/DoctorPortal.jsx`, `IMPLEMENTATION_PROGRESS.md`, and new `VERIFICATION_BATCH_21.md`.

**Preservation:** This changes only the click handlers for the ten paired filter buttons. Existing predicates, filter labels/counts, Reset all filters, exports, print/copy actions, patient records, demo credentials, DemoContext, status transitions, consultation save/finalize logic, and integration adapters remain unchanged.

## Final release — consolidated Batch 1–21 + visual refresh

This release is based on `MediKiosk_Batch_21_Updated.zip`, which already contains the cumulative implementation from Batches 1–21. All prior feature code, verification reports, demo assets, and existing application flows are retained.

### Final visual refresh
- Updated the global design tokens in `src/index.css` from the earlier dark green/terracotta palette to a calm clinical navy/blue, white, and cool-grey palette.
- Refined card shadows, corner radii, focus-visible outlines, and small-screen content spacing.
- Kept component structure, route handling, translations, patient records, demo credentials, and workflow logic unchanged during the visual refresh.

### Final verification summary
- Base Batch 21 ZIP archive integrity: passed before editing.
- JS/JSX/TS syntax parser: 48 files, 0 syntax errors.
- Final targeted static assertions: 14/14 passed (five opposing filter pairs in both directions, reset/export/copy presence, theme tokens, responsive/focus styles).
- `npm run build`: not completed; `vite: not found`. An attempt to install dependencies with `npm ci` timed out in this environment.
- Browser visual review, real interaction tests, and full patient-to-doctor end-to-end runtime flow: not run. Do not treat static checks as runtime verification.

### Preservation
- Existing Batches 1–21 changes and their verification reports are included in this final archive.
- No intended changes to demo credentials, seeded patient data, DemoContext, backend/API integration adapters, case status transitions, consultation save/finalize behavior, or patient journey logic.

## X-Ray & Reports (location choice, body map, report card)

- New `src/components/Kiosk/XrayCenter.jsx` and `src/services/xrayService.js`.
- Shown on the same page after case confirmation: kiosk ("I am in the hospital" default) and mobile pre-registration ("I am at home" default); the patient can switch.
- Hospital: **Do X-ray** gives a radiology room and queue token. Home: **Book X-ray** gives a date/time slot. Patient can also upload an existing X-ray (PDF/image, ~900 KB limit).
- Status line: Requested → X-ray done → Report ready. Report card: View, Download PDF, Send to doctor.
- **Send to doctor** attaches the report to the case (`documents` + `xrayReports`); the Doctor Portal shows an "X-Ray Reports" box with a View button.
- Prototype limits: no radiology backend. The "Radiology desk (demo)" button stands in for the radiology department, and the released PDF is a labelled DEMO SAMPLE, not a real report. Data is in localStorage only.
- Verification: `npm install && vite build` succeeded; generated PDF validated with pdfinfo/pdftotext. Not browser-tested end to end.
