import { useMemo, useRef, useState } from "react";
import { useDemo } from "../../context/DemoContext.jsx";
import { CLINICAL_CASES } from "../../data/cases.js";

const roles = [
  { id: "kiosk", icon: "🖥", title: "KIOSK MODE", description: "Hospital Intake Kiosk for physically present patients", tag: "Direct Active Queue", accent: "blue" },
  { id: "mobile", icon: "📱", title: "PATIENT MOBILE", description: "Pre-registration & symptom intake from home", tag: "Generates Arrival Token", accent: "cyan" },
  { id: "triage", icon: "🏥", title: "HOSPITAL ADMIN", description: "Queue management, token verification & triage approval", tag: "Unified Active Queue", accent: "violet" },
  { id: "doctor", icon: "👨‍⚕️", title: "DOCTOR DASHBOARD", description: "Physician review & ‘History in 8 Seconds’ clinical summary", tag: "Assigned Cases Only", accent: "teal" },
];

export default function RoleSelector({ onTriggerWarRoom }) {
  const { setActivePortal, caseData, caseStatus, loadClinicalCase, resetDemo } = useDemo();
  const [preset, setPreset] = useState("");
  const [notice, setNotice] = useState("");
  const logoClicks = useRef({ count: 0, timer: null });
  const handleLogoClick = () => {
    if (!onTriggerWarRoom) return;
    logoClicks.current.count += 1;
    clearTimeout(logoClicks.current.timer);
    if (logoClicks.current.count >= 3) {
      logoClicks.current.count = 0;
      onTriggerWarRoom();
      return;
    }
    logoClicks.current.timer = setTimeout(() => { logoClicks.current.count = 0; }, 600);
  };
  const activeCases = useMemo(() => (caseData && caseStatus !== "none" ? 1 : 0), [caseData, caseStatus]);
  const changePreset = (value) => {
    setPreset(value);
    if (!value) { resetDemo(); setNotice("Clinical profile cleared."); return; }
    const profile = CLINICAL_CASES.find((item) => item.id === value);
    if (!profile) return;
    loadClinicalCase(profile);
    setNotice(`Clinical Profile Loaded: ${profile.name} (ID: ${profile.id})`);
    window.setTimeout(() => setNotice(""), 4000);
  };
  return <main className="role-landing">
    <header className="landing-header">
      <div className="landing-brand"><span className="landing-logo" onClick={handleLogoClick}>✚</span><div><h1>MEDIKIOSK</h1><p>Enterprise National Health Ecosystem &amp; Clinical Triage Platform</p></div></div>
      <label className="preset-control"><span>⚡ LOAD CLINICAL PRESET</span><select value={preset} onChange={(event) => changePreset(event.target.value)} aria-label="Load clinical preset"><option value="">Live workspace — no profile loaded</option>{CLINICAL_CASES.map((profile) => <option value={profile.id} key={profile.id}>{profile.name} · {profile.complaint} · {profile.priority}</option>)}</select></label>
    </header>
    <section className="role-intro"><span className="landing-eyebrow">CARE WORKFLOW ACCESS</span><h2>Select your workspace</h2><p>One secure, structured flow for patient intake, human triage and physician review.</p></section>
    <section className="role-grid" aria-label="Select a role">{roles.map((role) => <button className={`role-card ${role.accent}`} key={role.id} onClick={() => setActivePortal(role.id)}><div className="role-card-top"><span className="role-icon" aria-hidden="true">{role.icon}</span><span className="role-arrow">→</span></div><h3>{role.title}</h3><p>{role.description}</p><span className="role-tag">{role.tag}</span></button>)}</section>
    {notice && <div className="clinical-toast" role="status">✓ {notice}</div>}
    <footer className="system-status"><span><i className="status-dot" /> Telemetry Node: <strong>Active</strong></span><span>Local Rule Evaluator: <strong>Operational</strong> <em>(0ms Latency)</em></span><span>ABDHM Gateway: <strong>Synced</strong></span><span>Active Queue Count: <strong>{activeCases}</strong></span></footer>
  </main>;
}
