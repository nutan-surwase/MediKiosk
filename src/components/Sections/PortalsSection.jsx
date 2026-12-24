import { useDemo } from "../../context/DemoContext.jsx";

const PORTALS = [
  { key: "kiosk", titleKey: "portalKioskT", descKey: "portalKioskD", icon: "🧑‍🦱" },
  { key: "triage", titleKey: "portalTriageT", descKey: "portalTriageD", icon: "🏥" },
  { key: "doctor", titleKey: "portalDoctorT", descKey: "portalDoctorD", icon: "🩺" },
];

export default function PortalsSection() {
  const { tr, setActivePortal, caseStatus } = useDemo();

  return (
    <section id="portals" className="section portals-section">
      <div className="container">
        <div className="eyebrow-line">Choose your service</div>
        <h2 className="section-title">What do you need to do today?</h2>

        <div className="portals-grid">
          {PORTALS.map((p, i) => (
            <button key={p.key} className="portal-card" onClick={() => setActivePortal(p.key)}>
              <div className="portal-card-top">
                <span className="portal-num">{String(i + 1).padStart(2, "0")}</span>
                <span className="portal-icon">{p.icon}</span>
              </div>
              <h3 className="portal-title">{tr(p.titleKey)}</h3>
              <p className="portal-desc">{tr(p.descKey)}</p>
              <span className="portal-open">
                {tr("openPortal")} <span aria-hidden="true">›</span>
              </span>
            </button>
          ))}
        </div>

        {caseStatus !== "none" && (
          <div className="demo-status-strip">
            <span className="pill pill-marigold">
              {caseStatus === "submitted" && "केस जमा हुआ · Case submitted"}
              {caseStatus === "approved" && "केस स्वीकृत · Case approved by hospital"}
              {caseStatus === "assigned" && "विशेषज्ञ नियुक्त · Specialist assigned"}
              {caseStatus === "confirmed" && "केस सत्यापित · Case verified by doctor"}
            </span>
          </div>
        )}
      </div>
    </section>
  );
}
