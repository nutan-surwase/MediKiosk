// Local, deterministic demo directory of specialists used for hospital-side
// department routing and doctor assignment (Step 5). Entirely client-side —
// no API calls. Names/data are clearly fictional demo data.

export const DEPARTMENTS = [
  "Cardiology",
  "General Medicine",
  "Neurology",
  "Dermatology",
  "Orthopedics",
  "Ayurveda / Kayachikitsa",
];

export const SPECIALISTS = [
  { id: "sp-1", name: "Dr. Anjali Sharma", department: "Cardiology", specialization: "Interventional Cardiology", status: "AVAILABLE" },
  { id: "sp-2", name: "Dr. Vikram Patel", department: "Cardiology", specialization: "General Cardiology", status: "BUSY" },
  { id: "sp-3", name: "Dr. Priya Shah", department: "General Medicine", specialization: "Internal Medicine", status: "AVAILABLE" },
  { id: "sp-4", name: "Dr. Rahul Mehta", department: "General Medicine", specialization: "Internal Medicine", status: "BUSY" },
  { id: "sp-5", name: "Dr. Neha Rao", department: "Neurology", specialization: "Neurology", status: "AVAILABLE" },
  { id: "sp-6", name: "Dr. Arjun Joshi", department: "Dermatology", specialization: "Dermatology", status: "AVAILABLE" },
  { id: "sp-7", name: "Dr. Karan Bhatt", department: "Orthopedics", specialization: "Orthopedics", status: "AVAILABLE" },
  { id: "sp-8", name: "Vd. S. Kulkarni", department: "Ayurveda / Kayachikitsa", specialization: "Kayachikitsa", status: "AVAILABLE" },
];

// Live queue count = number of currently-assigned (not yet completed) cases
// pointing at this doctor, derived from real case state rather than a
// hardcoded number.
export function specialistsForDepartment(department, cases = [], staff = [], hospitalId) {
  const doctors = staff.filter(s => s.role === "DOCTOR" && s.hospitalId === hospitalId && s.status === "ACTIVE");
  return doctors.filter(d => {
    const spec = String(d.specialization || "").toLowerCase();
    const dept = String(department || "").toLowerCase();
    if (dept === "ayurveda / kayachikitsa") return spec.includes("ayur") || spec.includes("kayachikitsa");
    if (dept === "general medicine") return spec.includes("medicine");
    return spec.includes(dept.split(" ")[0]);
  }).map(d => ({ id:d.id, name:d.name, department, specialization:d.specialization || department, status:"AVAILABLE", currentQueue:cases.filter(c=>c.assignedDoctorId===d.id && c.status==="ASSIGNED").length }));
}
