import { useDemo } from "../../context/DemoContext.jsx";

export default function Hero() {
  const { tr, setActivePortal } = useDemo();

  return (
    <section className="hero">
      <div className="container hero-grid">
        <div className="hero-copy scroll-fade">
          <div className="eyebrow-line">SIH 2026 · Patient Case-Taking Software</div>
          <h1 className="hero-title">Complete patient history before the doctor consultation.</h1>
          <p className="hero-sub">AI-assisted multilingual case taking, medical-document digitization and hospital triage in one reliable workflow.</p>

          <div className="row hero-ctas">
            <button className="btn btn-primary" onClick={() => setActivePortal("kiosk")}>
              Start patient kiosk
            </button>
            <a href="#portals" className="btn btn-outline">
              Explore services
            </a>
          </div>

          <div className="hero-note">Medikiosk supports care workflows; clinical decisions always remain with qualified healthcare professionals.</div>
        </div>

        <div className="hero-panel scroll-fade">
          <div className="hero-stats">
            <div className="hero-stat">
              <span className="hero-stat-n">8</span>
              <span className="hero-stat-l">Indian languages at the patient kiosk</span>
            </div>
            <div className="hero-stat">
              <span className="hero-stat-n">3</span>
              <span className="hero-stat-l">connected service roles</span>
            </div>
            <div className="hero-stat">
              <span className="hero-stat-n">1</span>
              <span className="hero-stat-l">clear patient journey</span>
            </div>
          </div>

          <div className="hero-flow-card">
            <div className="hero-flow-row">
              <span className="hero-flow-dot" style={{ background: "#0F3B35" }} />
              <span><b>01 Collect</b> · Patient shares information by touch or voice</span>
            </div>
            <div className="hero-flow-line" />
            <div className="hero-flow-row">
              <span className="hero-flow-dot" style={{ background: "#C1461D" }} />
              <span><b>02 Verify</b> · Information is structured with sources</span>
            </div>
            <div className="hero-flow-line" />
            <div className="hero-flow-row">
              <span className="hero-flow-dot" style={{ background: "#B67A12" }} />
              <span><b>03 Route</b> · Hospital team approves and assigns</span>
            </div>
            <div className="hero-flow-line" />
            <div className="hero-flow-row">
              <span className="hero-flow-dot" style={{ background: "#3F6B4C" }} />
              <span><b>04 Consult</b> · Doctor confirms the draft history</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
