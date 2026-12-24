import { useEffect, useMemo, useState } from "react";
import {
  startInterview,
  getNextQuestion,
  answerQuestion,
  goBack,
  isComplete,
  getProgress,
  toIntakeFields,
  getComplaintLabel,
  getComplaintIcon,
  COMMON_COMPLAINT_OPTIONS,
  startAyushInterview,
} from "../../services/questionEngine.js";
import { matchComplaint } from "../../services/intentMatcher.js";
import VoiceQuestion from "./VoiceQuestion.jsx";

const ENTRY_TEXT = {
  en: { question: "What is your main health concern?", unrecognized: "I couldn't identify the main concern. Please choose from the common complaints.", preparing: "Preparing the AYUSH assessment…" },
  hi: { question: "आपकी मुख्य स्वास्थ्य समस्या क्या है?", unrecognized: "मुख्य समस्या पहचान नहीं पाया। कृपया सामान्य शिकायतों में से चुनें।", preparing: "AYUSH मूल्यांकन तैयार हो रहा है…" },
  mr: { question: "तुमची मुख्य आरोग्य समस्या काय आहे?", unrecognized: "मुख्य समस्या ओळखता आली नाही. कृपया सामान्य तक्रारींमधून निवडा.", preparing: "AYUSH मूल्यांकन तयार होत आहे…" },
};

// ---------------------------------------------------------------------------
// STEP 3 — Shared adaptive question flow UI.
//
// ONE component used by both Kiosk and Online Patient modes to drive the
// data-driven question engine. Kiosk and Online pass their own className/
// density via `dense` but share identical question logic, entry methods
// (common complaint buttons + free text), branching, back-navigation and
// completion handling.
// ---------------------------------------------------------------------------
export default function QuestionEngineFlow({ lang = "en", dense = false, consultationType = "GENERAL", onComplete }) {
  const [complaintId, setComplaintId] = useState(null);
  const [state, setState] = useState(null);
  const [unrecognized, setUnrecognized] = useState(false);

  const currentQuestion = useMemo(
    () => (state ? getNextQuestion(state, lang) : null),
    [state, lang]
  );
  const progress = useMemo(() => (state ? getProgress(state) : null), [state]);
  const complete = useMemo(() => (state ? isComplete(state) : false), [state]);

  const beginComplaint = (id) => {
    const initialState = startInterview(id);
    if (!initialState) return;
    setComplaintId(id);
    setState(initialState);
    setUnrecognized(false);
  };

  const beginAyush = () => {
    const initialState = startAyushInterview();
    if (!initialState) return;
    setComplaintId("ayurveda_assessment");
    setState(initialState);
    setUnrecognized(false);
  };
  useEffect(() => {
    if (consultationType === "AYURVEDA" && !state && !complaintId) beginAyush();
  }, [consultationType, state, complaintId]);

  const handleAnswer = (value) => {
    if (!state || !currentQuestion) return;
    setState((current) => answerQuestion(current, currentQuestion.id, value, lang));
  };

  const handleBack = () => {
    if (!state) return;
    if (Object.keys(state.answers).length === 0) {
      // No answers yet on this complaint — go back to complaint selection.
      setComplaintId(null);
      setState(null);
      return;
    }
    setState((current) => goBack(current));
  };

  const handleFinish = () => {
    if (!state || !onComplete) return;
    const intakeFields = toIntakeFields(state, lang);
    onComplete({ complaintId, intakeFields });
  };

  // ---- Entry: complaint selection / free text ----------------------------
  if (!complaintId) {
    if (consultationType === "AYURVEDA") return <div className="qe-entry"><p className="muted-line">{(ENTRY_TEXT[lang] || ENTRY_TEXT.en).preparing}</p></div>;
    const T = ENTRY_TEXT[lang] || ENTRY_TEXT.en;
    const entryQuestion = {
      id: "entry_main_concern",
      type: "single_choice",
      required: true,
      text: T.question,
      options: COMMON_COMPLAINT_OPTIONS.map((id) => ({
        id,
        label: `${getComplaintIcon(id)} ${getComplaintLabel(id, lang)}`,
        spoken: getComplaintLabel(id, lang),
      })),
    };
    // A tapped / spoken common complaint arrives as its id; anything else is
    // free text that goes through the intent matcher.
    const handleEntryAnswer = (value) => {
      if (COMMON_COMPLAINT_OPTIONS.includes(value)) return beginComplaint(value);
      const match = matchComplaint(String(value || ""));
      if (match) beginComplaint(match.complaintId);
      else setUnrecognized(true);
    };
    return (
      <div className={dense ? "qe-entry qe-entry-dense" : "qe-entry"}>
        <VoiceQuestion
          key={`entry-${lang}`}
          question={entryQuestion}
          lang={lang}
          onAnswer={handleEntryAnswer}
          wrapperClass="terminal-question qe-entry-question"
          extraTop={unrecognized ? <p className="qe-unrecognized">{T.unrecognized}</p> : null}
        />
      </div>
    );
  }

  // ---- Interview complete --------------------------------------------------
  if (complete && !currentQuestion) {
    return (
      <div className="qe-complete">
        <p className="qe-complete-summary">
          Clinical interview complete for <strong>{getComplaintLabel(complaintId, lang)}</strong>.
        </p>
        <div className="row kiosk-nav">
          <button className="btn-ghost btn-sm" onClick={handleBack}>← Back</button>
          <button className="btn btn-primary" onClick={handleFinish}>Continue ➔</button>
        </div>
      </div>
    );
  }

  // ---- Active question ------------------------------------------------------
  if (!currentQuestion) return null;

  return (
    <div className="qe-question-wrap">
      <div className="qe-progress">
        <span>Clinical Interview</span>
        <span>
          Question {progress.answered + 1} of {progress.total} · {progress.percent}%
        </span>
      </div>
      <VoiceQuestion key={`${currentQuestion.id}-${lang}`} question={currentQuestion} lang={lang} onAnswer={handleAnswer} />
      <footer className="terminal-footer">
        <button className="btn btn-ghost" onClick={handleBack}>← Back</button>
      </footer>
    </div>
  );
}
