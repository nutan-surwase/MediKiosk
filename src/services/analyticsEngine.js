// Step 13 — Hospital Operations Analytics
//
// Pure, read-only functions that derive every metric from the case data
// already held in DemoContext (`cases`, `archivedCases`). Nothing here
// invents a number, an accuracy figure, or a percentage improvement —
// each function simply counts or groups records that already exist.
// No AI calls, no network calls, no mutation of any case.

import { DEPARTMENTS } from "../data/specialists.js";

function isAyush(row) {
  return (
    row.department === "Ayurveda / Kayachikitsa" ||
    (row.mode || "").toLowerCase().includes("ayurveda") ||
    (row.mode || "").toLowerCase().includes("ayush")
  );
}

// Classify a single document entry into one of the demo's known types.
// Prefers an explicit `documentType` (set by the kiosk upload step);
// falls back to keyword-matching the filename; never fabricates a type
// for a document that doesn't indicate one.
function classifyDocument(doc) {
  const explicit = typeof doc === "object" && doc.documentType;
  if (explicit) return explicit;
  const name = (typeof doc === "string" ? doc : doc?.name || doc?.fileName || "").toLowerCase();
  if (!name) return "Other";
  if (name.includes("prescription")) return "Prescription";
  if (name.includes("lab") || name.includes("report")) return "Lab Report";
  if (name.includes("discharge")) return "Discharge Summary";
  return "Other";
}

function documentsOf(row) {
  // Cases store documents either as `documents` (array of names/strings)
  // or `docs` (array of {name/fileName, documentType, ...} objects) —
  // both shapes appear across the existing Steps 1–10 flows.
  if (Array.isArray(row.docs) && row.docs.length) return row.docs;
  if (Array.isArray(row.documents) && row.documents.length) return row.documents;
  return [];
}

// Case pipeline stage counts — Received → Reviewed → Approved → Assigned
// → Consultation → Completed. A case "received" is any non-archived
// record ever created; the later stages are true subsets based on the
// same status field HospitalDashboard already reads.
export function computePipeline(cases) {
  const received = cases.length;
  const reviewed = cases.filter((c) =>
    ["PENDING_ADMIN_REVIEW", "REVIEW", "PENDING_ADMIN_APPROVAL", "NEEDS_CORRECTION", "ASSIGNMENT_PENDING", "APPROVED", "ASSIGNED", "CONSULTATION_COMPLETED"].includes(c.status)
  ).length;
  const approved = cases.filter((c) =>
    ["ASSIGNMENT_PENDING", "APPROVED", "ASSIGNED", "CONSULTATION_COMPLETED"].includes(c.status)
  ).length;
  const assigned = cases.filter((c) => c.status === "ASSIGNED" || c.status === "CONSULTATION_COMPLETED").length;
  const consultation = cases.filter((c) => ["IN_CONSULTATION", "CONSULTATION_COMPLETED"].includes(c.status)).length;
  const completed = cases.filter((c) => c.status === "CONSULTATION_COMPLETED").length;
  return { received, reviewed, approved, assigned, consultation, completed };
}

// Top-level metric tile counts.
export function computeCoreMetrics(cases) {
  const totalCases = cases.length;
  const pendingTriage = cases.filter((c) => ["PENDING_ADMIN_REVIEW", "REVIEW", "PENDING_ADMIN_APPROVAL", "NEEDS_CORRECTION"].includes(c.status)).length;
  const pendingApproval = cases.filter((c) => ["PENDING_ADMIN_REVIEW", "REVIEW", "PENDING_ADMIN_APPROVAL"].includes(c.status)).length;
  const approved = cases.filter((c) => ["ASSIGNMENT_PENDING", "APPROVED", "ASSIGNED", "CONSULTATION_COMPLETED"].includes(c.status)).length;
  const assignmentPending = cases.filter((c) => c.status === "ASSIGNMENT_PENDING" || c.status === "APPROVED").length;
  const assigned = cases.filter((c) => c.status === "ASSIGNED").length;
  const inConsultation = cases.filter((c) => c.status === "IN_CONSULTATION").length;
  const completed = cases.filter((c) => c.status === "CONSULTATION_COMPLETED").length;
  const highPriority = cases.filter((c) => c.priority === "HIGH").length;
  const normalMedium = cases.filter((c) => c.priority === "MEDIUM" || c.priority === "NORMAL").length;
  const ayurvedaCases = cases.filter(isAyush).length;
  const generalOPDCases = totalCases - ayurvedaCases;
  const casesWithDocuments = cases.filter((c) => documentsOf(c).length > 0).length;
  return {
    totalCases, pendingTriage, pendingApproval, approved, assignmentPending,
    assigned, inConsultation, completed, highPriority, normalMedium,
    ayurvedaCases, generalOPDCases, casesWithDocuments,
  };
}

export function computePriorityDistribution(cases) {
  return {
    high: cases.filter((c) => c.priority === "HIGH").length,
    medium: cases.filter((c) => c.priority === "MEDIUM").length,
    normal: cases.filter((c) => c.priority === "NORMAL").length,
  };
}

// Only departments that actually appear on at least one case, or that are
// part of the configured department list, are shown — nothing invented.
export function computeDepartmentLoad(cases) {
  const counts = {};
  for (const dept of DEPARTMENTS) counts[dept] = 0;
  for (const row of cases) {
    const dept = row.department || "General Medicine";
    counts[dept] = (counts[dept] || 0) + 1;
  }
  return Object.entries(counts)
    .filter(([, count]) => count > 0)
    .sort((a, b) => b[1] - a[1]);
}

// Doctor workload = count of cases currently ASSIGNED to that doctor,
// grouped by whichever name field the case actually carries.
export function computeAdminWorkload(cases) {
  const counts = {};
  for (const row of cases) {
    const id = row.assignedAdminNumber || row.assignedAdminId;
    if (!id) continue;
    counts[id] = (counts[id] || 0) + 1;
  }
  return Object.entries(counts).sort((a, b) => b[1] - a[1]);
}

export function computeDoctorWorkload(cases) {
  const counts = {};
  for (const row of cases) {
    if (row.status !== "ASSIGNED" && row.status !== "CONSULTATION_COMPLETED") continue;
    const name = row.assignedDoctor || row.doctor;
    if (!name) continue;
    counts[name] = (counts[name] || 0) + 1;
  }
  return Object.entries(counts).sort((a, b) => b[1] - a[1]);
}

export function computeCareType(cases) {
  const ayurveda = cases.filter(isAyush).length;
  return { generalOPD: cases.length - ayurveda, ayurvedaOPD: ayurveda };
}

export function computeDocumentAnalytics(cases) {
  const all = cases.flatMap(documentsOf);
  const counts = { Prescription: 0, "Lab Report": 0, "Discharge Summary": 0, Other: 0 };
  for (const doc of all) counts[classifyDocument(doc)] = (counts[classifyDocument(doc)] || 0) + 1;
  return { total: all.length, ...counts };
}

// Continuity-of-care metrics rely on matching patients by name across
// multiple case records, the same approach DoctorPortal's history view
// already uses. If the demo dataset doesn't support a metric (e.g. no
// repeat patients at all), the caller should show "Not enough demo data"
// rather than a fabricated number — this function returns null in that case.
export function computeContinuityOfCare(cases, archivedCases = []) {
  const all = [...cases, ...archivedCases];
  const completedVisits = all.filter((c) => c.status === "CONSULTATION_COMPLETED").length;

  const byPatient = {};
  for (const row of all) {
    const id = row.patientId || row.mobile || row.abhaId || row.id;
    if (!id) continue;
    byPatient[id] = (byPatient[id] || 0) + 1;
  }
  const patientsWithPreviousVisits = Object.values(byPatient).filter((count) => count > 1).length;
  const followUpCases = all.filter((c) => Boolean(c.consultation?.followUpDate)).length;

  const hasAnyHistory = all.length > 0;
  return {
    completedVisits: hasAnyHistory ? completedVisits : null,
    patientsWithPreviousVisits: patientsWithPreviousVisits > 0 ? patientsWithPreviousVisits : null,
    followUpCases: followUpCases > 0 ? followUpCases : null,
  };
}

// Simple date-bucket filter. Missing timestamps are excluded from date-scoped
// analytics and can be surfaced separately as date unavailable; they are never
// treated as "today".
export function filterByDate(cases, range) {
  if (range === "all") return cases;
  const now = Date.now();
  const cutoff = range === "today" ? 24 * 60 * 60 * 1000 : 7 * 24 * 60 * 60 * 1000;
  return cases.filter((row) => {
    const ts = row.consultation?.completedAt || row.archivedAt || row.timestamp;
    if (!ts) return false;
    const parsed = new Date(ts).getTime();
    if (Number.isNaN(parsed)) return false;
    return now - parsed <= cutoff;
  });
}
