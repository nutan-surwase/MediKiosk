// LEGACY / RESERVED — step of the old KioskFlow.jsx flow, which is not
// part of the primary patient/kiosk journey. KioskTerminal.jsx is the
// single active kiosk flow (see App.jsx). Preserved for a future step.
import { useDemo } from "../../context/DemoContext.jsx";

export default function StepDone({ onRestart }) {
  const { pTr, resetDemo, setActivePortal, caseData } = useDemo();

  return (
    <div className="kiosk-screen scroll-fade done-screen">
      <div className="done-check">✓</div>
      <h2 className="kiosk-q">{pTr("submittedTitle")}</h2>
      <p className="muted done-body">{pTr("submittedBody")}</p>

      <div className="done-stats">
        <div className="done-stat">
          <span className="muted">{pTr("tokenLbl")}</span>
          <strong>{caseData?.id}</strong>
        </div>
        <div className="done-stat">
          <span className="muted">{pTr("priorityLbl")}</span>
          <span className={'pill ' + (caseData?.priority === 'HIGH' ? 'pill-high' : caseData?.priority === 'MEDIUM' ? 'pill-mid' : 'pill-low')}>{caseData?.priority}</span>
        </div>
      </div>

      <div className="row kiosk-nav done-nav">
        <button className="btn btn-outline" onClick={() => setActivePortal("triage")}>
          अस्पताल त्रिआज देखें / See Hospital Triage →
        </button>
        <button className="btn-ghost btn-sm" onClick={() => { resetDemo(); onRestart(); }}>
          {pTr("restartDemo")}
        </button>
      </div>
    </div>
  );
}
