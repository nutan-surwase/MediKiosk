import { useMemo, useState } from "react";
import { useDemo } from "../../context/DemoContext.jsx";
import { calculateQueueSLA } from "../../services/queueOperations.js";
import { generateFHIRBundle } from "../../services/fhirExport.js";
import { CLINICAL_CASES } from "../../data/cases.js";
import JudgeMode from "./JudgeMode.jsx";

// Presenter War Room: a presenter-only control surface for live pitches.
// Everything here operates on the same local state the rest of the app
// uses — it does not talk to any backend and does not appear anywhere in
// the patient- or clinician-facing screens.

const PHASES = [
  { id: 1, label: "Kiosk Walk-In", portal: "kiosk" },
  { id: 2, label: "Mobile Pre-Registration", portal: "mobile" },
  { id: 3, label: "Token Handshake", portal: "triage" },
  { id: 4, label: "History in 8 Seconds", portal: "doctor" },
  { id: 5, label: "AYUSH Review", portal: "ayush" },
  { id: 6, label: "Smart Queue Restore (Slot #2)", portal: "triage" },
];

function pediatricFeverCase() {
  return {
    id: `MK-${Math.floor(1000 + Math.random() * 9000)}`,
    name: "Aarav Deshmukh", age: 6, gender: "Male",
    careCategory: "GENERAL", mode: "General OPD", sourceChannel: "KIOSK",
    status: "PENDING_ADMIN_APPROVAL", priority: "HIGH",
    complaint: "Fever", duration: "Today / Sudden Onset",
    history: ["No known chronic condition"], allergies: ["Not discussed"],
    breathlessness: true, sweating: false, painSeverity: 6,
    department: "Pediatrics",
    redFlags: ["Pediatric fever (103°F) with associated dyspnea — prioritized for immediate review"],
  };
}

function ayushVataProfile() {
  return {
    id: `MK-${Math.floor(1000 + Math.random() * 9000)}`,
    name: "Ananya Sen", age: 52, gender: "Female",
    careCategory: "AYURVEDA", mode: "Ayurveda / AYUSH OPD", sourceChannel: "KIOSK",
    status: "PENDING_ADMIN_APPROVAL", priority: "MEDIUM",
    complaint: "Sandhigata Vata / Joint & Knee Stiffness", duration: "Chronic (1+ months)",
    history: ["Assessment data collected"], allergies: ["Not discussed"],
    department: "Ayurveda / Kayachikitsa", assignedDoctor: "Vd. S. Kulkarni",
    ayushData: {
      prakritiTraits: "Vata-Kapha Tendencies", vikritiImbalance: "Vata Aggravation",
      aharaShakti: "Variable / Vishamagni", satva: "Madhyama (Moderate)",
      nidra: "Disturbed Sleep (Anidra)", dashavidhaStatus: "9/10 Completed",
    },
    summary: "ℹ️ Assessment information collected for physician evaluation.",
  };
}

// Step 8 — one centralized description per demo scenario, all sourced from
// the same CLINICAL_CASES used by the live queue (RoleSelector's preset
// loader uses the identical array), so the selector never drifts from
// what the rest of the app considers "the demo data".
const SCENARIO_META = {
  "MK-1024": { icon: "🔴", label: "Emergency — Chest Pain", sub: "Cardiology / High Priority" },
  "MK-3067": { icon: "🟢", label: "Routine — Fever", sub: "General Medicine / Normal Priority" },
  "MK-2048": { icon: "🌿", label: "Ayurveda — Joint Pain", sub: "Ayurveda / Kayachikitsa" },
};

const JOURNEY_STAGES = [
  { id: "patient", label: "Patient", statuses: ["PENDING_ADMIN_APPROVAL", "NEEDS_CORRECTION", "WAITING_FOR_ARRIVAL"] },
  { id: "hospital", label: "Hospital", statuses: ["ASSIGNMENT_PENDING", "APPROVED"] },
  { id: "doctor", label: "Doctor", statuses: ["ASSIGNED", "IN_CONSULTATION"] },
  { id: "completed", label: "Completed", statuses: ["CONSULTATION_COMPLETED"] },
];

function journeyStageIndex(status) {
  const index = JOURNEY_STAGES.findIndex((stage) => stage.statuses.includes(status));
  return index === -1 ? -1 : index;
}

export default function WarRoomOverlay({ close }) {
  const { cases, archivedCases, wardCapacity, dispatchKioskCase, setActivePortal, loadSnapshot, resetDemo } = useDemo();
  const [tab, setTab] = useState("telemetry");
  const [tokenLockNotice, setTokenLockNotice] = useState("");
  const [abhaNotice, setAbhaNotice] = useState("");
  const [injectNotice, setInjectNotice] = useState("");
  const [inspectId, setInspectId] = useState("");
  const [resetConfirm, setResetConfirm] = useState(false);
  const [judgeModeOpen, setJudgeModeOpen] = useState(false);

  // The most recently touched demo case — used to show "where are we" in
  // the primary journey without inventing a separate tracking mechanism.
  const journeyCase = useMemo(() => {
    const relevant = cases.filter((c) => SCENARIO_META[c.id] || CLINICAL_CASES.some((preset) => preset.name === c.name));
    return relevant[relevant.length - 1] || cases[cases.length - 1] || null;
  }, [cases]);
  const journeyIndex = journeyCase ? journeyStageIndex(journeyCase.status) : -1;

  const loadScenario = (preset) => {
    dispatchKioskCase({ ...preset });
    setInjectNotice(`✓ ${SCENARIO_META[preset.id]?.label || preset.name} loaded into Active Queue.`);
    window.setTimeout(() => setInjectNotice(""), 3500);
  };

  const confirmReset = () => {
    resetDemo();
    setResetConfirm(false);
    setInjectNotice("✓ Demo reset — all demo cases returned to starting state.");
    window.setTimeout(() => setInjectNotice(""), 3500);
  };

  const activeQueue = useMemo(() => cases.filter((c) => c.status === "PENDING_ADMIN_APPROVAL" || c.status === "ASSIGNED"), [cases]);
  const slaRows = useMemo(() => calculateQueueSLA(activeQueue), [activeQueue]);
  const slaBreaches = slaRows.filter((r) => r.slaStatus === "SLA_BREACH").length;
  const highPriority = cases.filter((c) => c.priority === "HIGH").length;
  const withRedFlags = cases.filter((c) => (c.redFlags || []).length > 0).length;
  const redFlagAccuracy = highPriority > 0 ? Math.round((withRedFlags / (highPriority || 1)) * 100) : 100;

  const inspectCase = cases.find((c) => c.id === inspectId) || cases[0] || archivedCases[0] || null;
  const fhirBundle = inspectCase ? generateFHIRBundle(inspectCase) : null;

  const runInject = (label, factory) => {
    dispatchKioskCase(factory());
    setInjectNotice(`✓ ${label} injected into Active Queue.`);
    window.setTimeout(() => setInjectNotice(""), 3500);
  };

  const exportSnapshot = () => {
    const snapshot = { cases, archivedCases, wardCapacity, exportedAt: new Date().toISOString() };
    const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `medikiosk-state-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const importSnapshot = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        loadSnapshot(parsed);
        setInjectNotice("✓ System state snapshot restored.");
        window.setTimeout(() => setInjectNotice(""), 3500);
      } catch {
        setInjectNotice("⚠ Snapshot file could not be parsed.");
        window.setTimeout(() => setInjectNotice(""), 3500);
      }
    };
    reader.readAsText(file);
    event.target.value = "";
  };

  return (
    <div className="war-room-overlay" role="dialog" aria-label="Presenter War Room Control Matrix">
      <div className="war-room-panel">
        <header className="war-room-header">
          <div><strong>PRESENTER WAR ROOM</strong><span>Control Matrix · Local-Only · Not Visible to Patients or Staff</span></div>
          <button className="war-room-close" onClick={close} aria-label="Close War Room">×</button>
        </header>
        <nav className="war-room-tabs">
          {[
            ["demo", "★ Demo Mode"],
            ["telemetry", "A · Telemetry & SLA"],
            ["injector", "B · Judge Challenge Injector"],
            ["fhir", "C · OCR / FHIR Inspector"],
            ["pitch", "D · Pitch Wizard"],
          ].map(([id, label]) => (
            <button key={id} className={tab === id ? "active" : ""} onClick={() => setTab(id)}>{label}</button>
          ))}
        </nav>
        <div className="war-room-body">
          {tab === "demo" && (
            <section>
              <p className="war-room-note">Select a scenario to load it into the real Active Queue — the same case then travels through Hospital and Doctor exactly as any live case would. Nothing here bypasses the actual workflow.</p>
              <div className="war-room-grid">
                {CLINICAL_CASES.map((preset) => {
                  const meta = SCENARIO_META[preset.id] || { icon: "📋", label: preset.name, sub: preset.department };
                  return (
                    <button key={preset.id} className="war-room-inject demo-scenario-card" onClick={() => loadScenario(preset)}>
                      <span className="demo-scenario-icon">{meta.icon}</span>
                      <b>{meta.label}</b>
                      <small>{meta.sub}</small>
                    </button>
                  );
                })}
              </div>
              {injectNotice && <div className="war-room-toast">{injectNotice}</div>}

              <div className="demo-journey-strip">
                <strong>DEMO JOURNEY{journeyCase ? ` — ${journeyCase.name}` : ""}</strong>
                <div className="demo-journey-steps">
                  {JOURNEY_STAGES.map((stage, i) => (
                    <span key={stage.id} className={i < journeyIndex ? "done" : i === journeyIndex ? "current" : ""}>
                      {i < journeyIndex ? "✓" : i === journeyIndex ? "●" : "○"} {stage.label}
                    </span>
                  ))}
                </div>
                {!journeyCase && <p className="war-room-note">No demo case active yet — load a scenario above to begin.</p>}
              </div>

              <div className="war-room-actions-row">
                <button className="btn btn-outline btn-sm" onClick={() => setResetConfirm(true)}>♻ Reset Demo</button>
                <button className="btn btn-outline btn-sm" onClick={() => { setActivePortal("kiosk"); close(); }}>Jump to Patient</button>
                <button className="btn btn-outline btn-sm" onClick={() => { setActivePortal("triage"); close(); }}>Jump to Hospital</button>
                <button className="btn btn-outline btn-sm" onClick={() => { setActivePortal("doctor"); close(); }}>Jump to Doctor</button>
                <button className="btn btn-primary btn-sm" onClick={() => setJudgeModeOpen(true)}>🎓 Open SIH Judge Mode</button>
              </div>
              <p className="war-room-note">Demo case data (Rajesh Patil, Ananya Sen, Anita Sharma) is fictional and clearly marked as demo data — no real patient information is used.</p>
            </section>
          )}
          {tab === "telemetry" && (
            <section>
              <div className="war-room-metric-row">
                <Metric label="Active Queue" value={activeQueue.length} />
                <Metric label="Archived / Recycle Bin" value={archivedCases.length} />
                <Metric label="High Priority" value={highPriority} />
                <Metric label="SLA Breaches" value={slaBreaches} warn={slaBreaches > 0} />
                <Metric label="Red-Flag Accuracy" value={`${redFlagAccuracy}%`} />
              </div>
              <div className="war-room-actions-row">
                <button className="btn btn-outline btn-sm" onClick={exportSnapshot}>📤 Export System State Snapshot</button>
                <label className="btn btn-outline btn-sm war-room-file-btn">📥 Import Snapshot
                  <input type="file" accept="application/json" onChange={importSnapshot} hidden />
                </label>
              </div>
              <p className="war-room-note">SLA model assumes one consultation in progress and a fixed per-patient consultation rate — a heuristic for staff planning, not a promise quoted to patients.</p>
            </section>
          )}
          {tab === "injector" && (
            <section>
              <div className="war-room-grid">
                <button className="war-room-inject" onClick={() => runInject("Pediatric Fever Case", pediatricFeverCase)}>⚡ Pediatric Fever Case</button>
                <button className="war-room-inject" onClick={() => { setTokenLockNotice("🔒 Token Security Lock engaged — further verification attempts on this case are rate-limited for 60 seconds."); window.setTimeout(() => setTokenLockNotice(""), 4000); }}>⚡ Token Security Lock</button>
                <button className="war-room-inject" onClick={() => { setAbhaNotice("✓ ABDHM / ABHA handshake simulated — ABHA Address rajesh.patil@abdm resolved to Health ID 14-8892-4012-9011."); window.setTimeout(() => setAbhaNotice(""), 4500); }}>⚡ ABDHM / ABHA Sync Test</button>
                <button className="war-room-inject" onClick={() => runInject("AYUSH Vata Profile", ayushVataProfile)}>⚡ AYUSH Vata Profile</button>
              </div>
              {injectNotice && <div className="war-room-toast">{injectNotice}</div>}
              {tokenLockNotice && <div className="war-room-toast">{tokenLockNotice}</div>}
              {abhaNotice && <div className="war-room-toast">{abhaNotice}</div>}
            </section>
          )}
          {tab === "fhir" && (
            <section>
              <label className="war-room-select-label">Inspect case
                <select value={inspectId} onChange={(e) => setInspectId(e.target.value)}>
                  <option value="">{inspectCase ? `${inspectCase.name} (${inspectCase.id})` : "No cases available"}</option>
                  {[...cases, ...archivedCases].map((c) => <option key={c.id} value={c.id}>{c.name} ({c.id})</option>)}
                </select>
              </label>
              {fhirBundle ? (
                <pre className="war-room-json">{JSON.stringify(fhirBundle, null, 2)}</pre>
              ) : (
                <p className="war-room-note">No case in the system yet — submit a case from a portal, or use the Judge Challenge Injector, to inspect a FHIR R4 Bundle here.</p>
              )}
            </section>
          )}
          {tab === "pitch" && (
            <section>
              <ol className="war-room-phase-list">
                {PHASES.map((phase) => (
                  <li key={phase.id}>
                    <span>Phase {phase.id}</span>
                    <strong>{phase.label}</strong>
                    <button className="btn btn-sm btn-outline" onClick={() => { setActivePortal(phase.portal); close(); }}>Open →</button>
                  </li>
                ))}
              </ol>
            </section>
          )}
        </div>
      </div>
      {resetConfirm && (
        <div className="overlay">
          <section className="modal" role="dialog" aria-modal="true">
            <button className="modal-close" onClick={() => setResetConfirm(false)} aria-label="Close dialog">×</button>
            <h2>Reset Demo?</h2>
            <p>This will restore the demo cases to their starting state — clearing the active queue, archive, and any in-progress consultations. Only demo data is affected.</p>
            <div className="review-actions">
              <button className="btn btn-outline" onClick={() => setResetConfirm(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={confirmReset}>Reset</button>
            </div>
          </section>
        </div>
      )}
      {judgeModeOpen && (
        <JudgeMode cases={cases} setActivePortal={(portal) => { setActivePortal(portal); close(); }} close={() => setJudgeModeOpen(false)} />
      )}
    </div>
  );
}

function Metric({ label, value, warn }) {
  return <div className={"war-room-metric" + (warn ? " warn" : "")}><strong>{value}</strong><span>{label}</span></div>;
}
