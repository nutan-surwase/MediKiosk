// Deliberately local, deterministic demo logic. No clinical diagnosis is made here.
export const SCENARIOS = [
  { id: "chest", label: "Chest pain", icon: "❤️", name: "Rajesh Patil", age: 48, complaint: "Chest pain", duration: "3 days", priority: "HIGH", department: "Cardiology", redFlags: ["Chest pain", "Breathlessness", "Sweating"], history: ["Hypertension"], allergies: ["Penicillin"], doctor: "Dr. Anjali Sharma", mode: "General OPD", severity: 7, documents: ["Prescription_demo.jpg", "ECG_referral.pdf"] },
  { id: "fever", label: "Fever", icon: "🌡️", name: "Anita Sharma", age: 32, complaint: "Fever", duration: "2 days", priority: "NORMAL", department: "General Medicine", redFlags: [], history: ["No known chronic condition"], allergies: ["Not discussed"], doctor: "Dr. Neel Verma", mode: "General OPD", severity: 4, documents: ["Lab_report_demo.pdf"] },
  { id: "skin", label: "Skin complaint", icon: "🩹", name: "Mohan Singh", age: 29, complaint: "Skin rash", duration: "1 week", priority: "MEDIUM", department: "Dermatology", redFlags: ["Spreading rash"], history: ["No known chronic condition"], allergies: ["Dust / pollen"], doctor: "Dr. Rhea Kapoor", mode: "General OPD", severity: 5, documents: ["Previous_prescription.jpg"] },
  { id: "headache", label: "Headache", icon: "🧠", name: "Kavita Rao", age: 41, complaint: "Severe headache", duration: "Since today", priority: "MEDIUM", department: "Neurology", redFlags: ["Severe new headache"], history: ["Migraine history"], allergies: ["Not discussed"], doctor: "Dr. Arjun Nair", mode: "General OPD", severity: 7, documents: [] },
  { id: "joint", label: "Joint pain", icon: "🌿", name: "Meena Joshi", age: 52, complaint: "Joint pain", duration: "More than a week", priority: "NORMAL", department: "Ayurveda / Kayachikitsa", redFlags: [], history: ["No known chronic condition"], allergies: ["Not discussed"], doctor: "Vd. S. Kulkarni", mode: "Ayurveda OPD", severity: 4, documents: ["Ayurveda_notes_demo.pdf"], ayush: { prakriti: "Assessment data collected", vikriti: "Assessment data collected", ahara: "Good", completed: "8/10 sections completed" } },
];

export function makeCase(scenarioId, intake = {}) {
  const scenario = SCENARIOS.find((item) => item.id === scenarioId) || SCENARIOS[0];
  const docs = intake.docs?.length ? intake.docs.map((d) => ({ ...d, confidence: "Needs verification" })) : scenario.documents.map((name) => ({ name, status: "processed", confidence: "Needs verification" }));
  return {
    ...scenario, id: `CASE-${scenario.id.toUpperCase()}-001`,
    name: intake.name || scenario.name, age: Number(intake.age) || scenario.age,
    docs, status: "READY_FOR_REVIEW", source: "Synthetic clinical profile",
    summary: `${scenario.name} reports ${scenario.complaint.toLowerCase()} for ${scenario.duration}. ${scenario.redFlags.length ? `Associated symptoms requiring prompt clinical review: ${scenario.redFlags.join(", ")}.` : "Structured intake is ready for clinician review."}`,
  };
}
