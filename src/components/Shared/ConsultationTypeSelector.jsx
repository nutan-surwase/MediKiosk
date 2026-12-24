export default function ConsultationTypeSelector({ patientName = "Patient", onSelect, onBack, compact = false }) {
  return (
    <section className={`consultation-choice ${compact ? "consultation-choice-compact" : ""}`}>
      <div className="consultation-choice-head">
        <span className="landing-eyebrow">CARE TYPE</span>
        <h1>Choose your consultation</h1>
        <p>
          {patientName ? <><strong>{patientName}</strong>, choose the OPD you want to continue with.</> : "Choose the OPD you want to continue with."}
          <br />You can change this later only by returning to the consultation selection screen.
        </p>
      </div>
      <div className="consultation-choice-grid">
        <button type="button" className="consultation-choice-card general" onClick={() => onSelect("GENERAL")}>
          <span className="consultation-choice-icon">🏥</span>
          <div>
            <span className="consultation-choice-kicker">GENERAL OPD</span>
            <h2>General / Modern Medicine</h2>
            <p>Symptom questionnaire, red-flag triage, medical records and routine physician review.</p>
          </div>
          <span className="consultation-choice-arrow">→</span>
        </button>
        <button type="button" className="consultation-choice-card ayush" onClick={() => onSelect("AYURVEDA")}>
          <span className="consultation-choice-icon">🌿</span>
          <div>
            <span className="consultation-choice-kicker">AYUSH OPD</span>
            <h2>Ayurveda Consultation</h2>
            <p>Dashavidha, Ashtavidha, Trividha and lifestyle questions with structured Ayurvedic guidance.</p>
          </div>
          <span className="consultation-choice-arrow">→</span>
        </button>
      </div>
      {onBack && <button type="button" className="btn btn-ghost consultation-choice-back" onClick={onBack}>← Back</button>}
    </section>
  );
}
