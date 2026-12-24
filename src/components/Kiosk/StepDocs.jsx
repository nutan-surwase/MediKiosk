// LEGACY / RESERVED — step of the old KioskFlow.jsx flow, which is not
// part of the primary patient/kiosk journey. KioskTerminal.jsx is the
// single active kiosk flow (see App.jsx). Preserved for a future step.
import { useDemo } from "../../context/DemoContext.jsx";

export default function StepDocs({ docs, setDocs, onNext, onBack }) {
  const { pTr } = useDemo();

  const addSample = () => {
    if (docs.some((d) => d.name === "Prescription_2024.jpg")) return;
    setDocs((prev) => [
      ...prev,
      { name: "Prescription_2024.jpg", status: "processing" },
    ]);
    setTimeout(() => {
      setDocs((prev) =>
        prev.map((d) => (d.name === "Prescription_2024.jpg" ? { ...d, status: "processed" } : d))
      );
    }, 900);
  };

  return (
    <div className="kiosk-screen scroll-fade">
      <h2 className="kiosk-q">{pTr("docsPrompt")}</h2>
      <p className="muted intake-hint">{pTr("docsHint")}</p>

      <div className="docs-drop panel" onClick={addSample}>
        <svg width="30" height="30" viewBox="0 0 24 24" fill="none">
          <path d="M12 16V4m0 0-4 4m4-4 4 4M5 16v3a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-3" stroke="#0F3B35" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span>{pTr("demoUpload")}</span>
      </div>

      {docs.length > 0 && (
        <div className="docs-list">
          {docs.map((d) => (
            <div key={d.name} className="docs-item">
              <span className="docs-name">📄 {d.name}</span>
              {d.status === "processing" ? (
                <span className="pill pill-neutral">…</span>
              ) : (
                <span className="pill pill-low">✓ {pTr("processed")}</span>
              )}
            </div>
          ))}
        </div>
      )}

      <div className="row kiosk-nav">
        <button className="btn-ghost btn-sm" onClick={onBack}>{pTr("backBtn")}</button>
        <button className="btn-ghost btn-sm" onClick={onNext}>{pTr("skipDocs")}</button>
        <button className="btn btn-primary" onClick={onNext}>{pTr("continueBtn")}</button>
      </div>
    </div>
  );
}
