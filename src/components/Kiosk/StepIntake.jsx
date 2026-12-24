// LEGACY / RESERVED — step of the old KioskFlow.jsx flow, which is not
// part of the primary patient/kiosk journey. KioskTerminal.jsx is the
// single active kiosk flow (see App.jsx). Preserved for a future step.
import { useState } from "react";
import { useDemo } from "../../context/DemoContext.jsx";

const CHIEF_OPTS = ["opt_chest", "opt_head", "opt_stomach", "opt_fever", "opt_skin", "opt_joint"];
const DURATION_OPTS = ["opt_today", "opt_2to3", "opt_week", "opt_morew"];
const HISTORY_OPTS = ["htn", "diabetes", "asthma", "noneOpt"];
const ALLERGY_OPTS = ["allergy_penicillin", "allergy_dust", "noneOpt"];

export default function StepIntake({ consultType, answers, setAnswers, onNext, onBack }) {
  const { pTr, selectedScenario } = useDemo();
  const [qIndex, setQIndex] = useState(0);
  const [listening, setListening] = useState(false);
  const [voiceState, setVoiceState] = useState("");

  const baseQuestions = [
    { key: "chief", label: "q_chief", opts: CHIEF_OPTS },
    { key: "duration", label: "q_duration", opts: DURATION_OPTS },
    { key: "breath", label: "q_breath", opts: ["yes", "no"] },
    { key: "sweat", label: "q_sweat", opts: ["yes", "no"] },
    { key: "history", label: "q_history", opts: HISTORY_OPTS, multi: true },
    { key: "allergy", label: "q_allergy", opts: ALLERGY_OPTS, multi: true },
  ];
  const chestQuestions = [
    { key: "onset", label: "When did this begin?", opts: ["Suddenly", "Gradually"] },
    { key: "severity", label: "How severe is the pain?", opts: ["Mild", "Moderate", "Severe"] },
    { key: "radiation", label: "Does pain spread to arm, jaw or back?", opts: ["Yes", "No"] },
  ];
  const ayushQuestions = [
    { key: "ahara", label: "How is your appetite (Ahara Shakti)?", opts: ["Good", "Variable", "Reduced"] },
    { key: "vihara", label: "Lifestyle and daily activity (Ahara-Vihara)?", opts: ["Regular", "Irregular"] },
  ];
  const questions = selectedScenario?.id === "chest" ? [...baseQuestions.slice(0, 2), ...chestQuestions, ...baseQuestions.slice(2)] : selectedScenario?.id === "joint" || consultType === "ayush" ? [...baseQuestions, ...ayushQuestions] : baseQuestions;

  const q = questions[qIndex];
  const isLast = qIndex === questions.length - 1;

  const select = (val) => {
    setAnswers((prev) => {
      if (q.multi) {
        const cur = prev[q.key] || [];
        if (val === "noneOpt") return { ...prev, [q.key]: ["noneOpt"] };
        const filtered = cur.filter((v) => v !== "noneOpt");
        const has = filtered.includes(val);
        return { ...prev, [q.key]: has ? filtered.filter((v) => v !== val) : [...filtered, val] };
      }
      return { ...prev, [q.key]: val };
    });
  };

  const goNext = () => {
    if (isLast) onNext();
    else setQIndex((i) => i + 1);
  };
  const goBack = () => {
    if (qIndex === 0) onBack();
    else setQIndex((i) => i - 1);
  };

  const simulateVoice = () => {
    setListening(true);
    setVoiceState("Listening…");
    setTimeout(() => {
      setVoiceState("Processing…");
      setTimeout(() => { setListening(false); if (!q.multi) select(q.opts[0]); setVoiceState(`Answer captured: ${q.opts[0]}. Please confirm.`); }, 450);
    }, 800);
  };

  const selected = answers[q.key];
  const canContinue = q.multi ? (selected && selected.length > 0) : !!selected;

  return (
    <div className="kiosk-screen scroll-fade" key={q.key}>
      {consultType === "ayush" && <span className="pill pill-marigold intake-ayush-tag">🌿 आयुष OPD</span>}
      <h2 className="kiosk-q">{pTr(q.label)}</h2>
      <p className="muted intake-hint">{pTr("speakOrType")}</p>

      <button className={"mic-btn" + (listening ? " listening" : "")} onClick={simulateVoice}>
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none">
          <rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor" />
          <path d="M5 11a7 7 0 0 0 14 0M12 18v3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
        <span>{listening ? pTr("listening") : pTr("micTap")}</span>
      </button>
      {voiceState && <div className="voice-transcript" role="status">{voiceState} <button className="btn-ghost btn-sm" onClick={() => setVoiceState("")}>Edit / use touch</button></div>}

      <div className="opt-grid">
        {q.opts.map((o) => {
          const isSel = q.multi ? (selected || []).includes(o) : selected === o;
          return (
            <button key={o} className={"opt-chip" + (isSel ? " active" : "")} onClick={() => select(o)}>
              {pTr(o)}
            </button>
          );
        })}
      </div>

      <div className="row kiosk-nav">
        <button className="btn-ghost btn-sm" onClick={goBack}>{pTr("backBtn")}</button>
        <span className="faint intake-progress">{qIndex + 1} / {questions.length}</span>
        <button className="btn btn-primary" onClick={goNext} disabled={!canContinue}>
          {pTr("continueBtn")}
        </button>
      </div>
    </div>
  );
}
