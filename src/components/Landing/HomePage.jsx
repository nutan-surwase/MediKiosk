import { useRef } from "react";
import { useDemo } from "../../context/DemoContext.jsx";

// Step 1 — Unified user + hospital identity architecture.
// Homepage now has exactly 3 user types: PATIENT, ADMIN, DOCTOR.
// "Hospital" is not a separate role — it is an organization (hospitalId)
// that Admin and Doctor accounts belong to.
export default function HomePage({ onTriggerWarRoom, onSelect }) {
  const { setActivePortal } = useDemo();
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

  return (
    <main className="role-landing">
      <header className="landing-header">
        <div className="landing-brand">
          <span className="landing-logo" onClick={handleLogoClick}>✚</span>
          <div><h1>MEDIKIOSK</h1><p>Enterprise National Health Ecosystem &amp; Clinical Triage Platform</p></div>
        </div>
      </header>

      <section className="role-intro">
        <span className="landing-eyebrow">GET STARTED</span>
        <h2>Who are you signing in as?</h2>
        <p>One secure, structured platform for patient care, hospital administration and physician review.</p>
      </section>

      <section className="user-type-grid" aria-label="Select account type">
        <UserTypeCard
          icon="🧑‍🤝‍🧑"
          title="PATIENT"
          description="Kiosk check-in or online pre-registration for clinical intake."
          accent="blue"
          onLogin={() => onSelect("patient")}
          onRegister={() => onSelect("patient")}
        />
        <UserTypeCard
          icon="🏥"
          title="ADMIN"
          description="Hospital reception, triage queue and staff management."
          accent="violet"
          onLogin={() => onSelect("admin-login")}
          onRegister={() => onSelect("admin-register")}
        />
        <UserTypeCard
          icon="👨‍⚕️"
          title="DOCTOR"
          description="Physician review and assigned-case consultation workspace."
          accent="teal"
          onLogin={() => onSelect("doctor-login")}
          onRegister={() => onSelect("doctor-register")}
        />
      </section>

      <footer className="system-status">
        <span><i className="status-dot" /> Demo Environment: <strong>Active</strong></span>
        <span>Local Rule Evaluator: <strong>Operational</strong></span>
        <span>FHIR / HIS: <strong>Prototype Simulator</strong></span>
      </footer>
    </main>
  );
}

function UserTypeCard({ icon, title, description, accent, onLogin, onRegister }) {
  return (
    <div className={`user-type-card ${accent}`}>
      <div className="role-card-top"><span className="role-icon" aria-hidden="true">{icon}</span></div>
      <h3>{title}</h3>
      <p>{description}</p>
      <div className="user-type-actions">
        <button className="btn btn-primary btn-sm" onClick={onLogin}>Login</button>
        <button className="btn btn-outline btn-sm" onClick={onRegister}>Register</button>
      </div>
    </div>
  );
}
