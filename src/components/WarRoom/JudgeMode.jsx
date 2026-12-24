import { useMemo, useState } from "react";
import { generateFHIRBundle } from "../../services/fhirExport.js";

// Step 10 — SIH Judge Mode. This is a read-only explanation/evidence layer
// built entirely from state that already exists in DemoContext (`cases`).
// It makes zero AI calls, zero external calls, and never mutates case
// state — it only renders what already happened.

function isAyushCase(c) {
  return c.careCategory === "AYURVEDA" || c.department === "Ayurveda / Kayachikitsa" || (c.mode || "").toLowerCase().includes("ayurveda") || (c.mode || "").toLowerCase().includes("ayush");
}

const SECTIONS = [
  { id: "idea", label: "The Idea" },
  { id: "flow", label: "System Flow" },
  { id: "case", label: "Current Case" },
  { id: "human", label: "Human-in-the-Loop" },
  { id: "ps", label: "PS Coverage" },
  { id: "ayush", label: "AYUSH" },
  { id: "fhir", label: "FHIR / ABDM" },
  { id: "trust", label: "Trust & Limits" },
];

const PS_ROWS = [
  ["Multilingual patient input", "✓ Demonstrated"],
  ["Conversational-style history intake", "✓ Demonstrated"],
  ["Structured clinical summary", "✓ Demonstrated"],
  ["Deterministic red-flag detection", "✓ Demonstrated"],
  ["Medical document handling", "✓ Demonstrated"],
  ["AYUSH / Ayurvedic intake", "✓ Demonstrated"],
  ["Hospital triage & approval", "✓ Demonstrated"],
  ["Specialist routing", "✓ Demonstrated"],
  ["Doctor verification workflow", "✓ Demonstrated"],
  ["Continuous patient history", "✓ Demonstrated"],
  ["FHIR compatibility", "◐ Prototype"],
  ["ABDM / HIS integration", "◐ Prototype / Simulator"],
];

export default function JudgeMode({ cases, setActivePortal, close }) {
  const [section, setSection] = useState("idea");
  const [inspectId, setInspectId] = useState("");

  // "Current case" = most recently touched case in the live queue — the
  // same array HospitalDashboard and DoctorPortal already read from.
  const currentCase = useMemo(() => {
    if (inspectId) return cases.find((c) => c.id === inspectId) || null;
    return cases[cases.length - 1] || null;
  }, [cases, inspectId]);

  const idx = SECTIONS.findIndex((s) => s.id === section);
  const goto = (delta) => { const next = SECTIONS[idx + delta]; if (next) setSection(next.id); };

  return (
    <div className="war-room-overlay" role="dialog" aria-label="SIH Judge Mode">
      <div className="war-room-panel judge-panel">
        <header className="war-room-header">
          <div><strong>SIH JUDGE MODE</strong><span>MediKiosk · SIH26047 · Presentation &amp; Evidence Layer</span></div>
          <button className="war-room-close" onClick={close} aria-label="Close Judge Mode">×</button>
        </header>
        <nav className="war-room-tabs judge-tabs">
          {SECTIONS.map((s) => (
            <button key={s.id} className={section === s.id ? "active" : ""} onClick={() => setSection(s.id)}>{s.label}</button>
          ))}
        </nav>
        <div className="war-room-body judge-body">
          {section === "idea" && <IdeaSection setActivePortal={setActivePortal} close={close} />}
          {section === "flow" && <FlowSection />}
          {section === "case" && (
            <CaseSection cases={cases} currentCase={currentCase} inspectId={inspectId} setInspectId={setInspectId} />
          )}
          {section === "human" && <HumanLoopSection />}
          {section === "ps" && <PsSection />}
          {section === "ayush" && <AyushSection currentCase={currentCase} />}
          {section === "fhir" && <FhirSection currentCase={currentCase} />}
          {section === "trust" && <TrustSection />}
        </div>
        <footer className="judge-nav">
          <button className="btn btn-outline btn-sm" onClick={() => goto(-1)} disabled={idx <= 0}>← Previous</button>
          <span>{idx + 1} / {SECTIONS.length}</span>
          <button className="btn btn-outline btn-sm" onClick={() => goto(1)} disabled={idx >= SECTIONS.length - 1}>Next →</button>
        </footer>
      </div>
    </div>
  );
}

function IdeaSection({ setActivePortal, close }) {
  return (
    <section className="judge-section">
      <span className="landing-eyebrow">THE IDEA IN 60 SECONDS</span>
      <h1>MediKiosk</h1>
      <p className="judge-lede">MediKiosk collects patient history before consultation, structures the information, processes existing medical documents, identifies potential priority signals, helps hospital staff route the case to the relevant specialist, and gives the doctor a verified clinical workspace.</p>
      <div className="judge-hero-line">
        Collect → Verify → Route → Consult → Remember
      </div>
      <p className="judge-note">AI assists. Hospital verifies. Doctor decides.</p>
      <button className="btn btn-primary" onClick={() => { setActivePortal("kiosk"); close(); }}>▶ Start Main SIH Demo</button>
    </section>
  );
}

function FlowSection() {
  const steps = [
    ["👤", "Patient"], ["🗣", "Input"], ["🧠", "Case Structuring"], ["📄", "Documents"],
    ["✓", "Patient Verification"], ["⚙", "Case Processing"], ["🏥", "Hospital Triage"],
    ["✓", "Approval"], ["👨‍⚕️", "Specialist"], ["🩺", "Consultation"], ["📚", "Verified History"],
  ];
  return (
    <section className="judge-section">
      <span className="landing-eyebrow">SYSTEM FLOW</span>
      <h2>One structured journey</h2>
      <div className="judge-flow-grid">
        {steps.map(([icon, label], i) => (
          <div className="judge-flow-step" key={label}>
            <span>{icon}</span><b>{label}</b>
            {i < steps.length - 1 && <em>↓</em>}
          </div>
        ))}
      </div>
    </section>
  );
}

function CaseSection({ cases, currentCase, inspectId, setInspectId }) {
  if (!cases.length) {
    return (
      <section className="judge-section">
        <span className="landing-eyebrow">CURRENT CASE</span>
        <p className="muted-line">No case in the system yet. Load a scenario from Demo Mode to see live evidence here.</p>
      </section>
    );
  }
  return (
    <section className="judge-section">
      <span className="landing-eyebrow">CURRENT CASE — LIVE STATE</span>
      <label className="war-room-select-label">Inspect case
        <select value={inspectId} onChange={(e) => setInspectId(e.target.value)}>
          <option value="">{currentCase ? `${currentCase.name} (${currentCase.id}) — most recent` : "Select a case"}</option>
          {cases.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.id})</option>)}
        </select>
      </label>
      {currentCase ? (
        <>
          <div className="judge-case-grid">
            <CaseField label="Patient" value={currentCase.name} />
            <CaseField label="Status" value={humanStatus(currentCase.status)} />
            <CaseField label="Priority" value={currentCase.priority || "NORMAL"} />
            <CaseField label="Department" value={currentCase.department || "General OPD"} />
            <CaseField label="Doctor" value={currentCase.assignedDoctor || currentCase.doctor || "Not yet assigned"} />
            <CaseField label="Documents" value={String((currentCase.documents || currentCase.docs || []).length)} />
            <CaseField label="Consultation" value={currentCase.consultation ? "Completed" : currentCase.status === "IN_CONSULTATION" ? "In progress" : "Pending"} />
          </div>
          <WhatHappened current={currentCase} />
          {currentCase.priority === "HIGH" && <WhyHighPriority current={currentCase} />}
          {currentCase.department && <WhyRouted current={currentCase} />}
        </>
      ) : <p className="muted-line">Evidence unavailable for this field.</p>}
    </section>
  );
}

function CaseField({ label, value }) {
  return <div className="judge-case-field"><span>{label}</span><b>{value ?? "Not provided"}</b></div>;
}

function humanStatus(status) {
  const map = {
    PENDING_ADMIN_APPROVAL: "Pending Review", NEEDS_CORRECTION: "Needs Correction",
    ASSIGNMENT_PENDING: "Assignment Pending", APPROVED: "Approved", ASSIGNED: "Assigned",
    IN_CONSULTATION: "In Consultation", CONSULTATION_COMPLETED: "Completed",
    WAITING_FOR_ARRIVAL: "Waiting for Arrival",
  };
  return map[status] || status || "Unknown";
}

// Only claims steps that the case's own recorded fields actually support —
// nothing here is invented for presentation purposes.
function WhatHappened({ current }) {
  const events = [];
  events.push("Patient provided symptoms");
  if (current.symptoms || current.complaint) events.push("Clinical history structured");
  if ((current.documents || current.docs || []).length > 0) events.push(`${(current.documents || current.docs).length} document(s) attached`);
  if (current.doctorVerified) events.push("Patient-provided details verified by clinician");
  if ((current.redFlags || []).length > 0) events.push("Safety screening flagged review-worthy symptoms");
  events.push("Case summary prepared");
  if (current.department) events.push(`${current.department} suggested / selected`);
  if (["ASSIGNMENT_PENDING", "ASSIGNED", "IN_CONSULTATION", "CONSULTATION_COMPLETED"].includes(current.status)) events.push("Hospital approved case");
  if (current.assignedDoctor || current.doctor) events.push(`Specialist assigned — ${current.assignedDoctor || current.doctor}`);
  if (current.status === "IN_CONSULTATION" || current.status === "CONSULTATION_COMPLETED") events.push("Doctor reviewed case");
  if (current.status === "CONSULTATION_COMPLETED") { events.push("Consultation completed"); events.push("Patient history updated"); }

  return (
    <div className="judge-evidence-card">
      <h3>WHAT MEDIKIOSK DID</h3>
      <ul>{events.map((e) => <li key={e}>✓ {e}</li>)}</ul>
    </div>
  );
}

function WhyHighPriority({ current }) {
  const reasons = current.redFlags || [];
  return (
    <div className="judge-evidence-card">
      <h3>WHY HIGH PRIORITY?</h3>
      {reasons.length ? (
        <>
          <p>Existing safety rules detected:</p>
          <ul>{reasons.map((r) => <li key={r}>✓ {r}</li>)}</ul>
        </>
      ) : <p className="muted-line">Evidence unavailable for this field.</p>}
      <p><b>Result:</b> 🔴 HIGH PRIORITY — Safety screening / triage signal, not a diagnosis.</p>
    </div>
  );
}

function WhyRouted({ current }) {
  return (
    <div className="judge-evidence-card">
      <h3>WHY {String(current.department || "").toUpperCase()}?</h3>
      <p><b>Case information:</b> {current.complaint || "Not provided"}{current.redFlags?.length ? ` · ${current.redFlags.join(", ")}` : ""}</p>
      <p><b>System suggestion:</b> {current.department}</p>
      <p><b>Decision:</b> Hospital staff approved / selected department. This is a routing suggestion, not a medical diagnosis.</p>
    </div>
  );
}

function HumanLoopSection() {
  return (
    <section className="judge-section">
      <span className="landing-eyebrow">HUMAN-IN-THE-LOOP</span>
      <h2>AI assists. Humans decide.</h2>
      <div className="judge-loop-grid">
        <div className="judge-loop-col">
          <b>🤖 SYSTEM ASSISTS</b>
          <ul><li>Collect</li><li>Structure</li><li>Summarize</li><li>Flag</li><li>Suggest</li></ul>
        </div>
        <em>↓</em>
        <div className="judge-loop-col">
          <b>🏥 HUMAN HOSPITAL REVIEW</b>
          <ul><li>Approve</li><li>Department</li><li>Specialist</li></ul>
        </div>
        <em>↓</em>
        <div className="judge-loop-col">
          <b>👨‍⚕️ DOCTOR</b>
          <ul><li>Verify</li><li>Assess</li><li>Diagnose</li><li>Prescribe</li><li>Complete</li></ul>
        </div>
      </div>
      <div className="judge-donts">
        <div>
          <b>AI DOES NOT:</b>
          <ul><li>✕ Make the final diagnosis</li><li>✕ Prescribe treatment</li><li>✕ Replace the doctor</li><li>✕ Automatically override hospital decisions</li></ul>
        </div>
        <div>
          <b>AI ASSISTS WITH:</b>
          <ul><li>✓ Information collection</li><li>✓ Structuring</li><li>✓ Summarization</li><li>✓ Safety signal highlighting</li><li>✓ Routing suggestion</li></ul>
        </div>
      </div>
      <p className="judge-note">Current implementation note: patient intake and structuring in this prototype run on deterministic, rule-based logic (no live AI model is currently wired in) — see "Trust &amp; Limits" for details.</p>
    </section>
  );
}

function PsSection() {
  return (
    <section className="judge-section">
      <span className="landing-eyebrow">PS26047 REQUIREMENT COVERAGE</span>
      <h2>What this prototype demonstrates</h2>
      <table className="judge-ps-table">
        <thead><tr><th>Requirement</th><th>Status</th></tr></thead>
        <tbody>{PS_ROWS.map(([req, status]) => <tr key={req}><td>{req}</td><td>{status}</td></tr>)}</tbody>
      </table>
      <p className="judge-note">✓ Implemented &nbsp; ◐ Prototype / Simulated &nbsp; ↗ Integration-ready</p>
    </section>
  );
}

function AyushSection({ currentCase }) {
  const isAyush = currentCase && isAyushCase(currentCase);
  return (
    <section className="judge-section">
      <span className="landing-eyebrow">🌿 AYUSH CASE-TAKING</span>
      <h2>Ayurvedic intake alongside General OPD</h2>
      <div className="judge-flow-grid compact">
        {["General complaint", "Ayurvedic assessment", "Structured Ayurvedic information", "Hospital routing", "Vaidya / Ayurvedic physician", "Physician verification"].map((s, i, arr) => (
          <div className="judge-flow-step" key={s}><span>🌿</span><b>{s}</b>{i < arr.length - 1 && <em>↓</em>}</div>
        ))}
      </div>
      {isAyush ? (
        <div className="judge-evidence-card">
          <h3>CURRENT CASE — AYURVEDIC DATA</h3>
          <p>{currentCase.name} · {currentCase.complaint}</p>
          <p className="muted-line">Ayurvedic assessment fields collected for physician review; no automated Prakriti/Vikriti diagnosis or treatment recommendation is generated.</p>
        </div>
      ) : <p className="muted-line">No Ayurveda case currently loaded. Load the Ayurveda demo scenario to see live evidence here.</p>}
    </section>
  );
}

function FhirSection({ currentCase }) {
  const bundle = currentCase ? generateFHIRBundle(currentCase) : null;
  return (
    <section className="judge-section">
      <span className="landing-eyebrow">FHIR / ABDM POSITIONING</span>
      <h2>FHIR-compatible prototype</h2>
      <div className="judge-flow-grid compact">
        <div className="judge-flow-step"><span>📋</span><b>Structured Clinical Case</b><em>↓</em></div>
        <div className="judge-flow-step"><span>🔗</span><b>FHIR R4 Representation</b><em>↓</em></div>
        <div className="judge-flow-step"><span>↗</span><b>Prototype Integration Layer</b></div>
      </div>
      <p className="judge-note">This is a FHIR R4 demo export generated from the case's own captured data — not a live ABDM sync, and not NHA-certified.</p>
      {bundle ? <pre className="war-room-json judge-fhir-preview">{JSON.stringify(bundle, null, 2)}</pre> : <p className="muted-line">Evidence unavailable — no case loaded.</p>}
    </section>
  );
}

function TrustSection() {
  return (
    <section className="judge-section">
      <span className="landing-eyebrow">TRUST &amp; LIMITS</span>
      <h2>What's real, what's a prototype</h2>
      <table className="judge-ps-table">
        <thead><tr><th>Area</th><th>Status</th></tr></thead>
        <tbody>
          <tr><td>Consent capture</td><td>✓ Implemented (demo flow)</td></tr>
          <tr><td>Role separation (Patient / Hospital / Doctor)</td><td>✓ Implemented</td></tr>
          <tr><td>Kiosk session reset between patients</td><td>✓ Implemented</td></tr>
          <tr><td>Source / audit trail on clinical fields</td><td>✓ Implemented</td></tr>
          <tr><td>Doctor verification before finalizing a record</td><td>✓ Implemented</td></tr>
          <tr><td>Live AI model for summarization</td><td>◐ Deterministic fallback only — see below</td></tr>
          <tr><td>ABDM / HIS connectivity</td><td>Prototype / simulator only</td></tr>
          <tr><td>Regulatory / NHA certification</td><td>Not claimed</td></tr>
        </tbody>
      </table>
      <p className="judge-note">No AI accuracy, OCR accuracy, or time-saved metrics are shown anywhere in this product — none of these are genuinely measured, so none are claimed. All counts shown elsewhere in the app (queue sizes, completed cases, etc.) are derived from real, current demo state.</p>
    </section>
  );
}
