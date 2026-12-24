import { useMemo, useState } from "react";
import { useDemo } from "../../context/DemoContext.jsx";
import { buildSamplePdf } from "../../services/xrayService.js";
import PatientAutoRead from "../Shared/PatientAutoRead.jsx";

const TEST_GROUPS = [
  { name: "Blood Tests", icon: "🩸", tests: [
    ["CBC / Complete Blood Count", "Blood", "Routine blood count"],
    ["Blood Glucose (Fasting)", "Blood", "Fasting sample; follow lab instructions"],
    ["Blood Glucose (Random)", "Blood", "Random blood sugar"],
    ["HbA1c", "Blood", "Average blood glucose marker"],
    ["Lipid Profile", "Blood", "Cholesterol and triglycerides"],
    ["Liver Function Test (LFT)", "Blood", "Liver-related blood panel"],
    ["Kidney Function Test (KFT)", "Blood", "Kidney-related blood panel"],
    ["Thyroid Profile (TSH)", "Blood", "Thyroid screening"],
    ["Vitamin D", "Blood", "Vitamin level test"],
    ["Vitamin B12", "Blood", "Vitamin level test"],
  ]},
  { name: "Imaging & Radiology", icon: "🩻", tests: [
    ["X-Ray Chest", "Imaging", "Chest radiograph; specify view at centre"],
    ["X-Ray Spine", "Imaging", "Spine radiograph; doctor-recommended region required"],
    ["X-Ray Limb / Joint", "Imaging", "Specify body part at centre"],
    ["Ultrasound (USG) Abdomen", "Imaging", "Usually requires a clinician's advice"],
    ["CT Scan", "Imaging", "Requires doctor prescription and radiology review"],
    ["MRI Scan", "Imaging", "Requires doctor prescription and safety screening"],
  ]},
  { name: "Urine & Other Samples", icon: "🧪", tests: [
    ["Urine Routine & Microscopy", "Urine", "Urine sample"],
    ["Urine Culture", "Urine", "Clean-catch sample; follow lab instructions"],
    ["Stool Routine Test", "Stool", "Stool sample"],
  ]},
  { name: "Heart & Basic Checks", icon: "💓", tests: [
    ["ECG", "Cardiac", "Electrocardiogram"],
    ["Blood Pressure Check", "Vitals", "Basic vital measurement"],
    ["Pulse Oximetry (SpO2)", "Vitals", "Oxygen saturation check"],
  ]},
];
const TIME_SLOTS = ["09:00 AM", "09:30 AM", "10:00 AM", "10:30 AM", "11:00 AM", "11:30 AM", "12:00 PM", "02:00 PM", "02:30 PM", "03:00 PM", "03:30 PM", "04:00 PM"];
const STORAGE_KEY = "medikiosk-test-bookings-v1";
const todayISO = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`; };
const loadBookings = () => { try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); } catch { return []; } };
const makeCode = () => String(Math.floor(100000 + Math.random() * 900000));
const isPastSlot = (day, label) => {
  if (day !== todayISO()) return false;
  const [clock, period] = label.split(" ");
  let [hour, minute] = clock.split(":").map(Number);
  if (period === "PM" && hour !== 12) hour += 12;
  if (period === "AM" && hour === 12) hour = 0;
  const candidate = new Date(); candidate.setHours(hour, minute, 0, 0);
  return candidate <= new Date();
};

export default function DoTestsPortal() {
  const { setActivePortal, findPatientByIdentifier, patientLang } = useDemo();
  const [mode, setMode] = useState("existing");
  const [testModeChosen, setTestModeChosen] = useState(false);
  const [identifier, setIdentifier] = useState("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [patient, setPatient] = useState(null);
  const [newPatient, setNewPatient] = useState({ name: "", age: "", gender: "", mobile: "" });
  const [selected, setSelected] = useState([]);
  const [date, setDate] = useState(todayISO());
  const [slot, setSlot] = useState("");
  const [doctorNote, setDoctorNote] = useState("");
  const [booking, setBooking] = useState(null);

  const bookings = useMemo(loadBookings, [booking]);
  const slotCounts = useMemo(() => bookings.filter((b) => b.date === date).reduce((acc, b) => ({ ...acc, [b.slot]: (acc[b.slot] || 0) + 1 }), {}), [bookings, date]);
  const currentPatient = patient || (mode === "new" && newPatient.name ? newPatient : null);
  const testPatientReady = !!patient || (mode === "new" && !!newPatient.name && !!newPatient.age && !!newPatient.gender && !!newPatient.mobile);
  const readScope = booking ? "test-confirmation" : !testModeChosen ? "test-entry" : !testPatientReady ? "test-form" : "test-options";

  const login = () => {
    setError("");
    if (!identifier.trim() || !/^\d{4}$/.test(pin)) return setError("Enter your registered mobile / ABHA ID and a 4-digit demo PIN.");
    const found = findPatientByIdentifier(identifier.trim());
    if (!found) return setError("Patient record not found. Choose New Patient to enter your details.");
    setPatient({ name: found.patient.name || "", age: String(found.patient.age || ""), gender: found.patient.gender || "", mobile: found.patient.mobile || identifier.trim(), patientId: found.patient.patientId || "" });
  };
  const updateNew = (key, value) => setNewPatient((p) => ({ ...p, [key]: value }));
  const toggleTest = (name) => setSelected((items) => items.includes(name) ? items.filter((x) => x !== name) : [...items, name]);

  const book = () => {
    const p = currentPatient;
    if (!p?.name || !p?.age || Number(p.age) < 1 || Number(p.age) > 120 || !p?.gender || !/^\d{10}$/.test(String(p.mobile || ""))) return setError("Enter a valid patient name, age (1–120), gender and 10-digit mobile number.");
    if (!selected.length) return setError("Select at least one test.");
    if (!date || !slot) return setError("Choose a date and available time slot.");
    const latest = loadBookings();
    if (latest.filter((b) => b.date === date && b.slot === slot).length >= 4) return setError("This slot is full. Please choose another time.");
    const created = {
      id: `TEST-${Date.now().toString().slice(-7)}`,
      verificationCode: makeCode(),
      patientName: p.name,
      age: p.age,
      gender: p.gender,
      mobile: p.mobile,
      patientId: p.patientId || "NEW-PATIENT",
      tests: selected,
      date,
      slot,
      center: "MediKiosk Demo Hospital - Diagnostic Centre",
      doctorNote: doctorNote.trim(),
      status: "BOOKED (DEMO)",
      createdAt: new Date().toISOString(),
    };
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify([...latest, created])); }
    catch { return setError("Unable to save booking in this browser. Check browser storage and try again."); }
    setBooking(created);
    setError("");
  };

  const downloadConfirmation = () => {
    if (!booking) return;
    const lines = [
      "MEDIKIOSK - DIAGNOSTIC TEST BOOKING (DEMO)",
      "===========================================",
      `Booking ID: ${booking.id}`,
      `Verification Code: ${booking.verificationCode}`,
      `Patient: ${booking.patientName}`,
      `Age / Gender: ${booking.age} / ${booking.gender}`,
      `Mobile: ${booking.mobile}`,
      `Patient ID: ${booking.patientId}`,
      "",
      `Date: ${booking.date}`,
      `Time Slot: ${booking.slot}`,
      `Centre: ${booking.center}`,
      "",
      "BOOKED TESTS:",
      ...booking.tests.map((t, i) => `${i + 1}. ${t}`),
      "",
      `Doctor's Note: ${booking.doctorNote || "Not provided"}`,
      "",
      "IMPORTANT:",
      "This is a DEMO booking confirmation, not a medical prescription.",
      "Actual slot availability and test eligibility must be confirmed by the hospital.",
      "Some tests (CT, MRI, ultrasound and others) require a doctor's prescription.",
      "Follow the diagnostic centre's instructions for fasting and sample collection.",
      "Carry this PDF and a valid ID to the diagnostic centre.",
    ];
    const blob = buildSamplePdf(lines);
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = `MediKiosk-Test-Booking-${booking.id}.pdf`; document.body.appendChild(a); a.click(); a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 5000);
  };

  if (booking) return <PatientAutoRead lang={patientLang} screenKey={`tests-booking-${booking.id}`} scope={readScope}><main className="tests-portal"><header className="tests-header"><button onClick={() => setActivePortal(null)}>← Home</button><strong>MEDIKIOSK · DO TESTS</strong></header><section className="tests-confirmation"><div className="tests-success">✓</div><span className="tests-eyebrow">BOOKING CREATED</span><h1>Your demo booking is created</h1><p className="tests-subtitle">Your slot is saved in this browser. Keep this confirmation and show it at the diagnostic centre for the prototype demo.</p><div className="tests-ticket"><div className="tests-ticket-top"><div><small>BOOKING ID</small><strong>{booking.id}</strong></div><span>DEMO BOOKING</span></div><h2>{booking.patientName}</h2><p>{booking.date} · {booking.slot}</p><p>{booking.center}</p><div className="tests-code"><small>VERIFICATION CODE</small><strong>{booking.verificationCode}</strong></div><div className="tests-booked-list"><b>Selected tests</b>{booking.tests.map((t) => <span key={t}>✓ {t}</span>)}</div></div><button className="btn btn-primary" onClick={downloadConfirmation}>⬇ Download Booking PDF</button><p className="tests-disclaimer">Prototype only: this browser-based demo does not connect to a hospital's live booking system. Confirm availability, preparation and prescription requirements with the centre.</p><button className="btn btn-outline" onClick={() => { setBooking(null); setSelected([]); setSlot(""); setPatient(null); setMode("existing"); }}>Book another test</button></section></main></PatientAutoRead>;

  return <PatientAutoRead lang={patientLang} screenKey={`tests-${mode}-${testModeChosen}-${testPatientReady}`} scope={readScope}><main className="tests-portal">
    <header className="tests-header"><button onClick={() => setActivePortal(null)}>← Back</button><strong>MEDIKIOSK · DO TESTS</strong><span>Patient Diagnostic Booking</span></header>
    <div className="tests-wrap">
      <div className="tests-intro"><span className="tests-eyebrow">PATIENT SERVICES</span><h1>Book Diagnostic Tests</h1><p>Choose the tests advised by your doctor, select an available demo slot and download your booking confirmation.</p></div>
      <section className="tests-panel">
        <div className="tests-section-title"><span>01</span><div><h2>Patient details</h2><p>Log in with an existing patient record or enter details for a new patient.</p></div></div>
        <div className="tests-tabs"><button className={mode === "existing" ? "active" : ""} onClick={() => { setMode("existing"); setTestModeChosen(true); setPatient(null); setError(""); }}>Existing Patient Login</button><button className={mode === "new" ? "active" : ""} onClick={() => { setMode("new"); setTestModeChosen(true); setPatient(null); setError(""); }}>New Patient</button></div>
        {mode === "existing" ? <div className="tests-form-grid"><label>Registered Mobile / ABHA ID<input value={identifier} onChange={(e) => setIdentifier(e.target.value)} placeholder="Enter registered identifier" /></label><label>4-digit Demo Access PIN<input value={pin} maxLength={4} inputMode="numeric" onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0,4))} placeholder="Demo PIN" /></label><button className="btn btn-outline tests-login" onClick={login}>Find Patient</button>{patient && <div className="tests-patient-found">✓ Patient record found: <b>{patient.name}</b> · {patient.mobile}</div>}</div> : <div className="tests-form-grid"><label>Full Name<input value={newPatient.name} onChange={(e) => updateNew("name", e.target.value)} placeholder="Patient full name" /></label><label>Age<input value={newPatient.age} inputMode="numeric" onChange={(e) => updateNew("age", e.target.value.replace(/\D/g,""))} placeholder="Age" /></label><label>Gender<select value={newPatient.gender} onChange={(e) => updateNew("gender", e.target.value)}><option value="">Select gender</option><option>Female</option><option>Male</option><option>Other</option></select></label><label>Mobile Number<input value={newPatient.mobile} inputMode="numeric" onChange={(e) => updateNew("mobile", e.target.value.replace(/\D/g,"").slice(0,10))} placeholder="10-digit mobile" /></label></div>}
        {error && <p className="tests-error" role="alert">{error}</p>}
      </section>

      <section className="tests-panel"><div className="tests-section-title"><span>02</span><div><h2>Select tests</h2><p>Select one or more tests. Choose tests recommended by your doctor. This catalogue is for selection in the prototype, not a recommendation to undergo every test.</p></div><b className="tests-count">{selected.length} selected</b></div>
        {TEST_GROUPS.map((group) => <div className="tests-group" key={group.name}><h3>{group.icon} {group.name}</h3><div className="tests-options">{group.tests.map(([name, category, note]) => <label className={`tests-option ${selected.includes(name) ? "selected" : ""}`} key={name}><input type="checkbox" checked={selected.includes(name)} onChange={() => toggleTest(name)} /><span><b>{name}</b><small>{note}</small></span><em>{category}</em></label>)}</div></div>)}
        <label className="tests-note">Doctor's advice / prescription reference (optional)<input value={doctorNote} onChange={(e) => setDoctorNote(e.target.value)} placeholder="e.g. Advised by Dr. Sharma / prescription reference" /></label>
        <p className="tests-caution">CT, MRI, ultrasound and certain investigations may require a doctor's prescription, safety screening or specific preparation. Booking a slot does not determine which tests are medically necessary.</p>
      </section>

      <section className="tests-panel"><div className="tests-section-title"><span>03</span><div><h2>Choose date & time</h2><p>Demo slots have a limited capacity of four bookings per time.</p></div></div><div className="tests-schedule"><label>Appointment date<input type="date" min={todayISO()} value={date} onChange={(e) => { setDate(e.target.value); setSlot(""); }} /></label><div className="tests-slot-area"><b>Available time slots</b><div className="tests-slots">{TIME_SLOTS.map((time) => { const full = (slotCounts[time] || 0) >= 4; const past = isPastSlot(date, time); return <button type="button" key={time} disabled={full || past} className={slot === time ? "active" : ""} onClick={() => setSlot(time)}>{time}{full ? " · Full" : past ? " · Passed" : ""}</button>; })}</div></div></div></section>
      <div className="tests-footer"><p>Selected: <b>{selected.length} tests</b> · Slot: <b>{slot || "Not selected"}</b></p><button className="btn btn-primary" onClick={book}>Book Selected Tests →</button></div>
      <p className="tests-disclaimer">Demo implementation: bookings are stored only in this browser (localStorage). No live hospital, lab, radiology centre, SMS or email integration is connected.</p>
    </div>
  </main></PatientAutoRead>;
}
