// LEGACY / RESERVED — step of the old KioskFlow.jsx flow, which is not
// part of the primary patient/kiosk journey. KioskTerminal.jsx is the
// single active kiosk flow (see App.jsx). Preserved for a future step.
import { useState } from "react";
import { useDemo } from "../../context/DemoContext.jsx";

export default function StepReview({ patientName, patientAge, consultType, answers, docs, onBack, onSubmit }) {
  const { pTr } = useDemo();
  const [processing, setProcessing] = useState(false);

  const rows = [
    { label: pTr("q_chief"), val: answers.chief ? pTr(answers.chief) : "—" },
    { label: pTr("q_duration"), val: answers.duration ? pTr(answers.duration) : "—" },
    { label: pTr("q_breath"), val: answers.breath ? pTr(answers.breath) : "—" },
    { label: pTr("q_sweat"), val: answers.sweat ? pTr(answers.sweat) : "—" },
    { label: pTr("q_history"), val: (answers.history || []).map(pTr).join(", ") || "—" },
    { label: pTr("q_allergy"), val: (answers.allergy || []).map(pTr).join(", ") || "—" },
  ];

  const handleSubmit = () => {
    setProcessing(true);
    setTimeout(() => {
      onSubmit();
    }, 1400);
  };

  if (processing) {
    return (
      <div className="kiosk-screen scroll-fade processing-screen">
        <div className="processing-spinner" aria-hidden="true" />
        <div className="processing-list">
          <div className="processing-item done">✓ इतिहास संरचित / History structured</div>
          <div className="processing-item done">✓ दस्तावेज़ संसाधित / Documents processed</div>
          <div className="processing-item done">✓ जोखिम-संकेत जाँचे गए / Red flags checked</div>
          <div className="processing-item">⏳ सार तैयार हो रहा है / Generating summary…</div>
        </div>
      </div>
    );
  }

  return (
    <div className="kiosk-screen scroll-fade">
      <h2 className="kiosk-q">{pTr("reviewPrompt")}</h2>

      <div className="panel review-panel">
        <div className="review-row">
          <span className="muted">{pTr("patientNameLbl")}</span>
          <strong>{patientName} · {patientAge} वर्ष</strong>
        </div>
        <div className="review-row">
          <span className="muted">{pTr("kioskStepConsult")}</span>
          <strong>{consultType === "ayush" ? "🌿 " + pTr("consultAyush") : pTr("consultGeneral")}</strong>
        </div>
        <hr className="rule" />
        {rows.map((r) => (
          <div className="review-row" key={r.label}>
            <span className="muted">{r.label}</span>
            <strong>{r.val}</strong>
          </div>
        ))}
        {docs.length > 0 && (
          <>
            <hr className="rule" />
            <div className="review-row">
              <span className="muted">दस्तावेज़ / Documents</span>
              <strong>{docs.map((d) => d.name).join(", ")}</strong>
            </div>
          </>
        )}
      </div>

      <div className="row kiosk-nav">
        <button className="btn-ghost btn-sm" onClick={onBack}>{pTr("backBtn")}</button>
        <button className="btn btn-primary" onClick={handleSubmit}>{pTr("confirmSubmit")}</button>
      </div>
    </div>
  );
}
