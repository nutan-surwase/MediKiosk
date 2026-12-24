import { createContext, useContext, useState, useCallback, useRef, useEffect } from "react";
import { t, patientT } from "../i18n/dict.js";
import { SCENARIOS, makeCase } from "../services/demoEngine.js";
import { toActiveCase } from "../data/cases.js";
import { smartRestoreQueueItem } from "../services/queueOperations.js";
import { DEMO_PATIENTS, DEMO_CASES, DEMO_ARCHIVED_CASES, DEMO_SEED_VERSION } from "../data/demoSeed.js";

const DemoCtx = createContext(null);

// Step 1 — Unified identity architecture. Hospital is an organization
// (hospitalId), not a role. Admins and Doctors are staff who belong to a
// hospital; Patients remain identity-light (existing kiosk/mobile
// login/register flows are untouched). Everything below is local/demo
// only — localStorage-backed, no backend/Firebase/Redux.
const DEMO_HOSPITAL = { hospitalId: "H001", hospitalName: "MediKiosk Demo Hospital", status: "ACTIVE" };

function loadJSON(key, fallback) {
  try { const saved = localStorage.getItem(key); return saved ? JSON.parse(saved) : fallback; } catch { return fallback; }
}
function saveJSON(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
}

// ---------------------------------------------------------------------------
// STEP 2 — Shared Patient Engine.
//
// HospitalDashboard, DoctorPortal, HospitalAnalytics and fhirExport all read
// FLAT fields off a case (case.name, case.age, case.complaint, case.docs,
// case.sourceChannel, ...) — that is the real, existing case model and it
// must keep working untouched (see Step 8 of the brief: do not break
// dispatchKioskCase/dispatchMobileCase/updateCase/savePatientDetails/
// saveSymptoms or any existing portal).
//
// So rather than inventing a second, competing nested shape, buildPatientCase
// below produces ONE case object that is simultaneously:
//   - flat-field compatible (name, age, gender, complaint, docs, ...)  so
//     every existing consumer keeps working with zero changes, and
//   - carries a normalized `patient{}` / `intake{}` view (mirroring the
//     flat fields, not duplicating separately-maintained data) so both
//     Kiosk and Online are demonstrably building the SAME structure.
// Both views are derived from the same inputs in the same function — there
// is exactly one case object, not two competing models.
function buildPatientCase({
  id,
  hospitalId = "H001",
  sourceChannel,        // "KIOSK" | "ONLINE"
  consultationType = "GENERAL", // "GENERAL" | "AYURVEDA"
  patient,               // { name, age, gender, mobile, abhaId }
  intake,                 // { complaint, duration, severity, symptoms, history, allergies, medicines }
  documents = [],
  priority = "NORMAL",
  redFlags = [],
  suggestedDepartment,
  token,
  assignedAdminId = null,
  assignedDoctorId = null,
  status,
  extra = {},
}) {
  const normalizedDocuments = (documents || []).map((doc) => (
    typeof doc === "string"
      ? { id: `doc-${Math.random().toString(36).slice(2)}`, fileName: doc, documentType: "Other", fileSize: null, status: "Ready", sourceChannel }
      : { id: doc.id || `doc-${Math.random().toString(36).slice(2)}`, fileName: doc.fileName || doc.name, documentType: doc.documentType || "Other", fileSize: doc.fileSize || null, status: doc.status || "Ready", sourceChannel: doc.sourceChannel || sourceChannel }
  ));

  return {
    // --- normalized identity/meta ---
    id,
    patientId: patient?.patientId || patient?.mobile || patient?.abhaId || id,
    hospitalId,
    sourceChannel,
    consultationType,
    token,
    assignedAdminId,
    assignedDoctorId,
    priority,
    redFlags,
    suggestedDepartment,
    status,

    // --- normalized nested view (mirrors the flat fields below) ---
    patient,
    intake,
    documents: normalizedDocuments,

    // --- flat fields kept for HospitalDashboard / DoctorPortal / Analytics
    //     / fhirExport, which all read these directly. Mirrors `patient`
    //     and `intake` above — same data, not a second source of truth. ---
    name: patient?.name,
    age: patient?.age,
    gender: patient?.gender,
    mobile: patient?.mobile,
    abhaId: patient?.abhaId,
    complaint: intake?.complaint,
    duration: intake?.duration,
    severity: intake?.severity,
    history: intake?.history || [],
    allergies: intake?.allergies || [],
    medications: intake?.medicines || [],
    department: suggestedDepartment,
    mode: extra.mode,
    docs: normalizedDocuments,
    doctor: extra.doctor,
    assignedDoctor: extra.assignedDoctor,
    verificationToken: extra.verificationToken,
    summary: extra.summary,
    medicationProvenance: extra.medicationProvenance || intake?.medicationProvenance || [],
    ayushData: extra.ayushData || intake?.ayushData,
    timestamp: extra.timestamp || null,
    ...extra,
  };
}

export function DemoProvider({ children }) {
  // One language preference is shared by all portals and retained across reloads.
  const [lang, setLang] = useState(() => {
    try { return localStorage.getItem("medikiosk-global-language") || "en"; } catch { return "en"; }
  });
  const [patientLang, setPatientLangState] = useState(() => {
    try { return localStorage.getItem("medikiosk-global-language") || "en"; } catch { return "en"; }
  });
  const setPatientLang = useCallback((next) => {
    setPatientLangState(next); setLang(next);
    try { localStorage.setItem("medikiosk-global-language", next); } catch {}
  }, []);
  const setGlobalLanguage = setPatientLang;
  const [activePortal, setActivePortalState] = useState(() => {
    try { return sessionStorage.getItem("medikiosk-active-portal-route") || null; } catch { return null; }
  });
  const setActivePortal = useCallback((next) => {
    setActivePortalState(next);
    try { if (next) sessionStorage.setItem("medikiosk-active-portal-route", next); else sessionStorage.removeItem("medikiosk-active-portal-route"); } catch {}
  }, []);
  useEffect(() => { try { localStorage.setItem("medikiosk-global-language", lang); } catch {} }, [lang]);

  // ---- Step 1: Hospital / Admin / Doctor identity -------------------------
  const [hospitals, setHospitals] = useState(() => loadJSON("medikiosk-hospitals", [DEMO_HOSPITAL]));
  // Demo staff — five active admins and five distinct specialist doctors.
  // A separate seed version migrates older demo data already stored in localStorage.
  const DEMO_STAFF_SEED_VERSION = "2026-09-12-staff-v3-queue-data";
  const DEMO_STAFF = [
    { id: "admin-demo", adminNumber: "ADM-001", name: "Demo Admin", role: "ADMIN", hospitalId: "H001", status: "ACTIVE", email: "admin@demo.medikiosk", password: "demo1234" },
    { id: "admin-2", adminNumber: "ADM-002", name: "Admin Two", role: "ADMIN", hospitalId: "H001", status: "ACTIVE", email: "admin2@demo.medikiosk", password: "demo1234" },
    { id: "admin-3", adminNumber: "ADM-003", name: "Admin Three", role: "ADMIN", hospitalId: "H001", status: "ACTIVE", email: "admin3@demo.medikiosk", password: "demo1234" },
    { id: "admin-4", adminNumber: "ADM-004", name: "Admin Four", role: "ADMIN", hospitalId: "H001", status: "ACTIVE", email: "admin4@demo.medikiosk", password: "demo1234" },
    { id: "admin-5", adminNumber: "ADM-005", name: "Admin Five", role: "ADMIN", hospitalId: "H001", status: "ACTIVE", email: "admin5@demo.medikiosk", password: "demo1234" },
    { id: "sp-1", name: "Dr. Anjali Sharma", role: "DOCTOR", hospitalId: "H001", status: "ACTIVE", specialization: "Cardiology", email: "doctor@demo.medikiosk", password: "demo1234" },
    { id: "sp-3", name: "Dr. Priya Shah", role: "DOCTOR", hospitalId: "H001", status: "ACTIVE", specialization: "General Medicine", email: "priya@demo.medikiosk", password: "demo1234" },
    { id: "sp-5", name: "Dr. Neha Rao", role: "DOCTOR", hospitalId: "H001", status: "ACTIVE", specialization: "Neurology", email: "neha@demo.medikiosk", password: "demo1234" },
    { id: "sp-6", name: "Dr. Arjun Joshi", role: "DOCTOR", hospitalId: "H001", status: "ACTIVE", specialization: "Dermatology", email: "arjun@demo.medikiosk", password: "demo1234" },
    { id: "sp-8", name: "Vd. S. Kulkarni", role: "DOCTOR", hospitalId: "H001", status: "ACTIVE", specialization: "Ayurveda / Kayachikitsa", email: "kulkarni@demo.medikiosk", password: "demo1234" },
    { id: "pending-doc-01", name: "Dr. Kavita Menon", role: "DOCTOR", hospitalId: "H001", status: "PENDING_APPROVAL", specialization: "Pulmonology", email: "kavita.pending@demo.medikiosk", password: "demo1234" },
    { id: "pending-doc-02", name: "Dr. Sandeep Rao", role: "DOCTOR", hospitalId: "H001", status: "PENDING_APPROVAL", specialization: "Orthopedics", email: "sandeep.pending@demo.medikiosk", password: "demo1234" },
    { id: "pending-doc-03", name: "Dr. Meera Nair", role: "DOCTOR", hospitalId: "H001", status: "PENDING_APPROVAL", specialization: "Pediatrics", email: "meera.pending@demo.medikiosk", password: "demo1234" },
    { id: "pending-doc-04", name: "Dr. Ritesh Verma", role: "DOCTOR", hospitalId: "H001", status: "PENDING_APPROVAL", specialization: "ENT", email: "ritesh.pending@demo.medikiosk", password: "demo1234" },
    { id: "pending-doc-05", name: "Dr. Nisha Kapoor", role: "DOCTOR", hospitalId: "H001", status: "PENDING_APPROVAL", specialization: "Psychiatry", email: "nisha.pending@demo.medikiosk", password: "demo1234" },
    { id: "pending-doc-06", name: "Dr. Mohit Bansal", role: "DOCTOR", hospitalId: "H001", status: "PENDING_APPROVAL", specialization: "Oncology", email: "mohit.pending@demo.medikiosk", password: "demo1234" },
    { id: "pending-doc-07", name: "Dr. Radhika Iyer", role: "DOCTOR", hospitalId: "H001", status: "PENDING_APPROVAL", specialization: "Ophthalmology", email: "radhika.pending@demo.medikiosk", password: "demo1234" },
    { id: "pending-doc-08", name: "Dr. Sameer Kulkarni", role: "DOCTOR", hospitalId: "H001", status: "PENDING_APPROVAL", specialization: "Emergency Medicine", email: "sameer.pending@demo.medikiosk", password: "demo1234" },
    { id: "pending-doc-09", name: "Dr. Poonam Desai", role: "DOCTOR", hospitalId: "H001", status: "PENDING_APPROVAL", specialization: "General Medicine", email: "poonam.pending@demo.medikiosk", password: "demo1234" },
    { id: "pending-doc-10", name: "Dr. Akash Shah", role: "DOCTOR", hospitalId: "H001", status: "PENDING_APPROVAL", specialization: "Neurology", email: "akash.pending@demo.medikiosk", password: "demo1234" },
    { id: "pending-doc-11", name: "Dr. Tanvi Joshi", role: "DOCTOR", hospitalId: "H001", status: "PENDING_APPROVAL", specialization: "Dermatology", email: "tanvi.pending@demo.medikiosk", password: "demo1234" },
    { id: "pending-doc-12", name: "Dr. Harish Patel", role: "DOCTOR", hospitalId: "H001", status: "PENDING_APPROVAL", specialization: "Cardiology", email: "harish.pending@demo.medikiosk", password: "demo1234" },
  ];
  const [staff, setStaff] = useState(() => {
    const existing = loadJSON("medikiosk-staff", []);
    let next = Array.isArray(existing) ? existing : [];
    try {
      const seeded = localStorage.getItem("medikiosk-demo-staff-seed-version");
      const byId = new Map(next.map((item) => [item.id, item]));
      DEMO_STAFF.forEach((item) => {
        const existingItem = byId.get(item.id);
        // Preserve user-created credentials/status, but ensure every demo account exists.
        byId.set(item.id, existingItem ? { ...item, ...existingItem, role: item.role, hospitalId: item.hospitalId, status: existingItem.status || item.status } : item);
      });
      next = [...byId.values()];
      if (seeded !== DEMO_STAFF_SEED_VERSION) localStorage.setItem("medikiosk-demo-staff-seed-version", DEMO_STAFF_SEED_VERSION);
      if (next.length !== existing.length || seeded !== DEMO_STAFF_SEED_VERSION) localStorage.setItem("medikiosk-staff", JSON.stringify(next));
    } catch {}
    return next;
  });
  const [currentUser, setCurrentUser] = useState(() => loadJSON("medikiosk-current-user", null)); // { userId, role, name, hospitalId, status }

  const [caseData, setCaseData] = useState(() => { try { const saved = sessionStorage.getItem("medikiosk-active-case-KIOSK") || sessionStorage.getItem("medikiosk-active-case-ONLINE") || sessionStorage.getItem("medikiosk-active-case"); return saved ? JSON.parse(saved) : null; } catch { return null; } });
  const [cases, setCases] = useState(() => {
    const existing = loadJSON("medikiosk-cases", []);
    let next = Array.isArray(existing) ? existing : [];
    try {
      const seeded = localStorage.getItem("medikiosk-demo-seed-version");
      if (seeded !== DEMO_SEED_VERSION) {
        const byId = new Map(next.map((item) => [item.id, item]));
        DEMO_CASES.forEach((item) => { if (!byId.has(item.id)) byId.set(item.id, item); });
        next = [...byId.values()];
        localStorage.setItem("medikiosk-cases", JSON.stringify(next));
        localStorage.setItem("medikiosk-demo-seed-version", DEMO_SEED_VERSION);
      }
    } catch {}
    return next;
  });
  const [archivedCases, setArchivedCases] = useState(() => {
    const existing = loadJSON("medikiosk-archived-cases", []);
    let next = Array.isArray(existing) ? existing : [];
    try {
      const seeded = localStorage.getItem("medikiosk-demo-archive-seed-version");
      if (seeded !== DEMO_SEED_VERSION) {
        const byId = new Map(next.map((item) => [item.id, item]));
        DEMO_ARCHIVED_CASES.forEach((item) => { if (!byId.has(item.id)) byId.set(item.id, item); });
        next = [...byId.values()];
        localStorage.setItem("medikiosk-archived-cases", JSON.stringify(next));
        localStorage.setItem("medikiosk-demo-archive-seed-version", DEMO_SEED_VERSION);
      }
    } catch {}
    return next;
  });
  const [patients, setPatients] = useState(() => {
    const existing = loadJSON("medikiosk-patients", []);
    let next = Array.isArray(existing) ? existing : [];
    try {
      const seeded = localStorage.getItem("medikiosk-demo-patient-seed-version");
      if (seeded !== DEMO_SEED_VERSION) {
        const byId = new Map(next.map((item) => [item.patientId, item]));
        DEMO_PATIENTS.forEach((item) => { if (!byId.has(item.patientId)) byId.set(item.patientId, item); });
        next = [...byId.values()];
        localStorage.setItem("medikiosk-patients", JSON.stringify(next));
        localStorage.setItem("medikiosk-demo-patient-seed-version", DEMO_SEED_VERSION);
      }
    } catch {}
    return next;
  });
  // Keep the latest in-progress case available synchronously between chained
  // patient-engine calls. React state updates are batched, so Kiosk/Mobile
  // can otherwise start a case and immediately save profile/intake data into
  // a stale `caseData` closure.
  const caseDataRef = useRef(caseData);

  const patientSessionKey = (channel = caseData?.sourceChannel || "KIOSK") => `medikiosk-active-case-${String(channel).toUpperCase()}`;
  const savePatientSession = (record, channel) => { try { sessionStorage.setItem(patientSessionKey(channel), JSON.stringify(record)); } catch {} };
  const clearPatientSession = useCallback((channel) => { try { sessionStorage.removeItem(patientSessionKey(channel)); } catch {} }, []);

  const findPatientByIdentifier = useCallback((identifier) => {
    const key = String(identifier || "").trim();
    if (!key) return null;
    const patientMatch = [...patients].reverse().find((p) => String(p.patientId) === key || String(p.mobile || "") === key || String(p.abhaId || "") === key);
    if (patientMatch) {
      const history = [...cases, ...archivedCases].filter((c) => c.patientId === patientMatch.patientId);
      return { patient: patientMatch, history };
    }
    const legacy = [...cases, ...archivedCases].filter((c) => String(c.mobile || c.abhaId || "") === key);
    const latest = legacy.at(-1);
    if (!latest) return null;
    const patient = { patientId: latest.patientId || `P-${String(latest.mobile || latest.id).slice(-6)}`, name: latest.name || "", age: latest.age || "", gender: latest.gender || "", mobile: latest.mobile || "", abhaId: latest.abhaId || "" };
    return { patient, history: legacy };
  }, [patients, cases, archivedCases]);

  const findHospital = useCallback((hospitalId) => hospitals.find((h) => h.hospitalId === hospitalId), [hospitals]);

  const createHospital = useCallback((hospitalId, hospitalName) => {
    const id = (hospitalId || "").trim();
    const name = (hospitalName || "").trim() || `Hospital ${id}`;
    if (!id) return null;
    let created = null;
    setHospitals((current) => {
      if (current.some((h) => h.hospitalId === id)) return current;
      created = { hospitalId: id, hospitalName: name, status: "ACTIVE" };
      const next = [...current, created];
      saveJSON("medikiosk-hospitals", next);
      return next;
    });
    return created || hospitals.find((h) => h.hospitalId === id) || { hospitalId: id, hospitalName: name, status: "ACTIVE" };
  }, [hospitals]);

  const registerAdmin = useCallback(({ name, contact, password, hospitalId, hospitalName, createNewHospital }) => {
    const id = (hospitalId || "").trim();
    if (!id) return { error: "Hospital ID is required." };
    let hospital = findHospital(id);
    if (!hospital) {
      if (!createNewHospital) return { error: "No hospital found with that Hospital ID. Choose 'Create Hospital' to register a new one." };
      hospital = createHospital(id, hospitalName);
    }
    const userId = `admin-${Date.now()}`;
    const adminNumber = `ADM-${String(staff.filter((s) => s.role === "ADMIN" && s.hospitalId === hospital.hospitalId).length + 1).padStart(3, "0")}`;
    const record = { id: userId, adminNumber, name, role: "ADMIN", hospitalId: hospital.hospitalId, status: "ACTIVE", email: contact, password: password || "demo" };
    setStaff((current) => { const next = [...current, record]; saveJSON("medikiosk-staff", next); return next; });
    return { record, hospital };
  }, [findHospital, createHospital]);

  const registerDoctor = useCallback(({ name, contact, password, specialization, hospitalId }) => {
    const id = (hospitalId || "").trim();
    if (!id) return { error: "Hospital ID is required." };
    const hospital = findHospital(id);
    if (!hospital) return { error: "No hospital found with that Hospital ID. Ask your hospital admin for the correct Hospital ID, or have them create the hospital first." };
    const userId = `doctor-${Date.now()}`;
    const record = { id: userId, name, role: "DOCTOR", hospitalId: hospital.hospitalId, status: "PENDING_APPROVAL", specialization, email: contact, password: password || "demo" };
    setStaff((current) => { const next = [...current, record]; saveJSON("medikiosk-staff", next); return next; });
    return { record, hospital };
  }, [findHospital]);

  const loginStaff = useCallback((identifier, password, role) => {
    const match = staff.find((s) => s.role === role && (s.email === identifier || s.id === identifier) && s.password === password);
    if (!match) return { error: "Invalid credentials." };
    if (role === "DOCTOR" && match.status === "PENDING_APPROVAL") return { error: "Your registration is still awaiting hospital admin approval." };
    if (match.status === "REJECTED") return { error: "Your registration was rejected by the hospital admin." };
    const session = { userId: match.id, role: match.role, name: match.name, adminNumber: match.adminNumber, hospitalId: match.hospitalId, status: match.status };
    setCurrentUser(session);
    saveJSON("medikiosk-current-user", session);
    return { session };
  }, [staff]);

  const logoutStaff = useCallback(() => {
    setCurrentUser(null);
    try { localStorage.removeItem("medikiosk-current-user"); } catch {}
  }, []);

  const setStaffStatus = useCallback((userId, status) => {
    setStaff((current) => {
      const next = current.map((s) => (s.id === userId ? { ...s, status } : s));
      saveJSON("medikiosk-staff", next);
      return next;
    });
  }, []);
  const approveDoctor = useCallback((userId) => setStaffStatus(userId, "ACTIVE"), [setStaffStatus]);
  const rejectDoctor = useCallback((userId) => setStaffStatus(userId, "REJECTED"), [setStaffStatus]);
  // ---- end Step 1 identity -------------------------------------------------

  // Bed/ward capacity is entered by hospital staff, not fabricated. Each
  // ward tracks its own total and occupied count; occupancy % is derived.
  const [wardCapacity, setWardCapacity] = useState(() => {
    try {
      const saved = localStorage.getItem("medikiosk-ward-capacity");
      return saved ? JSON.parse(saved) : [
        { id: "general", label: "General Ward", total: 0, occupied: 0 },
        { id: "icu", label: "ICU", total: 0, occupied: 0 },
        { id: "emergency", label: "Emergency Bay", total: 0, occupied: 0 },
      ];
    } catch {
      return [];
    }
  });
  const updateWardCapacity = useCallback((id, changes) => {
    setWardCapacity((current) => {
      const next = current.map((ward) => {
        if (ward.id !== id) return ward;
        const merged = { ...ward, ...changes };
        // Occupied can never exceed total and can't go negative — clamp
        // rather than let a mistyped number produce a >100% reading.
        const total = Math.max(0, Number(merged.total) || 0);
        const occupied = Math.min(total, Math.max(0, Number(merged.occupied) || 0));
        return { ...merged, total, occupied };
      });
      try { localStorage.setItem("medikiosk-ward-capacity", JSON.stringify(next)); } catch {}
      return next;
    });
  }, []);
  const [scenarioId, setScenarioId] = useState("chest");
  const [caseStatus, setCaseStatus] = useState(() => { try { return localStorage.getItem("medikiosk-case-workflow") || "none"; } catch { return "none"; } }); // none -> submitted -> approved -> assigned -> confirmed

  const submitDemoCase = useCallback((intake) => {
    const demoCase = makeCase(scenarioId, intake); caseDataRef.current = demoCase; setCaseData(demoCase);
    setCaseStatus("submitted");
    try { localStorage.setItem("medikiosk-case-workflow", "submitted"); } catch {}
  }, [scenarioId]);

  const approveCase = useCallback(() => { setCaseStatus("approved"); try { localStorage.setItem("medikiosk-case-workflow", "approved"); } catch {} }, []);
  const assignDoctor = useCallback(() => { setCaseStatus("assigned"); try { localStorage.setItem("medikiosk-case-workflow", "assigned"); } catch {} }, []);
  const confirmCase = useCallback(() => { setCaseStatus("confirmed"); try { localStorage.setItem("medikiosk-case-workflow", "confirmed"); } catch {} }, []);
  const loadClinicalCase = useCallback((profile) => { const activeCase = toActiveCase(profile); caseDataRef.current = activeCase; setCaseData(activeCase); setCaseStatus("submitted"); try { sessionStorage.setItem("medikiosk-active-case", JSON.stringify(activeCase)); localStorage.setItem("medikiosk-case-workflow", "submitted"); } catch {} }, []);
  const savePatientDetails = useCallback((details) => {
    setCaseData((current) => {
      const next = { ...(current || {}), ...details, mode: details.department, sourceChannel: "KIOSK", status: "IN_PROGRESS" };
      caseDataRef.current = next;
      try { savePatientSession(next, next.sourceChannel); localStorage.setItem("medikiosk-case-workflow", "in_progress"); } catch {}
      return next;
    });
    setCaseStatus("in_progress");
  }, []);
  const saveSymptoms = useCallback((symptoms) => {
    setCaseData((current) => { const next = { ...(current || {}), symptoms, chiefComplaint: symptoms.complaint, duration: symptoms.duration, allergies: symptoms.allergy ? [symptoms.allergy] : [], history: symptoms.history || [], status: "MEDICAL_RECORDS_PENDING" }; caseDataRef.current = next; try { savePatientSession(next, next.sourceChannel); } catch {} return next; });
  }, []);
  // Step 6 — Admin Queue routing. A newly-dispatched case must land in some
  // admin's queue, not float unassigned. Round-robins across the ACTIVE
  // admins of the case's own hospital (real staff records, not a fabricated
  // list), so cases fan out across "My Queue" views deterministically.
  // A case that already carries an assignedAdminId (e.g. restored from the
  // archive) keeps it rather than being reassigned.
  const assignCaseToAdmin = useCallback((caseRecordIn) => {
    const caseRecord = caseRecordIn.hospitalId ? caseRecordIn : { ...caseRecordIn, hospitalId: "H001" };
    if (caseRecord.assignedAdminId && caseRecord.assignedAdminNumber) return caseRecord;
    const hospitalAdmins = staff
      .filter((s) => s.role === "ADMIN" && s.status === "ACTIVE" && s.hospitalId === caseRecord.hospitalId)
      .sort((a, b) => String(a.adminNumber || a.id).localeCompare(String(b.adminNumber || b.id)));
    if (!hospitalAdmins.length) return { ...caseRecord, assignedAdminId: null, assignedAdminNumber: null, assignedAdminName: null };
    let index = 0;
    try { index = Number(localStorage.getItem("medikiosk-admin-rr-" + caseRecord.hospitalId)) || 0; } catch {}
    const chosen = hospitalAdmins[index % hospitalAdmins.length];
    try { localStorage.setItem("medikiosk-admin-rr-" + caseRecord.hospitalId, String(index + 1)); } catch {}
    return { ...caseRecord, assignedAdminId: chosen.id, assignedAdminNumber: chosen.adminNumber || chosen.id, assignedAdminName: chosen.name };
  }, [staff]);

  const generateCaseToken = useCallback((hospitalId, caseId) => {
    const stableKey = `medikiosk-token-${hospitalId}-${caseId}`;
    try { const existing = localStorage.getItem(stableKey); if (existing) return existing; } catch {}
    const key = `medikiosk-token-counter-${hospitalId}`;
    let next = 1; try { next = Number(localStorage.getItem(key)) || 1; } catch {}
    const token = `M-${String(next).padStart(4, "0")}`;
    try { localStorage.setItem(key, String(next + 1)); localStorage.setItem(stableKey, token); } catch {}
    return token;
  }, []);

  const persistDispatchedCase = useCallback((caseRecordIn) => {
    const caseRecord = assignCaseToAdmin(caseRecordIn);
    caseDataRef.current = caseRecord;
    setCaseData(caseRecord);
    setCases((current) => { const next = [...current.filter((item) => item.id !== caseRecord.id), caseRecord]; try { localStorage.setItem("medikiosk-cases", JSON.stringify(next)); } catch {} return next; });
    try { sessionStorage.setItem("medikiosk-active-case", JSON.stringify(caseRecord)); } catch {}
  }, [assignCaseToAdmin]);
  const dispatchKioskCase = useCallback((caseRecord) => { persistDispatchedCase(caseRecord); setCaseStatus("submitted"); try { localStorage.setItem("medikiosk-case-workflow", "submitted"); } catch {} }, [persistDispatchedCase]);
  const dispatchMobileCase = useCallback((caseRecord) => { persistDispatchedCase(caseRecord); setCaseStatus("waiting_for_arrival"); try { localStorage.setItem("medikiosk-case-workflow", "waiting_for_arrival"); } catch {} }, [persistDispatchedCase]);

  // ---------------------------------------------------------------------
  // STEP 2 — Shared Patient Engine.
  // KioskTerminal and MobilePortal both call these instead of maintaining
  // their own separate case-building logic. Both channels build the case
  // through buildPatientCase() and read/write the SAME `caseData` slot
  // (medikiosk-active-case) — there is one in-progress patient case at a
  // time, not one per channel.
  // ---------------------------------------------------------------------

  const registerOrReusePatient = useCallback((profile) => {
    const clean = {
      patientId: String(profile.patientId || "").trim(),
      name: String(profile.name || "").trim(),
      age: Number(profile.age) || 0,
      gender: profile.gender || "",
      mobile: String(profile.mobile || "").trim(),
      abhaId: String(profile.abhaId || "").trim(),
    };
    const existing = [...patients].reverse().find((p) =>
      (clean.patientId && p.patientId === clean.patientId) ||
      (clean.mobile && p.mobile === clean.mobile) ||
      (clean.abhaId && p.abhaId === clean.abhaId)
    );
    if (existing) {
      const merged = { ...existing, ...clean, patientId: existing.patientId };
      setPatients((current) => {
        const next = current.map((p) => p.patientId === existing.patientId ? merged : p);
        saveJSON("medikiosk-patients", next);
        return next;
      });
      return merged;
    }
    const seq = Number(loadJSON("medikiosk-patient-seq", 0)) + 1;
    const created = { ...clean, patientId: `P-${String(seq).padStart(3, "0")}` };
    saveJSON("medikiosk-patient-seq", seq);
    setPatients((current) => {
      const next = [...current, created];
      saveJSON("medikiosk-patients", next);
      return next;
    });
    return created;
  }, [patients]);

  // Begin a new in-progress patient case for a channel ("KIOSK" | "ONLINE").
  const startPatientCase = useCallback((sourceChannel, { hospitalId = "H001", consultationType = "GENERAL" } = {}) => {
    const draftCaseId = `D-${sourceChannel}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const draft = buildPatientCase({
      id: null,
      hospitalId,
      sourceChannel,
      consultationType,
      patient: { name: "", age: "", gender: "", mobile: "", abhaId: "" },
      intake: { complaint: "", duration: "", severity: "", symptoms: [], history: [], allergies: [], medicines: [] },
      documents: [],
      status: "DRAFT",
      extra: { draftCaseId, patientSessionId: draftCaseId },
    });
    caseDataRef.current = draft;
    setCaseData(draft);
    setCaseStatus("in_progress");
    try { savePatientSession(draft, sourceChannel); localStorage.setItem(`medikiosk-current-draft-${String(sourceChannel).toUpperCase()}`, draftCaseId); localStorage.setItem("medikiosk-case-workflow", "in_progress"); } catch {}
    return draft;
  }, []);

  // Merge patient profile fields (name/age/gender/mobile/abhaId) into the
  // current in-progress case, keeping both the flat fields and the nested
  // `patient{}` view in sync — same case object, not a second copy.
  const savePatientProfile = useCallback((profileFields, extra = {}) => {
    const base = extra.baseCase || caseDataRef.current || {};
    const patient = registerOrReusePatient({ ...(base.patient || {}), ...profileFields });
    const next = buildPatientCase({
      id: base.id,
      hospitalId: base.hospitalId || "H001",
      sourceChannel: extra.sourceChannel || base.sourceChannel,
      consultationType: extra.consultationType || base.consultationType || "GENERAL",
      patient,
      intake: base.intake || { complaint: "", duration: "", severity: "", symptoms: [], history: [], allergies: [], medicines: [] },
      documents: base.documents || [],
      priority: base.priority || "NORMAL",
      redFlags: base.redFlags || [],
      suggestedDepartment: base.suggestedDepartment,
      token: base.token,
      assignedAdminId: base.assignedAdminId,
      assignedDoctorId: base.assignedDoctorId,
      status: "IN_PROGRESS",
      extra: { ...base, mode: extra.mode ?? base.mode },
    });
    caseDataRef.current = next;
    setCaseData(next);
    try { sessionStorage.setItem("medikiosk-active-case", JSON.stringify(next)); localStorage.setItem("medikiosk-case-workflow", "in_progress"); } catch {}
    setCaseStatus("in_progress");
    return next;
  }, [registerOrReusePatient]);

  // Merge clinical intake fields (complaint/duration/severity/history/
  // allergies/symptoms) into the current in-progress case.
  const savePatientIntake = useCallback((intakeFields, meta = {}) => {
    const base = caseDataRef.current || {};
      const intake = { ...(base.intake || {}), ...intakeFields };
      const next = buildPatientCase({
        id: base.id,
        hospitalId: base.hospitalId || "H001",
        sourceChannel: base.sourceChannel,
        consultationType: base.consultationType || "GENERAL",
        patient: base.patient || {},
        intake,
        documents: base.documents || [],
        priority: meta.priority || base.priority || "NORMAL",
        redFlags: meta.redFlags || base.redFlags || [],
        suggestedDepartment: meta.suggestedDepartment || base.suggestedDepartment,
        token: base.token,
        assignedAdminId: base.assignedAdminId,
        assignedDoctorId: base.assignedDoctorId,
        status: "MEDICAL_RECORDS_PENDING",
        extra: { ...base, ayushData: intakeFields.ayushData || base.ayushData },
      });
    caseDataRef.current = next;
    setCaseData(next);
    try { savePatientSession(next, next.sourceChannel); } catch {}
    return next;
  }, []);

  // Attach/replace the documents list on the current in-progress case.
  const savePatientDocuments = useCallback((documents) => {
    const base = caseDataRef.current || {};
      const next = buildPatientCase({
        id: base.id,
        hospitalId: base.hospitalId || "H001",
        sourceChannel: base.sourceChannel,
        consultationType: base.consultationType || "GENERAL",
        patient: base.patient || {},
        intake: base.intake || {},
        documents,
        priority: base.priority || "NORMAL",
        redFlags: base.redFlags || [],
        suggestedDepartment: base.suggestedDepartment,
        token: base.token,
        assignedAdminId: base.assignedAdminId,
        assignedDoctorId: base.assignedDoctorId,
        status: base.status || "IN_PROGRESS",
        extra: { ...base },
      });
    caseDataRef.current = next;
    setCaseData(next);
    try { savePatientSession(next, next.sourceChannel); } catch {}
    return next;
  }, []);

  const getCurrentPatientCase = useCallback(() => caseData, [caseData]);

  // Generic patch for the in-progress case — used for small one-off field
  // updates (e.g. an assigned token) without going through the more
  // specific profile/intake/documents helpers above.
  const updateCurrentPatientCase = useCallback((changes) => {
    const next = { ...(caseDataRef.current || {}), ...changes };
    caseDataRef.current = next;
    setCaseData(next);
    try { savePatientSession(next, next.sourceChannel); } catch {}
    return next;
  }, []);

  // Finalize the in-progress case and dispatch it into the shared queue
  // (`cases`) that HospitalDashboard/DoctorPortal/Analytics/FHIR all read
  // from. Internally this is the SAME persistence path as
  // dispatchKioskCase/dispatchMobileCase — one case, one queue entry.
  const submitPatientCase = useCallback((finalFields = {}, { workflowStatus = "submitted" } = {}) => {
    const base = finalFields.baseCase || caseDataRef.current || {};
    const channel = String(finalFields.sourceChannel || base.sourceChannel || "KIOSK").toUpperCase();
    let storedDraftId = null;
    try { storedDraftId = localStorage.getItem(`medikiosk-current-draft-${channel}`); } catch {}
    const submissionId = base.draftCaseId || finalFields.submissionId || storedDraftId || base.id || `D-${Date.now()}`;
    const submissionKey = `medikiosk-submission-${submissionId}`;
    try {
      const locked = sessionStorage.getItem(submissionKey) || localStorage.getItem(submissionKey);
      if (locked) {
        const parsed = JSON.parse(locked);
        if (parsed?.id) return parsed;
      }
    } catch {}
    const id = base.id || finalFields.id || `MK-${Date.now()}`;
    const hospitalId = base.hospitalId || finalFields.hospitalId || "H001";
    const existing = cases.find((c) => c.id === id || c.draftCaseId === submissionId);
    if (existing) return existing;
    const patient = registerOrReusePatient({ ...(base.patient || {}), ...(finalFields.patient || {}) });
    const token = finalFields.token || base.token || generateCaseToken(hospitalId, id);
    const built = buildPatientCase({
      id, hospitalId,
      sourceChannel: finalFields.sourceChannel || base.sourceChannel,
      consultationType: finalFields.consultationType || base.consultationType || "GENERAL",
      patient,
      intake: { ...(base.intake || {}), ...(finalFields.intake || {}) },
      documents: finalFields.documents || base.documents || [],
      priority: finalFields.priority || base.priority || "NORMAL",
      redFlags: finalFields.redFlags || base.redFlags || [],
      suggestedDepartment: finalFields.suggestedDepartment || base.suggestedDepartment,
      token, assignedAdminId: base.assignedAdminId, assignedDoctorId: base.assignedDoctorId,
      status: finalFields.status || "PENDING_ADMIN_REVIEW",
      extra: { ...base, ...finalFields.extra, draftCaseId: submissionId, submissionId },
    });
    const routed = assignCaseToAdmin(built);
    if (!routed.assignedAdminId) return { ...routed, status: "PENDING_ADMIN_REVIEW", routingWarning: "No ACTIVE admin is currently available." };
    const finalCase = { ...routed, token, hospitalId, patientId: patient.patientId, status: finalFields.status || "PENDING_ADMIN_REVIEW" };
    try {
      const stamp = JSON.stringify(finalCase);
      sessionStorage.setItem(submissionKey, stamp);
      localStorage.setItem(submissionKey, stamp);
    } catch {}
    caseDataRef.current = finalCase;
    setCaseData(finalCase);
    setCases((current) => {
      if (current.some((item) => item.id === finalCase.id || item.draftCaseId === submissionId)) return current;
      const next = [...current, finalCase]; saveJSON("medikiosk-cases", next); return next;
    });
    setCaseStatus(workflowStatus);
    savePatientSession(finalCase, finalCase.sourceChannel);
    try { localStorage.setItem("medikiosk-case-workflow", workflowStatus); } catch {}
    return finalCase;
  }, [cases, assignCaseToAdmin, generateCaseToken, registerOrReusePatient]);

  const updateCase = useCallback((id, changes) => {
    const target = cases.find((item) => item.id === id);
    if (!target) return;
    if (changes.assignedDoctorId && target.assignedDoctorId && changes.assignedDoctorId !== target.assignedDoctorId) return;
    if (changes.assignedAdminId && target.assignedAdminId && changes.assignedAdminId !== target.assignedAdminId) return;
    if (changes.status === "CONSULTATION_COMPLETED" && target.status === "CONSULTATION_COMPLETED") return;
    if (target.status === "CONSULTATION_COMPLETED" && changes.status && changes.status !== "CONSULTATION_COMPLETED") return;
    const selected = { ...target, ...changes };
    setCases((current) => {
      const liveTarget = current.find((item) => item.id === id);
      if (!liveTarget) return current;
      if (changes.assignedDoctorId && liveTarget.assignedDoctorId && changes.assignedDoctorId !== liveTarget.assignedDoctorId) return current;
      if (changes.assignedAdminId && liveTarget.assignedAdminId && changes.assignedAdminId !== liveTarget.assignedAdminId) return current;
      // Idempotency guards for double-clicks/stale tabs: assignments and
      // consultation completion are write-once transitions.
      if (changes.assignedDoctorId && target.assignedDoctorId && changes.assignedDoctorId !== target.assignedDoctorId) return current;
      if (changes.assignedAdminId && target.assignedAdminId && changes.assignedAdminId !== target.assignedAdminId) return current;
      if (changes.status === "CONSULTATION_COMPLETED" && target.status === "CONSULTATION_COMPLETED") return current;
      if (target.status === "CONSULTATION_COMPLETED" && changes.status && changes.status !== "CONSULTATION_COMPLETED") return current;
      const next = current.map((item) => item.id === id ? { ...item, ...changes } : item);
      saveJSON("medikiosk-cases", next);
      return next;
    });
    if (selected) {
      caseDataRef.current = selected;
      setCaseData(selected);
      if (changes.status === "ASSIGNED") setCaseStatus("assigned");
      else if (changes.status === "PENDING_ADMIN_REVIEW") setCaseStatus("submitted");
      try { sessionStorage.setItem("medikiosk-active-case", JSON.stringify(selected)); localStorage.setItem("medikiosk-case-workflow", changes.status || ""); } catch {}
    }
  }, [cases]);

  // Move a case out of the active/waiting queues into the archive, e.g.
  // when a mobile pre-registration doesn't arrive in time.
  const archiveCase = useCallback((id, reason = "Patient did not arrive within the expected window") => {
    setCases((current) => {
      const target = current.find((item) => item.id === id);
      if (!target) return current;
      const next = current.filter((item) => item.id !== id);
      try { localStorage.setItem("medikiosk-cases", JSON.stringify(next)); } catch {}
      setArchivedCases((archivedCurrent) => {
        const archivedNext = [
          ...archivedCurrent.filter((item) => item.id !== id),
          { ...target, archivedAt: new Date().toISOString(), archiveReason: reason },
        ];
        try { localStorage.setItem("medikiosk-archived-cases", JSON.stringify(archivedNext)); } catch {}
        return archivedNext;
      });
      return next;
    });
  }, []);

  // Restore an archived case into the active queue using the smart
  // insertion rule (queue slot #2, right after the patient currently
  // being consulted) rather than appending it to the back of the line.
  const restoreCase = useCallback((id) => {
    setArchivedCases((archivedCurrent) => {
      const target = archivedCurrent.find((item) => item.id === id);
      if (!target) return archivedCurrent;
      setCases((current) => {
        const activeOnly = current.filter((item) => item.status === "PENDING_ADMIN_APPROVAL");
        const otherCases = current.filter((item) => item.status !== "PENDING_ADMIN_APPROVAL");
        const reinserted = smartRestoreQueueItem(activeOnly, target);
        const next = [...otherCases, ...reinserted];
        try { localStorage.setItem("medikiosk-cases", JSON.stringify(next)); } catch {}
        return next;
      });
      const archivedNext = archivedCurrent.filter((item) => item.id !== id);
      try { localStorage.setItem("medikiosk-archived-cases", JSON.stringify(archivedNext)); } catch {}
      return archivedNext;
    });
  }, []);

  // Presenter War Room: overwrite queue/archive/capacity state wholesale,
  // e.g. when restoring a previously exported system-state snapshot.
  const loadSnapshot = useCallback((snapshot = {}) => {
    if (Array.isArray(snapshot.cases)) {
      setCases(snapshot.cases);
      try { localStorage.setItem("medikiosk-cases", JSON.stringify(snapshot.cases)); } catch {}
    }
    if (Array.isArray(snapshot.archivedCases)) {
      setArchivedCases(snapshot.archivedCases);
      try { localStorage.setItem("medikiosk-archived-cases", JSON.stringify(snapshot.archivedCases)); } catch {}
    }
    if (Array.isArray(snapshot.wardCapacity)) {
      setWardCapacity(snapshot.wardCapacity);
      try { localStorage.setItem("medikiosk-ward-capacity", JSON.stringify(snapshot.wardCapacity)); } catch {}
    }
  }, []);

  const deleteArchivedCase = useCallback((id) => {
    setArchivedCases((current) => {
      const next = current.filter((item) => item.id !== id);
      try { localStorage.setItem("medikiosk-archived-cases", JSON.stringify(next)); } catch {}
      return next;
    });
  }, []);

  // Step 8 — Reset Demo must restore the entire demo environment, not just
  // the legacy single-case slot. This clears the live case queue (the
  // array HospitalDashboard/DoctorPortal actually render from) along with
  // archives and the standalone caseData slot, so a presenter can run the
  // full Patient → Hospital → Doctor journey again from a clean state.
  const resetDemo = useCallback(() => {
    caseDataRef.current = null;
    setCaseData(null);
    setCaseStatus("none");
    setCases([]);
    setArchivedCases([]);
    try { sessionStorage.removeItem("medikiosk-active-case"); sessionStorage.removeItem("medikiosk-active-case-KIOSK"); sessionStorage.removeItem("medikiosk-active-case-ONLINE"); } catch {}
    try { localStorage.removeItem("medikiosk-case-workflow"); } catch {}
    try { localStorage.removeItem("medikiosk-cases"); } catch {}
    try { localStorage.removeItem("medikiosk-archived-cases"); } catch {}
    try { localStorage.removeItem("medikiosk-selected-doctor"); } catch {}
  }, []);

  const tr = useCallback((key) => t(key, lang), [lang]);
  const pTr = useCallback((key) => patientT(key, patientLang), [patientLang]);

  return (
    <DemoCtx.Provider
      value={{
        lang, setGlobalLanguage, tr, patientLang, setPatientLang, pTr,
        activePortal, setActivePortal,
        hospitals, staff, currentUser, findHospital, createHospital,
        registerAdmin, registerDoctor, loginStaff, logoutStaff, approveDoctor, rejectDoctor,
        caseData, caseStatus, cases, archivedCases, wardCapacity, scenarios: SCENARIOS, scenarioId, setScenarioId,
        selectedScenario: SCENARIOS.find((scenario) => scenario.id === scenarioId),
        submitDemoCase, approveCase, assignDoctor, confirmCase, resetDemo, loadClinicalCase, savePatientDetails, saveSymptoms, dispatchKioskCase, dispatchMobileCase, updateCase,
        archiveCase, restoreCase, deleteArchivedCase, updateWardCapacity, loadSnapshot,
        // Step 2 — shared patient engine (Kiosk + Online use these instead of building cases independently)
        startPatientCase, savePatientProfile, savePatientIntake, savePatientDocuments, getCurrentPatientCase, updateCurrentPatientCase, submitPatientCase, findPatientByIdentifier, setStaffStatus, clearPatientSession,
      }}
    >
      {children}
    </DemoCtx.Provider>
  );
}

export function useDemo() {
  const ctx = useContext(DemoCtx);
  if (!ctx) throw new Error("useDemo must be used within DemoProvider");
  return ctx;
}
