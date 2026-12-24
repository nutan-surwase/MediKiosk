import { useMemo, useState } from "react";
import { generateFHIRBundle } from "../../services/fhirExport.js";

// Step 14 — Prototype integration sandbox only. Nothing here contacts a
// real ABDM/HIS endpoint; the "Demo HIS" is a local, deterministic
// simulation built entirely from data already in the selected case.
// Reuses the existing generateFHIRBundle from fhirExport.js — no second
// FHIR generator is created here.

function deterministicRef(caseId) {
  return `HIS-DEMO-${(caseId || "CASE").replace(/[^A-Za-z0-9]/g, "").toUpperCase()}`;
}

export default function IntegrationSandbox({ cases, archivedCases }) {
  const allCases = useMemo(() => [...cases, ...archivedCases], [cases, archivedCases]);
  const [selectedId, setSelectedId] = useState(allCases[0]?.id || null);
  const selected = allCases.find((c) => c.id === selectedId) || null;

  const [view, setView] = useState(null); // null | 'fhir'
  const [hisStatus, setHisStatus] = useState("ready"); // ready | sending | accepted | failed
  const [log, setLog] = useState([]);
  const [response, setResponse] = useState(null);

  const bundle = useMemo(() => (selected ? generateFHIRBundle(selected) : null), [selected]);
  const json = useMemo(() => (bundle ? JSON.stringify(bundle, null, 2) : ""), [bundle]);

  const resetForNewCase = (id) => {
    setSelectedId(id);
    setView(null);
    setHisStatus("ready");
    setLog([]);
    setResponse(null);
  };

  const download = () => {
    try {
      const blob = new Blob([json], { type: "application/fhir+json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${selected.id || "case"}-fhir-bundle.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {}
  };

  const sendToDemoHIS = () => {
    if (!selected || !bundle) return;
    setHisStatus("sending");
    setResponse(null);
    setLog(["FHIR bundle prepared"]);
    // Deterministic, local-only simulation — no network request is made.
    window.setTimeout(() => {
      try {
        if (!bundle.entry || bundle.entry.length === 0) throw new Error("empty bundle");
        setLog((current) => [...current, "FHIR bundle sent to Demo HIS"]);
        window.setTimeout(() => {
          setLog((current) => [...current, "Demo HIS accepted bundle"]);
          setHisStatus("accepted");
          setResponse({
            patient: selected.name,
            caseId: selected.id,
            format: "FHIR R4",
            reference: deterministicRef(selected.id),
          });
        }, 350);
      } catch {
        setHisStatus("failed");
      }
    }, 350);
  };

  const retry = () => sendToDemoHIS();

  if (!allCases.length) {
    return (
      <section className="integration-panel">
        <h1>FHIR R4 Prototype</h1>
        <p className="muted-line">No demo cases available yet. Cases created through the patient/kiosk flow will appear here.</p>
      </section>
    );
  }

  return (
    <section className="integration-panel">
      <div className="integration-header-row">
        <div>
          <h1>FHIR R4 Prototype</h1>
          <span className="integration-tag">ABDM Integration Prototype · no real external health-system calls</span>
        </div>
      </div>

      <section className="analytics-block">
        <h2>Case Selector</h2>
        <div className="case-selector-list">
          {allCases.map((c) => (
            <button
              key={c.id}
              className={"case-selector-item" + (c.id === selectedId ? " active" : "")}
              onClick={() => resetForNewCase(c.id)}
            >
              <b>{c.id}</b>
              <span>{c.name}</span>
              <span>{c.department || "General Medicine"}</span>
              <small>{c.status === "CONSULTATION_COMPLETED" ? "Completed" : c.status?.replace(/_/g, " ") || "—"}</small>
            </button>
          ))}
        </div>
      </section>

      {selected && (
        <>
          <section className="analytics-block">
            <h2>Structured Data Preview</h2>
            <div className="fhir-preview-grid">
              <div className="fhir-preview-card"><span>Patient</span><b>{selected.name}</b></div>
              <div className="fhir-preview-card"><span>Encounter</span><b>{(selected.department || "General Medicine")} consultation</b></div>
              <div className="fhir-preview-card"><span>Clinical Information</span><b>{selected.consultation?.diagnosis ? "Existing doctor-verified data" : selected.complaint ? "Structured intake recorded" : "Not yet recorded"}</b></div>
              <div className="fhir-preview-card"><span>Documents</span><b>{(selected.docs?.length ?? selected.documents?.length) || 0}</b></div>
              <div className="fhir-preview-card"><span>Follow-up</span><b>{selected.consultation?.followUpDate || "Not recorded"}</b></div>
            </div>
          </section>

          <section className="analytics-block">
            <h2>FHIR R4 Prototype</h2>
            <div className="review-actions">
              <button className="btn btn-outline" onClick={() => setView(view === "fhir" ? null : "fhir")}>
                {view === "fhir" ? "Hide FHIR" : "View FHIR"}
              </button>
              <button className="btn btn-primary" onClick={download}>⬇ FHIR R4 Export</button>
            </div>
            {view === "fhir" && <pre className="fhir-json">{json}</pre>}
          </section>

          <section className="analytics-block">
            <h2>HIS Simulator</h2>
            <div className="demo-his-card">
              <div className="demo-his-header">
                <span>HIS Simulator</span>
                <span className={"demo-his-status " + hisStatus}>
                  ● {hisStatus === "ready" ? "Ready" : hisStatus === "sending" ? "Sending…" : hisStatus === "accepted" ? "Accepted" : "Failed"}
                </span>
              </div>
              <div className="review-detail"><span>Case</span><b>{selected.id}</b></div>
              <button className="btn btn-primary btn-block" disabled={hisStatus === "sending"} onClick={sendToDemoHIS}>
                {hisStatus === "sending" ? "Sending…" : "Send to Demo HIS"}
              </button>
            </div>

            {hisStatus === "failed" && (
              <div className="review-red integration-error">
                Integration failed
                <button className="btn btn-outline btn-sm" onClick={retry}>Retry</button>
              </div>
            )}

            {response && hisStatus === "accepted" && (
              <div className="integration-req-res">
                <div>
                  <h3 className="review-section-title">Request</h3>
                  <div className="review-detail"><span>Patient</span><b>{response.patient}</b></div>
                  <div className="review-detail"><span>Case</span><b>{response.caseId}</b></div>
                  <div className="review-detail"><span>Format</span><b>{response.format}</b></div>
                </div>
                <div>
                  <h3 className="review-section-title">Response</h3>
                  <div className="review-detail"><span>Status</span><b>✓ Accepted</b></div>
                  <div className="review-detail"><span>Demo HIS Reference</span><b>{response.reference}</b></div>
                </div>
              </div>
            )}

            {log.length > 0 && (
              <div className="integration-log">
                <h3 className="review-section-title">Integration Log</h3>
                <ul>{log.map((entry, i) => <li key={i}>{entry}</li>)}</ul>
              </div>
            )}
          </section>

          <section className="analytics-block">
            <h2>Mapping</h2>
            <div className="mapping-flow">
              <span>MediKiosk Case</span>
              <span className="mapping-arrow">↓</span>
              <span>Structured Clinical Data</span>
              <span className="mapping-arrow">↓</span>
              <span>FHIR R4</span>
              <span className="mapping-arrow">↓</span>
              <span>HIS / ABDM-Compatible Layer</span>
            </div>
            <p className="muted-line">FHIR R4 Compatible · ABDM Integration Prototype · HIS Simulator</p>
          </section>
        </>
      )}
    </section>
  );
}
