import { useDemo } from "../../context/DemoContext.jsx";
import PatientAutoRead from "../Shared/PatientAutoRead.jsx";

// Patient login/register already lives inside KioskTerminal (in-person) and
// MobilePortal (online). This gate just lets the patient pick which channel
// they're using; it does not duplicate any identity logic.
export default function PatientGate({ onBack }) {
  const { setActivePortal, patientLang } = useDemo();
  return (
    <PatientAutoRead lang={patientLang} screenKey="patient-access-options" scope="choices">
    <section className="terminal">
      <header className="terminal-header">
        <div><strong>MEDIKIOSK</strong><span>— Patient Access</span></div>
        <button className="btn btn-outline btn-sm" onClick={onBack}>← Home</button>
      </header>
      <div className="terminal-landing">
        <div>
          <span className="landing-eyebrow">PATIENT</span>
          <h1>How would you like to check in?</h1>
          <p>Choose in-person check-in, online pre-registration, or book diagnostic tests such as blood tests and X-rays.</p>
        </div>
        <div className="entry-grid">
          <button className="entry-card" onClick={() => setActivePortal("kiosk")}>
            <b>🖥 KIOSK MODE</b>
            <strong>I'm at the hospital</strong>
            <span>Use the in-person kiosk terminal to register or log in, then choose your OPD.</span>
          </button>
          <button className="entry-card" onClick={() => setActivePortal("mobile")}>
            <b>📱 ONLINE / MOBILE</b>
            <strong>I'm pre-registering from home</strong>
            <span>Register or log in online, choose your OPD, and complete pre-registration before arriving.</span>
          </button>
          <button className="entry-card" onClick={() => setActivePortal("tests")}>
            <b>🧪 DIAGNOSTIC SERVICES</b>
            <strong>Do Tests</strong>
            <span>Choose blood tests, X-rays, scans, urine tests and basic checks, then reserve a demo time slot and download a booking PDF.</span>
          </button>
        </div>
      </div>
    </section>
    </PatientAutoRead>
  );
}
