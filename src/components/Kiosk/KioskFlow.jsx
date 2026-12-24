// LEGACY / RESERVED — not part of the primary patient/kiosk flow.
// KioskTerminal.jsx is the single active kiosk journey (see App.jsx).
// This component is preserved for a possible future step and is not
// currently wired to any live button in the app.
import { useState } from "react";
import { useDemo } from "../../context/DemoContext.jsx";
import { LANGS } from "../../i18n/dict.js";
import StepIntake from "./StepIntake.jsx";
import StepDocs from "./StepDocs.jsx";
import StepReview from "./StepReview.jsx";
import StepDone from "./StepDone.jsx";

const STEPS = ["Language", "Consent", "Consultation", "Identity", "Symptoms", "Documents", "Review", "Submitted"];

export default function KioskFlow() {
  const { pTr, patientLang, setPatientLang, setActivePortal, submitDemoCase, scenarios, scenarioId, setScenarioId } = useDemo();
  const [step, setStep] = useState(0);
  const [consultType, setConsultType] = useState(null);
  const [patientName, setPatientName] = useState("Imran Sheikh");
  const [patientAge, setPatientAge] = useState("46");
  const [answers, setAnswers] = useState({});
  const [docs, setDocs] = useState([]);

  const next = () => setStep((s) => Math.min(s + 1, STEPS.length - 1));
  const back = () => setStep((s) => Math.max(s - 1, 0));

  const handleSubmit = () => {
    submitDemoCase({ name: patientName, age: patientAge, docs, answers, consultType });
    next();
  };

  return (
    <div className="kiosk-wrap">
        <div className="kiosk-topbar">
        <button className="btn-ghost btn-sm" onClick={() => setActivePortal(null)}>
          ‹ Back to Medikiosk home
        </button>
        <div className="kiosk-stepper" aria-hidden="true">
          {STEPS.map((s, i) => (
            <span key={s} className={"kiosk-dot" + (i === step ? " active" : i < step ? " done" : "")} />
          ))}
        </div>
        <span className="kiosk-step-label">{STEPS[step]}</span>
      </div>

      <div className="kiosk-stage">
        <div className="demo-scenario-bar" aria-label="Clinical profile selector">
          <span className="demo-mode-label">CLINICAL PROFILE</span>
          <select value={scenarioId} onChange={(e) => setScenarioId(e.target.value)}>
            {scenarios.map((s) => <option key={s.id} value={s.id}>{s.icon} {s.label} — {s.department}</option>)}
          </select>
        </div>
        <div className="kiosk-progress" aria-label="Patient flow progress">
          {["1 Identity", "2 Symptoms", "3 History", "4 Documents", "5 Review"].map((label, index) => <span key={label} className={step >= index + 3 ? "done" : step === index + 2 ? "active" : ""}>{label}</span>)}
        </div>
        {step === 0 && (
          <div className="kiosk-screen scroll-fade">
            <h2 className="kiosk-q">{pTr("chooseLangPrompt")}</h2>
            <div className="lang-grid">
              {LANGS.map((l) => (
                <button
                  key={l.code}
                  className={"lang-tile" + (patientLang === l.code ? " active" : "")}
                  onClick={() => { setPatientLang(l.code); next(); }}
                >
                  {l.native}
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 1 && <ConsentStep onNext={next} onBack={back} />}

        {step === 2 && (
          <div className="kiosk-screen scroll-fade">
            <h2 className="kiosk-q">{pTr("consultPrompt")}</h2>
            <div className="consult-grid">
              <button className="consult-card" onClick={() => { setConsultType("general"); next(); }}>
                <span className="consult-emoji">🏥</span>
                <strong>{pTr("consultGeneral")}</strong>
                <span className="muted">{pTr("consultGeneralD")}</span>
              </button>
              <button className="consult-card consult-ayush" onClick={() => { setConsultType("ayush"); next(); }}>
                <span className="consult-emoji">🌿</span>
                <strong>{pTr("consultAyush")}</strong>
                <span className="muted">{pTr("consultAyushD")}</span>
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="kiosk-screen scroll-fade">
            <h2 className="kiosk-q">{pTr("idPrompt")}</h2>
            <div className="id-form panel">
              <div className="id-field">
                <label>{pTr("patientNameLbl")}</label>
                <input value={patientName} onChange={(e) => setPatientName(e.target.value)} />
              </div>
              <div className="id-field">
                <label>{pTr("patientAgeLbl")}</label>
                <input value={patientAge} onChange={(e) => setPatientAge(e.target.value)} inputMode="numeric" />
              </div>
              <div className="id-actions">
                <button className="btn btn-outline btn-block">{pTr("idAbha")}</button>
                <button className="btn btn-ghost btn-block" onClick={next}>{pTr("idNew")}</button>
              </div>
            </div>
            <div className="row kiosk-nav">
              <button className="btn-ghost btn-sm" onClick={back}>{pTr("backBtn")}</button>
              <button className="btn btn-primary" onClick={next}>{pTr("continueBtn")}</button>
            </div>
          </div>
        )}

        {step === 4 && (
          <StepIntake
            consultType={consultType}
            answers={answers}
            setAnswers={setAnswers}
            onNext={next}
            onBack={back}
          />
        )}

        {step === 5 && (
          <StepDocs docs={docs} setDocs={setDocs} onNext={next} onBack={back} />
        )}

        {step === 6 && (
          <StepReview
            patientName={patientName}
            patientAge={patientAge}
            consultType={consultType}
            answers={answers}
            docs={docs}
            onBack={back}
            onSubmit={handleSubmit}
          />
        )}

        {step === 7 && <StepDone onRestart={() => { setActivePortal(null); }} />}
      </div>
    </div>
  );
}

function ConsentStep({ onNext, onBack }) {
  const [accepted, setAccepted] = useState(false);
  return <div className="kiosk-screen scroll-fade"><span className="eyebrow-line">Consent workflow</span><h2 className="kiosk-q">Before we begin</h2><div className="panel consent-panel"><strong>What we collect</strong><p>Symptoms, health history, optional documents and voice responses.</p><strong>Why we collect it</strong><p>To prepare a structured draft for hospital and clinician review.</p><strong>Who receives it</strong><p>Only the hospital triage and assigned clinician screens in this session.</p><label className="consent-check"><input type="checkbox" checked={accepted} onChange={(event) => setAccepted(event.target.checked)} /> I understand and consent to this workflow.</label></div><div className="row kiosk-nav"><button className="btn-ghost btn-sm" onClick={onBack}>Back</button><button className="btn btn-primary" disabled={!accepted} onClick={onNext}>Continue</button></div></div>;
}
