// Demo-only seed data for presentations/testing. All names and records are fictional.
// Ten patient profiles are provided: 5 General OPD + 5 AYUSH OPD.
// Fifteen clinical cases span common complaint categories and are distributed
// across all five demo admin queues and all five specialist doctor queues.

export const DEMO_PATIENTS = [
  // General OPD — 5 demo users
  { patientId: "P-DEMO-G01", name: "Aarav Patil", age: 34, gender: "Male", mobile: "9999999101", abhaId: "ABHA-DEMO-G01", preferredOPD: "GENERAL", pin: "1234" },
  { patientId: "P-DEMO-G02", name: "Neha Deshmukh", age: 28, gender: "Female", mobile: "9999999102", abhaId: "ABHA-DEMO-G02", preferredOPD: "GENERAL", pin: "1234" },
  { patientId: "P-DEMO-G03", name: "Rohan Jadhav", age: 52, gender: "Male", mobile: "9999999103", abhaId: "ABHA-DEMO-G03", preferredOPD: "GENERAL", pin: "1234" },
  { patientId: "P-DEMO-G04", name: "Snehal More", age: 41, gender: "Female", mobile: "9999999104", abhaId: "ABHA-DEMO-G04", preferredOPD: "GENERAL", pin: "1234" },
  { patientId: "P-DEMO-G05", name: "Vikram Kulkarni", age: 63, gender: "Male", mobile: "9999999105", abhaId: "ABHA-DEMO-G05", preferredOPD: "GENERAL", pin: "1234" },

  // AYUSH OPD — 5 demo users
  { patientId: "P-DEMO-A01", name: "Kavya Joshi", age: 46, gender: "Female", mobile: "9999999201", abhaId: "ABHA-DEMO-A01", preferredOPD: "AYURVEDA", pin: "1234" },
  { patientId: "P-DEMO-A02", name: "Suresh Pawar", age: 57, gender: "Male", mobile: "9999999202", abhaId: "ABHA-DEMO-A02", preferredOPD: "AYURVEDA", pin: "1234" },
  { patientId: "P-DEMO-A03", name: "Meenal Shinde", age: 39, gender: "Female", mobile: "9999999203", abhaId: "ABHA-DEMO-A03", preferredOPD: "AYURVEDA", pin: "1234" },
  { patientId: "P-DEMO-A04", name: "Aditya Bhosale", age: 44, gender: "Male", mobile: "9999999204", abhaId: "ABHA-DEMO-A04", preferredOPD: "AYURVEDA", pin: "1234" },
  { patientId: "P-DEMO-A05", name: "Pooja Wankhede", age: 31, gender: "Female", mobile: "9999999205", abhaId: "ABHA-DEMO-A05", preferredOPD: "AYURVEDA", pin: "1234" },
];

const base = ({
  id, patient, complaint, duration, severity = "Moderate", symptoms = {}, history = [], allergies = [], medications = [],
  priority = "NORMAL", department, consultationType, status = "ASSIGNED", doctor, doctorId,
  sourceChannel = "KIOSK", token, adminId = "admin-demo", adminNumber = "ADM-001", adminName = "Demo Admin",
  ayushData, summary, redFlags = [], documents = [], visit = 1,
}) => ({
  id,
  token,
  hospitalId: "H001",
  patientId: patient.patientId,
  name: patient.name,
  age: patient.age,
  gender: patient.gender,
  mobile: patient.mobile,
  abhaId: patient.abhaId,
  complaint,
  chiefComplaint: complaint,
  duration,
  severity,
  symptoms,
  history,
  allergies,
  medications,
  priority,
  redFlags,
  department,
  suggestedDepartment: department,
  sourceChannel,
  consultationType,
  mode: consultationType === "AYURVEDA" ? "Ayurveda OPD" : "General OPD",
  status,
  assignedAdminId: adminId,
  assignedAdminNumber: adminNumber,
  assignedAdminName: adminName,
  assignedDoctorId: doctorId,
  assignedDoctor: doctor,
  doctor,
  assignedAt: "2026-09-12T08:30:00.000Z",
  createdAt: "2026-09-12T08:00:00.000Z",
  source: "Seeded demo record",
  visit,
  documents,
  summary: summary || `${patient.name} reports ${complaint.toLowerCase()} for ${duration}. Structured intake is available for clinician review.`,
  ayushData,
});

const BASE_DEMO_CASES = [
  base({ id: "MK-DEMO-001", token: "D-001", patient: DEMO_PATIENTS[0], complaint: "Chest Pain", duration: "3 days", severity: "8/10", symptoms: { breathlessness: "Yes", sweating: "Yes", painLevel: "8/10" }, history: ["Hypertension"], allergies: ["Penicillin"], medications: ["Amlodipine 5 mg"], priority: "HIGH", department: "Cardiology", consultationType: "GENERAL", doctor: "Dr. Anjali Sharma", doctorId: "sp-1", status: "IN_CONSULTATION", redFlags: ["Chest pain", "Breathlessness", "Sweating"], adminId: "admin-demo", adminNumber: "ADM-001", adminName: "Demo Admin", visit: 1 }),
  base({ id: "MK-DEMO-002", token: "D-002", patient: DEMO_PATIENTS[1], complaint: "Fever", duration: "2 days", severity: "4/10", symptoms: { temperature: "38.6°C", chills: "Mild", cough: "No" }, priority: "NORMAL", department: "General Medicine", consultationType: "GENERAL", doctor: "Dr. Priya Shah", doctorId: "sp-3", status: "ASSIGNED", adminId: "admin-2", adminNumber: "ADM-002", adminName: "Admin Two", visit: 1 }),
  base({ id: "MK-DEMO-003", token: "D-003", patient: DEMO_PATIENTS[2], complaint: "Headache", duration: "1 week", severity: "6/10", symptoms: { location: "Forehead", nausea: "No", visionChange: "No" }, priority: "MEDIUM", department: "Neurology", consultationType: "GENERAL", doctor: "Dr. Neha Rao", doctorId: "sp-5", status: "ASSIGNED", adminId: "admin-3", adminNumber: "ADM-003", adminName: "Admin Three", visit: 1 }),
  base({ id: "MK-DEMO-004", token: "D-004", patient: DEMO_PATIENTS[3], complaint: "Skin Rash", duration: "5 days", severity: "4/10", symptoms: { itching: "Moderate", redness: "Yes", fever: "No" }, priority: "NORMAL", department: "Dermatology", consultationType: "GENERAL", doctor: "Dr. Arjun Joshi", doctorId: "sp-6", status: "ASSIGNED", adminId: "admin-4", adminNumber: "ADM-004", adminName: "Admin Four", visit: 1 }),
  base({ id: "MK-DEMO-005", token: "D-005", patient: DEMO_PATIENTS[4], complaint: "Hypertension Follow-up", duration: "3 months", severity: "3/10", symptoms: { dizziness: "Occasional", headache: "Mild" }, history: ["Hypertension (8 years)"], medications: ["Telmisartan 40 mg"], priority: "MEDIUM", department: "Cardiology", consultationType: "GENERAL", doctor: "Dr. Anjali Sharma", doctorId: "sp-1", status: "CONSULTATION_COMPLETED", adminId: "admin-5", adminNumber: "ADM-005", adminName: "Admin Five", visit: 2, documents: [{ id: "doc-demo-005", fileName: "BP_Report_Sep.pdf", documentType: "Lab Report", status: "Ready", sourceChannel: "KIOSK" }] }),

  base({ id: "MK-DEMO-006", token: "A-006", patient: DEMO_PATIENTS[5], complaint: "Knee Joint Stiffness", duration: "2 months", severity: "5/10", symptoms: { morningStiffness: "Yes", swelling: "Mild", mobility: "Reduced" }, history: ["Sedentary lifestyle"], priority: "MEDIUM", department: "Ayurveda / Kayachikitsa", consultationType: "AYURVEDA", doctor: "Vd. S. Kulkarni", doctorId: "sp-8", status: "IN_CONSULTATION", adminId: "admin-demo", adminNumber: "ADM-001", adminName: "Demo Admin", ayushData: { prakritiTraits: "Vata-Kapha", vikritiImbalance: "Vata aggravation", aharaShakti: "Moderate", satva: "Madhyama", dashavidhaStatus: "Completed" } }),
  base({ id: "MK-DEMO-007", token: "A-007", patient: DEMO_PATIENTS[6], complaint: "Acid Reflux / Indigestion", duration: "3 weeks", severity: "5/10", symptoms: { bloating: "Yes", burning: "After meals", appetite: "Variable" }, priority: "NORMAL", department: "Ayurveda / Kayachikitsa", consultationType: "AYURVEDA", doctor: "Vd. S. Kulkarni", doctorId: "sp-8", status: "ASSIGNED", adminId: "admin-2", adminNumber: "ADM-002", adminName: "Admin Two", ayushData: { prakritiTraits: "Pitta-Vata", vikritiImbalance: "Pitta aggravation", aharaShakti: "Tikshna / strong", satva: "Madhyama", dashavidhaStatus: "Completed" } }),
  base({ id: "MK-DEMO-008", token: "A-008", patient: DEMO_PATIENTS[7], complaint: "Sleep Disturbance", duration: "1 month", severity: "4/10", symptoms: { sleepOnset: "Delayed", awakenings: "2-3/night", daytimeFatigue: "Yes" }, priority: "NORMAL", department: "Neurology", consultationType: "AYURVEDA", doctor: "Dr. Neha Rao", doctorId: "sp-5", status: "ASSIGNED", adminId: "admin-3", adminNumber: "ADM-003", adminName: "Admin Three", ayushData: { prakritiTraits: "Vata-Pitta", vikritiImbalance: "Vata aggravation", aharaShakti: "Moderate", satva: "Madhyama", dashavidhaStatus: "Completed" } }),
  base({ id: "MK-DEMO-009", token: "A-009", patient: DEMO_PATIENTS[8], complaint: "Low Back Pain", duration: "6 weeks", severity: "6/10", symptoms: { stiffness: "Morning", radiation: "No", activityRelated: "Yes" }, priority: "MEDIUM", department: "Ayurveda / Kayachikitsa", consultationType: "AYURVEDA", doctor: "Vd. S. Kulkarni", doctorId: "sp-8", status: "CONSULTATION_COMPLETED", adminId: "admin-4", adminNumber: "ADM-004", adminName: "Admin Four", ayushData: { prakritiTraits: "Vata-Kapha", vikritiImbalance: "Vata aggravation", aharaShakti: "Moderate", satva: "Madhyama", dashavidhaStatus: "Completed" }, visit: 1 }),
  base({ id: "MK-DEMO-010", token: "A-010", patient: DEMO_PATIENTS[9], complaint: "Constipation", duration: "10 days", severity: "4/10", symptoms: { bowelFrequency: "Every 2-3 days", stool: "Hard", bloating: "Mild" }, priority: "NORMAL", department: "Ayurveda / Kayachikitsa", consultationType: "AYURVEDA", doctor: "Vd. S. Kulkarni", doctorId: "sp-8", status: "ASSIGNED", adminId: "admin-5", adminNumber: "ADM-005", adminName: "Admin Five", ayushData: { prakritiTraits: "Vata", vikritiImbalance: "Vata aggravation", aharaShakti: "Manda", satva: "Pravara", dashavidhaStatus: "Completed" } }),

  // Repeat/demo follow-up visits to enrich admin/doctor panels and analytics.
  base({ id: "MK-DEMO-011", token: "D-011", patient: DEMO_PATIENTS[0], complaint: "Chest Pain Follow-up", duration: "2 weeks", severity: "2/10", symptoms: { breathlessness: "No", sweating: "No", exertional: "Improved" }, history: ["Hypertension", "Previous cardiac evaluation"], medications: ["Amlodipine 5 mg"], priority: "MEDIUM", department: "Cardiology", consultationType: "GENERAL", doctor: "Dr. Anjali Sharma", doctorId: "sp-1", status: "CONSULTATION_COMPLETED", adminId: "admin-demo", adminNumber: "ADM-001", adminName: "Demo Admin", visit: 2 }),
  base({ id: "MK-DEMO-012", token: "D-012", patient: DEMO_PATIENTS[2], complaint: "Type 2 Diabetes Review", duration: "6 months", severity: "3/10", symptoms: { thirst: "Mild", fatigue: "Occasional", weightChange: "Stable" }, history: ["Type 2 Diabetes", "Dyslipidemia"], medications: ["Metformin 500 mg"], priority: "MEDIUM", department: "General Medicine", consultationType: "GENERAL", doctor: "Dr. Priya Shah", doctorId: "sp-3", status: "ASSIGNED", adminId: "admin-2", adminNumber: "ADM-002", adminName: "Admin Two", visit: 2 }),
  base({ id: "MK-DEMO-013", token: "A-013", patient: DEMO_PATIENTS[5], complaint: "Knee Pain Follow-up", duration: "3 months", severity: "3/10", symptoms: { morningStiffness: "Reduced", swelling: "None", mobility: "Improved" }, priority: "NORMAL", department: "Ayurveda / Kayachikitsa", consultationType: "AYURVEDA", doctor: "Vd. S. Kulkarni", doctorId: "sp-8", status: "CONSULTATION_COMPLETED", adminId: "admin-3", adminNumber: "ADM-003", adminName: "Admin Three", ayushData: { prakritiTraits: "Vata-Kapha", vikritiImbalance: "Improving Vata imbalance", aharaShakti: "Moderate", satva: "Madhyama", dashavidhaStatus: "Completed" }, visit: 2 }),
  base({ id: "MK-DEMO-014", token: "D-014", patient: DEMO_PATIENTS[3], complaint: "Migraine Symptoms", duration: "4 months", severity: "7/10", symptoms: { aura: "Sometimes", nausea: "Yes", lightSensitivity: "Yes" }, priority: "HIGH", department: "Neurology", consultationType: "GENERAL", doctor: "Dr. Neha Rao", doctorId: "sp-5", status: "ASSIGNED", adminId: "admin-4", adminNumber: "ADM-004", adminName: "Admin Four", redFlags: ["Severe recurrent headache"] }),
  base({ id: "MK-DEMO-015", token: "A-015", patient: DEMO_PATIENTS[8], complaint: "Eczema / Itchy Skin", duration: "2 weeks", severity: "5/10", symptoms: { itching: "Moderate", redness: "Intermittent", dryness: "Yes" }, priority: "NORMAL", department: "Dermatology", consultationType: "GENERAL", doctor: "Dr. Arjun Joshi", doctorId: "sp-6", status: "ASSIGNED", adminId: "admin-5", adminNumber: "ADM-005", adminName: "Admin Five", visit: 2 }),
];


// Queue-balanced demo expansion for hospital/admin and doctor presentations.
// Final visible target: 12+ records in every operational admin queue.
const DEMO_ADMIN_IDS = [
  { id: "admin-demo", number: "ADM-001", name: "Demo Admin" },
  { id: "admin-2", number: "ADM-002", name: "Admin Two" },
  { id: "admin-3", number: "ADM-003", name: "Admin Three" },
  { id: "admin-4", number: "ADM-004", name: "Admin Four" },
  { id: "admin-5", number: "ADM-005", name: "Admin Five" },
];

const DEMO_DOCTOR_POOL = [
  { id: "sp-1", name: "Dr. Anjali Sharma", department: "Cardiology" },
  { id: "sp-3", name: "Dr. Priya Shah", department: "General Medicine" },
  { id: "sp-5", name: "Dr. Neha Rao", department: "Neurology" },
  { id: "sp-6", name: "Dr. Arjun Joshi", department: "Dermatology" },
  { id: "sp-8", name: "Vd. S. Kulkarni", department: "Ayurveda / Kayachikitsa" },
];

const DEMO_GENERAL_CATEGORIES = [
  ["Fever with body ache", "General Medicine"],
  ["Persistent cough", "General Medicine"],
  ["Migraine / recurrent headache", "Neurology"],
  ["Palpitations", "Cardiology"],
  ["Breathlessness on exertion", "Cardiology"],
  ["Eczema flare", "Dermatology"],
  ["Back pain", "Orthopedics"],
  ["Type 2 diabetes review", "General Medicine"],
  ["Blood pressure follow-up", "Cardiology"],
  ["Dizziness", "Neurology"],
  ["Joint pain", "Orthopedics"],
  ["Urinary discomfort", "General Medicine"],
];

const DEMO_AYUSH_CATEGORIES = [
  ["Knee stiffness", "Ayurveda / Kayachikitsa"],
  ["Acidity / indigestion", "Ayurveda / Kayachikitsa"],
  ["Constipation", "Ayurveda / Kayachikitsa"],
  ["Insomnia / poor sleep", "Ayurveda / Kayachikitsa"],
  ["Neck and shoulder stiffness", "Ayurveda / Kayachikitsa"],
  ["Stress-related headache", "Ayurveda / Kayachikitsa"],
  ["Joint swelling", "Ayurveda / Kayachikitsa"],
  ["Seasonal allergy symptoms", "Ayurveda / Kayachikitsa"],
  ["Bloating", "Ayurveda / Kayachikitsa"],
  ["Low back stiffness", "Ayurveda / Kayachikitsa"],
  ["Reduced appetite", "Ayurveda / Kayachikitsa"],
  ["Skin dryness / itching", "Ayurveda / Kayachikitsa"],
];

const demoPatient = (i) => DEMO_PATIENTS[i % DEMO_PATIENTS.length];
const demoAdmin = (i) => DEMO_ADMIN_IDS[i % DEMO_ADMIN_IDS.length];
const demoDoctor = (i) => DEMO_DOCTOR_POOL[i % DEMO_DOCTOR_POOL.length];

const makeGeneratedCase = ({ id, tokenPrefix, index, status, sourceChannel = "KIOSK", ayush = false, doctorAssigned = false, priority = "NORMAL", complaint, department }) => {
  const patient = demoPatient(index);
  const admin = demoAdmin(index);
  const doc = demoDoctor(index);
  const category = ayush ? DEMO_AYUSH_CATEGORIES[index % DEMO_AYUSH_CATEGORIES.length] : DEMO_GENERAL_CATEGORIES[index % DEMO_GENERAL_CATEGORIES.length];
  const finalComplaint = complaint || category[0];
  const finalDepartment = department || category[1];
  const symptoms = ayush
    ? { prakritiPattern: ["Vata", "Pitta", "Vata-Pitta", "Vata-Kapha"][index % 4], appetite: ["Variable", "Moderate", "Good"][index % 3], sleep: ["Interrupted", "Normal", "Delayed"][index % 3] }
    : { painLevel: `${3 + (index % 6)}/10`, durationFlag: index % 3 === 0 ? "Persistent" : "Intermittent", functionalImpact: index % 2 ? "Mild" : "Moderate" };
  return base({
    id,
    token: `${tokenPrefix}-${String(index + 1).padStart(3, "0")}`,
    patient,
    complaint: finalComplaint,
    duration: ["2 days", "5 days", "2 weeks", "1 month", "3 months"][index % 5],
    severity: `${3 + (index % 6)}/10`,
    symptoms,
    history: ayush ? ["Sedentary lifestyle"] : ["Previous outpatient visit"],
    allergies: index % 4 === 0 ? ["No known drug allergies"] : [],
    medications: index % 3 === 0 ? ["Current medicines reviewed"] : [],
    priority,
    department: finalDepartment,
    consultationType: ayush ? "AYURVEDA" : "GENERAL",
    status,
    doctor: doctorAssigned ? doc.name : undefined,
    doctorId: doctorAssigned ? doc.id : undefined,
    adminId: admin.id,
    adminNumber: admin.number,
    adminName: admin.name,
    sourceChannel,
    visit: 1 + (index % 2),
    redFlags: priority === "HIGH" ? ["Needs clinician review"] : [],
    ayushData: ayush ? {
      prakritiTraits: ["Vata", "Pitta-Vata", "Vata-Kapha"][index % 3],
      vikritiImbalance: ["Vata aggravation", "Pitta aggravation", "Mild Vata-Pitta imbalance"][index % 3],
      aharaShakti: ["Moderate", "Tikshna / strong", "Manda"][index % 3],
      satva: ["Madhyama", "Pravara", "Madhyama"][index % 3],
      dashavidhaStatus: "Completed",
    } : undefined,
    summary: `${patient.name} reports ${finalComplaint.toLowerCase()}. This is fictional demonstration data for queue, routing and clinician workflow testing.`,
  });
};

// Existing seed cases already contain 8 ASSIGNED and 4 COMPLETED entries.
// Add only the missing quantity so the final displayed admin queues stay in
// the requested 10–15 range instead of becoming an oversized mock database.
const EXTRA_ACTIVE_CASES = Array.from({ length: 12 }, (_, i) => makeGeneratedCase({
  id: `MK-DEMO-${String(16 + i).padStart(3, "0")}`,
  tokenPrefix: "R",
  index: i + 15,
  status: i % 4 === 0 ? "NEEDS_CORRECTION" : "PENDING_ADMIN_REVIEW",
  ayush: i % 4 === 0,
  priority: i % 5 === 0 ? "HIGH" : (i % 3 === 0 ? "MEDIUM" : "NORMAL"),
}));

const EXTRA_ASSIGNMENT_CASES = Array.from({ length: 12 }, (_, i) => makeGeneratedCase({
  id: `MK-DEMO-${String(28 + i).padStart(3, "0")}`,
  tokenPrefix: "AP",
  index: i + 27,
  status: "ASSIGNMENT_PENDING",
  ayush: i % 3 === 0,
  priority: i % 5 === 0 ? "HIGH" : (i % 2 === 0 ? "MEDIUM" : "NORMAL"),
}));

const EXTRA_ASSIGNED_CASES = Array.from({ length: 4 }, (_, i) => makeGeneratedCase({
  id: `MK-DEMO-${String(40 + i).padStart(3, "0")}`,
  tokenPrefix: "AS",
  index: i + 39,
  status: i === 0 ? "IN_CONSULTATION" : "ASSIGNED",
  ayush: i === 3,
  doctorAssigned: true,
  priority: i === 0 ? "HIGH" : (i % 2 ? "MEDIUM" : "NORMAL"),
}));

const EXTRA_COMPLETED_CASES = Array.from({ length: 8 }, (_, i) => makeGeneratedCase({
  id: `MK-DEMO-${String(44 + i).padStart(3, "0")}`,
  tokenPrefix: "C",
  index: i + 43,
  status: "CONSULTATION_COMPLETED",
  ayush: i % 3 === 0,
  doctorAssigned: true,
  priority: i % 4 === 0 ? "MEDIUM" : "NORMAL",
}));

const EXTRA_WAITING_CASES = Array.from({ length: 12 }, (_, i) => makeGeneratedCase({
  id: `MK-DEMO-${String(52 + i).padStart(3, "0")}`,
  tokenPrefix: "W",
  index: i + 51,
  status: "WAITING_FOR_ARRIVAL",
  sourceChannel: "MOBILE",
  ayush: i % 4 === 0,
  priority: i % 6 === 0 ? "HIGH" : (i % 3 === 0 ? "MEDIUM" : "NORMAL"),
}));

export const DEMO_CASES = [
  ...BASE_DEMO_CASES,
  ...EXTRA_ACTIVE_CASES,
  ...EXTRA_ASSIGNMENT_CASES,
  ...EXTRA_ASSIGNED_CASES,
  ...EXTRA_COMPLETED_CASES,
  ...EXTRA_WAITING_CASES,
];

// Recycle Bin demo records: 12 old/cancelled mobile cases, enough to make
// the archive workflow look populated without affecting active queues.
export const DEMO_ARCHIVED_CASES = Array.from({ length: 12 }, (_, i) => {
  const row = makeGeneratedCase({
    id: `MK-DEMO-ARC-${String(i + 1).padStart(3, "0")}`,
    tokenPrefix: "ARC",
    index: i + 63,
    status: "WAITING_FOR_ARRIVAL",
    sourceChannel: "MOBILE",
    ayush: i % 4 === 0,
    priority: i % 5 === 0 ? "HIGH" : (i % 3 === 0 ? "MEDIUM" : "NORMAL"),
  });
  return {
    ...row,
    archivedAt: new Date(Date.now() - (i + 2) * 60 * 60 * 1000).toISOString(),
    archiveReason: i % 3 === 0 ? "Patient did not arrive within the expected window" : (i % 3 === 1 ? "Mobile registration cancelled" : "Appointment expired before arrival"),
  };
});

export const DEMO_SEED_VERSION = "2026-09-12-demo-v4-queue-balanced";

