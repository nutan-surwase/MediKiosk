import { useMemo, useState } from "react";
import { useDemo } from "../../context/DemoContext.jsx";
import { SPECIALISTS } from "../../data/specialists.js";
import { useEscapeToClose } from "../../hooks/useEscapeToClose.js";

import PatientSearch from "../Shared/PatientSearch.jsx";
import { loadXrayRequests, openReport } from "../../services/xrayService.js";
const RANK = { HIGH: 0, MEDIUM: 1, NORMAL: 2 };
const QUEUE_STATUSES = ["ASSIGNED", "IN_CONSULTATION"];


function isAyush(patient) {
  return patient.careCategory === "AYURVEDA" || patient.department === "Ayurveda / Kayachikitsa" || (patient.mode || "").toLowerCase().includes("ayurveda") || (patient.mode || "").toLowerCase().includes("ayush");
}

// Documents can arrive as plain strings (patient.documents) or as richer
// objects under patient.docs with either .fileName or .name — normalize
// without inventing anything that wasn't actually captured.
function documentNames(patient) {
  const fromDocuments = Array.isArray(patient?.documents) ? patient.documents : [];
  const fromDocs = (Array.isArray(patient?.docs) ? patient.docs : []).map((d) => (typeof d === "string" ? d : d?.fileName || d?.name));
  const seen = new Set();
  return [...fromDocuments, ...fromDocs].filter((name) => {
    if (typeof name !== "string" || !name.trim()) return false;
    const key = name.trim().toLocaleLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).map((name) => name.trim());
}

function recordedAllergyNames(patient) {
  const allergies = Array.isArray(patient?.allergies) ? patient.allergies : [];
  const seen = new Set();
  return allergies.reduce((result, allergy) => {
    if (typeof allergy !== "string" || !allergy.trim() || allergy.trim().toLowerCase() === "not discussed") return result;
    const cleaned = allergy.trim();
    const key = cleaned.toLocaleLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(cleaned);
    }
    return result;
  }, []);
}

function hasRecordedPrescription(visit) {
  return Array.isArray(visit?.consultation?.medications) && visit.consultation.medications.some((medication) =>
    medication && Object.values(medication).some((value) => String(value ?? "").trim() && String(value).trim().toUpperCase() !== "DOCTOR")
  );
}

function hasRecordedFollowUp(visit) {
  return Boolean(String(visit?.consultation?.followUpDate || "").trim() || String(visit?.consultation?.followUpInstruction || "").trim());
}

function hasRecordedManagementPlan(visit) {
  return Boolean(String(visit?.consultation?.description || visit?.consultation?.plan || "").trim());
}

function hasMedicationInstructions(visit) {
  return Array.isArray(visit?.consultation?.medications) && visit.consultation.medications.some((medication) =>
    Boolean(String(medication?.instructions || "").trim() && String(medication.instructions).trim().toUpperCase() !== "DOCTOR")
  );
}

function hasPrescriptionWithoutInstructions(visit) {
  return hasRecordedPrescription(visit) && !hasMedicationInstructions(visit);
}

function followUpDateKey(visit) {
  const raw = String(visit?.consultation?.followUpDate || "").trim();
  if (!raw) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
  const parsed = new Date(raw);
  if (!Number.isFinite(parsed.getTime())) return "";
  return `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, "0")}-${String(parsed.getDate()).padStart(2, "0")}`;
}

function localDateKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function hasClinicalAssessment(visit) {
  return Boolean(String(visit?.consultation?.assessment || "").trim());
}

function hasRecordedComplaint(visit) {
  return Boolean(String(visit?.complaint || "").trim());
}

function hasCompleteClinicalRecord(visit) {
  return Boolean(String(visit?.consultation?.diagnosis || "").trim() && hasRecordedManagementPlan(visit));
}

function visitDateKey(visit) {
  const timestamp = visitTimestamp(visit);
  if (timestamp === null) return "";
  const date = new Date(timestamp);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function visitTimestamp(visit) {
  const rawDate = visit?.consultation?.completedAt || visit?.createdAt;
  if (!rawDate) return null;
  const timestamp = new Date(rawDate).getTime();
  return Number.isFinite(timestamp) ? timestamp : null;
}

function formatVisitDate(visit) {
  const timestamp = visitTimestamp(visit);
  return timestamp === null ? "Date not recorded" : new Date(timestamp).toLocaleDateString();
}

export default function DoctorPortal() {
  const { setActivePortal, cases, archivedCases, updateCase, currentUser, hospitals, logoutStaff, staff } = useDemo();
  const myHospital = hospitals.find((h) => h.hospitalId === currentUser?.hospitalId);
  // Step 1 — the underlying clinical demo directory (SPECIALISTS) is
  // untouched; we default the "viewing as" selector to the logged-in
  // doctor's own name where it matches a known specialist, otherwise fall
  // back to the existing default so the demo case data keeps working.
  const selectedDoctor = currentUser?.name || "Doctor";
  const doctorStaff = staff.find((s) => s.id === currentUser?.userId);
  const doctorInfo = SPECIALISTS.find((s) => s.id === currentUser?.userId) || (doctorStaff ? { name: doctorStaff.name, department: doctorStaff.specialization || "General Medicine" } : null);

  const returnHome = () => { logoutStaff(); setActivePortal(null); };
  const myCases = useMemo(() => cases.filter((c) => (c.hospitalId || "H001") === currentUser?.hospitalId && c.assignedDoctorId === currentUser?.userId), [cases, currentUser]);
  const activeQueue = useMemo(() => myCases.filter((c) => QUEUE_STATUSES.includes(c.status)).sort((a, b) => (RANK[a.priority] ?? 3) - (RANK[b.priority] ?? 3)), [myCases]);
  const completed = useMemo(() => myCases.filter((c) => c.status === "CONSULTATION_COMPLETED"), [myCases]);
  const waitingCount = myCases.filter((c) => c.status === "ASSIGNED").length;
  const highCount = activeQueue.filter((c) => c.priority === "HIGH").length;
  
  const handleSearchSelect = (row) => {
    if (!row) return;
    setOpenId(row.id);
    if (row.status === "CONSULTATION_COMPLETED") setFilter("completed");
  };

  const [filter, setFilter] = useState("all");
  const list = filter === "completed" ? completed
    : filter === "high" ? activeQueue.filter((c) => c.priority === "HIGH")
    : filter === "waiting" ? activeQueue.filter((c) => c.status === "ASSIGNED")
    : filter === "consultation" ? activeQueue.filter((c) => c.status === "IN_CONSULTATION")
    : [...activeQueue, ...completed];

  const [openId, setOpenId] = useState(null);
  const patient = myCases.find((c) => c.id === openId) || null;

  const filterTabs = (
    <nav className="hospital-tabs doctor-filter-tabs">
      {[["all", "All"], ["high", "High"], ["waiting", "Waiting"], ["consultation", "In Consult"], ["completed", "Completed"]].map(([id, label]) => (
        <button key={id} className={filter === id ? "active" : ""} onClick={() => setFilter(id)}>{label}</button>
      ))}
    </nav>
  );

  return (
    <main className="physician">
      <header className="physician-header">
        <div>
          <strong>MEDIKIOSK</strong><span>— Physician Workstation</span>
          <small>{doctorInfo ? `${doctorInfo.name} | ${doctorInfo.department}` : selectedDoctor}{myHospital ? ` · ${myHospital.hospitalName} (${myHospital.hospitalId})` : ""}</small>
        </div>
        <div className="doctor-switcher">
          <span className="human-loop-note">Signed in doctor: <b>{selectedDoctor}</b></span>
          <button className="btn btn-outline btn-sm" onClick={returnHome}>Log Out</button>
        </div>
      </header>

      <section className="metric-grid">
        <div className="metric"><strong>{activeQueue.length}</strong><span>Assigned Today</span></div>
        <div className="metric"><strong>{highCount}</strong><span>High Priority</span>{highCount > 0 && <small>🔴 RED FLAGS</small>}</div>
        <div className="metric"><strong>{waitingCount}</strong><span>Waiting</span></div>
        <div className="metric"><strong>{completed.length}</strong><span>Completed</span></div>
      </section>
            <PatientSearch records={myCases} onSelect={handleSearchSelect} placeholder="Search your patients by name, ID or mobile…" />

      {patient ? (
        <div className="physician-layout">
          <aside className="physician-queue">
            <div className="queue-title"><strong>My Patient Queue</strong><span>{activeQueue.length} assigned</span></div>
            {filterTabs}
            {list.length === 0 && <p className="muted-line queue-empty-inline">No cases in this filter.</p>}
            {list.map((x) => (
              <button key={x.id} className={"physician-queue-item " + (patient.id === x.id ? "selected" : "")} onClick={() => setOpenId(x.id)}>
                <b>{icon(x.priority)} {x.name}</b>
                <span>{x.age}{x.gender?.[0]} · {x.complaint} ({x.duration})</span>
                <small>{statusLabel(x.status)}</small>
              </button>
            ))}
          </aside>
          <CaseWorkspace key={patient.id} patient={patient} updateCase={updateCase} onReturnToQueue={() => setOpenId(null)} cases={cases} archivedCases={archivedCases} currentUser={currentUser} />
        </div>
      ) : (
        <div className="physician-empty">
          {myCases.length === 0 ? (
            <>
              <h1>No assigned patients</h1>
              <p>New cases assigned by the hospital to {selectedDoctor} will appear here.</p>
              <button className="btn btn-primary" onClick={() => setActivePortal("triage")}>Open Hospital Triage</button>
            </>
          ) : (
            <>
              <h1>Physician Workstation</h1>
              <p>Select a patient from the queue below to open their clinical case workspace.</p>
              <div className="physician-queue home-queue">
                {filterTabs}
                {list.length === 0 && <p className="muted-line">No cases in this filter.</p>}
                {list.map((x) => (
                  <button key={x.id} className="physician-queue-item" onClick={() => setOpenId(x.id)}>
                    <b>{icon(x.priority)} {x.name}</b>
                    <span>{x.age}{x.gender?.[0]} · {x.complaint} ({x.duration})</span>
                    <small>{statusLabel(x.status)}</small>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </main>
  );
}

function icon(v) { return v === "HIGH" ? "🔴" : v === "MEDIUM" ? "🟡" : "🟢"; }
function statusLabel(status) {
  if (status === "CONSULTATION_COMPLETED") return "✓ Completed";
  if (status === "IN_CONSULTATION") return "● In Consultation";
  return "Status: Assigned";
}

function Priority({ patient }) {
  return <span className={"doctor-priority " + (patient.priority === "HIGH" ? "high" : patient.priority === "MEDIUM" ? "medium" : "normal")}>
    {icon(patient.priority)} {patient.priority === "HIGH" ? "HIGH PRIORITY" : `${patient.priority || "NORMAL"} PRIORITY`}
  </span>;
}

function Box({ title, children }) { return <article className="clinical-box"><h2>{title}</h2>{children}</article>; }

function CaseWorkspace({ patient, updateCase, onReturnToQueue, cases, archivedCases = [], currentUser }) {
  const ayush = isAyush(patient);
  const [editing, setEditing] = useState(false);
  const [sources, setSources] = useState(false);
  const [severity, setSeverity] = useState(patient.doctorVerified?.severity || patient.symptoms?.painLevel || patient.severity || "Not provided");
  const [medicationNote, setMedicationNote] = useState(patient.doctorVerified?.medicationNote || (patient.medications || []).join(", ") || "Not provided");
  const [vaidyaNote, setVaidyaNote] = useState(patient.doctorVerified?.vaidyaNote || "");
  const [notice, setNotice] = useState("");
  const [confirmFinalize, setConfirmFinalize] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  useEscapeToClose(sources || confirmFinalize || showHistory, () => { setSources(false); setConfirmFinalize(false); setShowHistory(false); });

  const [consult, setConsult] = useState(() => {
    const existing = patient.consultation || {};
    return {
      ...existing,
      description: existing.description || existing.plan || "",
      medications: Array.isArray(existing.medications) ? existing.medications : [],
    };
  });

  const saveVerification = () => {
    updateCase(patient.id, { doctorVerified: ayush ? { vaidyaNote } : { severity, medicationNote } });
    setEditing(false);
    setNotice("✓ Doctor verification saved.");
    window.setTimeout(() => setNotice(""), 3000);
  };

  const startConsultation = () => {
    const current = cases.find((c) => c.id === patient.id);
    if (!current || current.assignedDoctorId !== currentUser?.userId) { setNotice("This case is not assigned to the signed-in doctor."); return; }
    if (current.status !== "ASSIGNED") return;
    updateCase(patient.id, { status: "IN_CONSULTATION", consultationStartedAt: new Date().toISOString() });
  };

  // Finalizing is a deliberate, confirmed action — see Step 7 completion
  // lock. Clicking "Complete Consultation" opens a confirmation panel
  // rather than immediately writing CONSULTATION_COMPLETED.
  const requestFinalize = () => {
    // All consultation fields are optional. The doctor may complete the
    // consultation with only the information they choose to record.
    setConfirmFinalize(true);
  };

  const saveConsultationDraft = () => {
    updateCase(patient.id, {
      consultation: {
        ...(patient.consultation || {}),
        ...consult,
        plan: consult.description || "",
        source: "DOCTOR",
      },
    });
    setNotice("✓ Consultation draft saved.");
    window.setTimeout(() => setNotice(""), 2500);
    onReturnToQueue();
  };

  const completeConsultation = () => {
    const current = cases.find((c) => c.id === patient.id);
    if (!current || current.assignedDoctorId !== currentUser?.userId || current.status === "CONSULTATION_COMPLETED") { setNotice("Consultation is already completed or not assigned to this doctor."); setConfirmFinalize(false); return; }
    updateCase(patient.id, {
      status: "CONSULTATION_COMPLETED",
      consultation: {
        ...(current.consultation || {}),
        ...consult,
        plan: consult.description || "",
        source: "DOCTOR",
        completedAt: new Date().toISOString(),
      },
    });
    setConfirmFinalize(false);
    setNotice(`✓ Consultation completed for ${patient.name}.`);
    window.setTimeout(() => setNotice(""), 3500);
  };

  const docs = documentNames(patient);
  const ayushInfo = patient.ayushData || patient.ayush || {};
  const prakriti = ayushInfo.prakritiTraits || ayushInfo.prakriti || "Not discussed";
  const vikriti = ayushInfo.vikritiImbalance || ayushInfo.vikriti || "Not discussed";
  const ahara = ayushInfo.aharaShakti || ayushInfo.ahara || "Not discussed";
  const satva = ayushInfo.satva || "Not discussed";
  const nidra = ayushInfo.nidra || "Not discussed";
  const ayushStatus = ayushInfo.dashavidhaStatus || ayushInfo.completed || "Completed";

  return (
    <section className="history">
      <div className="history-banner">
        <div>
          <span className="landing-eyebrow">CASE WORKSPACE</span>
          <h1>{patient.name.toUpperCase()}</h1>
          <p>{patient.age} Yrs | {patient.gender} | Case ID: {patient.id}</p>
          <p>Department: {patient.department || "General OPD"} · Assigned: {patient.assignedDoctor || patient.doctor || "—"}</p>
        </div>
        <div>
          <Priority patient={patient} />
        <div className="review-detail-block"><div className="review-detail"><span>Assigned by</span><b>{patient.assignedBy ? `${patient.assignedBy.adminNumber || patient.assignedBy.id} · ${patient.assignedBy.name}` : (patient.approvedBy ? `${patient.approvedBy.adminNumber || patient.approvedBy.id} · ${patient.approvedBy.name}` : "Hospital Admin")}</b></div><div className="review-detail"><span>Assigned time</span><b>{patient.assignedAt ? new Date(patient.assignedAt).toLocaleString() : "Not recorded"}</b></div></div>
          <p className="history-source">{patient.sourceChannel === "MOBILE" ? "📱 Mobile Intake" : "🖥 Kiosk Intake"}</p>
        </div>
      </div>

      <MiniPipeline status={patient.status} />

      <div className="ai-summary-banner">
        <b>AI-ASSISTED SUMMARY</b>
        <span>Prepared from patient-provided information and attached records.</span>
        <div className="ai-summary-badges">
          <span className="badge-source">✓ Source-linked</span>
          {patient.doctorVerified ? <span className="badge-verified">✓ Doctor Verified</span> : <span className="badge-warn">⚠ Doctor verification required</span>}
        </div>
      </div>

      {ayush ? (
        <div className="clinical-grid">
          <Box title="Dashavidha Pariksha Findings">
            <p className="major-value">{patient.complaint}</p>
            <p>Chronicity: {patient.duration}</p>
            <ul>
              <li>Prakriti (Constitution): {prakriti}</li>
              <li>Vikriti (Current Imbalance): {vikriti}</li>
            </ul>
          </Box>
          <Box title="Ahara Shakti (Agni) & Satva">
            <p>Digestive Capacity: <b>{ahara}</b></p>
            <p>Satva (Mental Resilience): <b>{satva}</b></p>
            <p>Nidra (Sleep Pattern): <b>{nidra}</b></p>
            <span className="ocr-tag">Dashavidha Pariksha: {ayushStatus}</span>
          </Box>
          <Box title="Assessment Notice">
            <div className="routine-alert">ℹ️ Assessment information collected for physician evaluation.</div>
            <p>Qualitative Ayurvedic findings above are for clinical reference; no automated diagnosis is inferred from this data.</p>
          </Box>
          <Box title="Vaidya Clinical Notes">
            {editing ? <textarea placeholder="Enter Vaidya clinical notes and treatment plan…" value={vaidyaNote} onChange={(e) => setVaidyaNote(e.target.value)} />
              : <p>{patient.doctorVerified?.vaidyaNote || vaidyaNote || "No Vaidya notes recorded yet — select Edit Summary to add."}</p>}
          </Box>
        </div>
      ) : (
        <div className="clinical-grid">
          <Box title="Chief Complaint & Present Illness">
            <p className="major-value">{patient.complaint || "Not provided"} — {patient.duration || "Not provided"}</p>
            <p>Pain Severity: {editing ? <input value={severity} onChange={(e) => setSeverity(e.target.value)} /> : (patient.doctorVerified?.severity || severity)} <button className="link-source" onClick={() => setSources(true)}>View Source</button></p>
            <ul>
              <li>✓ Dyspnea / Shortness of Breath: {patient.breathlessness ? "Yes" : "No"}</li>
              <li>✓ Diaphoresis / Excessive Sweating: {patient.sweating ? "Yes" : "No"}</li>
            </ul>
          </Box>
          <Box title="Past History & Allergies">
            <p>Medical History: <b>{patient.history?.length ? patient.history.join(", ") : "Not provided"}</b></p>
            <div className="allergy-warning">⚠ {patient.allergies?.length ? patient.allergies.join(", ") : "No known allergies"}</div>
          </Box>
          <Box title="Medications">
            <p>{editing ? <textarea value={medicationNote} onChange={(e) => setMedicationNote(e.target.value)} /> : (patient.doctorVerified?.medicationNote || medicationNote)}</p>
            <span className="ocr-tag">Requires clinical verification</span>{" "}
            <button className="link-source" onClick={() => setSources(true)}>View Source</button>
          </Box>
          <Box title="Safety Status">
            {patient.priority === "HIGH" ? <>
              <div className="emergency-alert">🔴 Potential emergency symptoms detected.</div>
              {patient.redFlags?.length > 0 && <ul>{patient.redFlags.map((f) => <li key={f}>✓ {f}</li>)}</ul>}
              <p>Immediate clinical assessment recommended.</p>
            </> : <>
              <div className="routine-alert">Clinical priority: {patient.priority || "NORMAL"}</div>
              <p>Continue assessment according to clinical judgement.</p>
            </>}
          </Box>
        </div>
      )}

      {Array.isArray(patient.xrayReports) && patient.xrayReports.length > 0 && (
        <Box title="X-Ray Reports">
          <ul className="doc-list">
            {patient.xrayReports.map((r) => (
              <li key={r.id}>🩻 {r.bodyPart} — sent by patient{r.sample ? " (demo sample)" : ""}{" "}
                <button type="button" className="btn btn-outline btn-sm" onClick={() => { const full = loadXrayRequests().find((x) => x.id === r.id) || r; openReport(full); }}>View report</button>
              </li>
            ))}
          </ul>
        </Box>
      )}

      <Box title="Medical Documents">
        {docs.length ? <ul className="doc-list">{docs.map((name) => <li key={name}>📄 {name}</li>)}</ul> : <p className="muted-line">No documents attached.</p>}
      </Box>

      <footer className="physician-actions">
        {notice && <span className="workspace-notice">{notice}</span>}
        {patient.status !== "CONSULTATION_COMPLETED" && (
          <button className="btn btn-outline" onClick={() => (editing ? saveVerification() : setEditing(true))}>
            ✏️ {editing ? "Save Verification" : "Edit / Confirm Summary"}
          </button>
        )}
        {!ayush && <button className="btn btn-outline" onClick={() => setSources(true)}>🔍 View Raw Sources</button>}
        {patient.status === "ASSIGNED" && <button className="btn btn-primary" onClick={startConsultation}>▶ Start Consultation</button>}
        {patient.status === "CONSULTATION_COMPLETED" && <span className="confirmed-status">✓ Finalized — Doctor Verified</span>}
        {(patient.status === "ASSIGNED" || patient.status === "CONSULTATION_COMPLETED") && <button className="btn btn-outline" onClick={onReturnToQueue}>← Return to Queue</button>}
        {patient.status === "CONSULTATION_COMPLETED" && <button className="btn btn-outline" onClick={() => setShowHistory(true)}>📚 View Patient History</button>}
      </footer>

      {patient.status === "IN_CONSULTATION" && (
        <ConsultationForm
          ayush={ayush}
          consult={consult}
          setConsult={setConsult}
          onComplete={requestFinalize}
          onSaveDraft={saveConsultationDraft}
          onCancel={onReturnToQueue}
        />
      )}

      {patient.status === "CONSULTATION_COMPLETED" && (
        <>
          <Box title="✓ Doctor Verified — Final Clinical Record">
            <div className="review-detail"><span>Chief Complaint</span><b>{patient.complaint || "Not provided"}{patient.duration ? ` — ${patient.duration}` : ""}</b></div>
            <div className="review-detail"><span>Clinical Assessment</span><b>{patient.consultation?.assessment || "Not provided"}</b></div>
            <div className="review-detail"><span>{ayush ? "Ayurvedic Diagnosis / Impression" : "Diagnosis / Impression"}</span><b>{patient.consultation?.diagnosis || "Not provided"}</b></div>
            <div className="review-detail"><span>Description / Management Plan</span><b>{patient.consultation?.description || patient.consultation?.plan || "Not provided"}</b></div>
            {Array.isArray(patient.consultation?.medications) && patient.consultation.medications.length > 0 && (
              <div className="review-detail medication-record-detail">
                <span>Active Formulations &amp; Medications</span>
                <div className="completed-medication-list">
                  {patient.consultation.medications.filter((med) => med && Object.values(med).some((value) => value && value !== "DOCTOR")).map((med, index) => (
                    <div className="completed-medication-item" key={`${patient.id}-completed-med-${index}`}>
                      <b>{med.name || "Medicine / formulation not specified"}</b>
                      <small>{[med.dose, med.frequency, med.duration, med.instructions].filter(Boolean).join(" · ") || "Details not provided"}</small>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {patient.allergies?.length > 0 && patient.allergies[0] !== "Not discussed" && (
              <div className="review-detail"><span>Known Allergy</span><b className="allergy">⚠ {patient.allergies.join(", ")}</b></div>
            )}
            <div className="review-detail"><span>Status</span><b>Doctor Verified</b></div>
          </Box>
          <FollowUpCard consultation={patient.consultation} />
          <div className="continuity-flow">
            <span>Intake</span><em>→</em><span>Consultation</span><em>→</em><span>Verified Record</span><em>→</em><span>Future Visit</span><em>→</em><span>Previous History Available</span>
          </div>
        </>
      )}

      {sources && <Sources patient={patient} close={() => setSources(false)} />}
      {confirmFinalize && (
        <FinalizeConfirm patient={patient} onCancel={() => setConfirmFinalize(false)} onConfirm={completeConsultation} />
      )}
      {showHistory && (
        <PatientHistoryModal patient={patient} cases={cases} archivedCases={archivedCases} close={() => setShowHistory(false)} />
      )}
    </section>
  );
}

// Step 7 — explicit confirmation before a consultation is finalized, so a
// doctor cannot lock in the clinical record by accident.
function FinalizeConfirm({ patient, onCancel, onConfirm }) {
  return (
    <div className="overlay"><section className="modal" role="dialog" aria-modal="true">
      <button className="modal-close" onClick={onCancel} aria-label="Close dialog">×</button>
      <h2>Complete this consultation?</h2>
      <div className="review-detail"><span>Patient</span><b>{patient.name}</b></div>
      <div className="review-detail"><span>Doctor</span><b>{patient.assignedDoctor || patient.doctor || "—"}</b></div>
      <div className="review-detail"><span>Department</span><b>{patient.department || "General OPD"}</b></div>
      <div className="review-detail"><span>Current status</span><b>IN_CONSULTATION</b></div>
      <p className="human-loop-note">Once finalized, this consultation becomes part of the patient's permanent history and cannot be casually edited.</p>
      <div className="review-actions">
        <button className="btn btn-outline" onClick={onCancel}>← Back to Consultation</button>
        <button className="btn btn-primary" onClick={onConfirm}>✓ Finalize Consultation</button>
      </div>
    </section></div>
  );
}

// Step 7 — follow-up is shown only when the doctor actually entered it in
// Step 6's consultation form. No follow-up date is ever invented.
function FollowUpCard({ consultation }) {
  const hasFollowUp = Boolean(consultation?.followUpDate);
  return (
    <Box title="Next Follow-up">
      {hasFollowUp ? (
        <>
          <div className="review-detail"><span>Date</span><b>{consultation.followUpDate}</b></div>
          {consultation.followUpInstruction && <div className="review-detail"><span>Instruction</span><b>{consultation.followUpInstruction}</b></div>}
        </>
      ) : (
        <p className="muted-line">No follow-up scheduled.</p>
      )}
    </Box>
  );
}

// Step 7 — chronological patient history built from the same `cases` array
// already held in DemoContext. No second patient/case model, no fabricated
// visits: only entries that already exist for this patient's name.
function PatientHistoryModal({ patient, cases = [], archivedCases = [], close }) {
  // Merge active and archived records without duplicating a case ID.
  // Match on identifiers already present in the patient/case data only.
  const identifiers = new Set([patient.patientId, patient.mobile, patient.abhaId, patient.id].filter(Boolean).map(String));
  const allRecords = [...(cases || []), ...(archivedCases || [])];
  const seen = new Set();
  const visits = allRecords
    .filter((visit) => {
      if (!visit || !visit.id || seen.has(visit.id)) return false;
      seen.add(visit.id);
      const visitIdentifiers = [visit.patientId, visit.mobile, visit.abhaId, visit.id].filter(Boolean).map(String);
      return visitIdentifiers.some((identifier) => identifiers.has(identifier));
    })
    .filter((visit) => visit.status === "CONSULTATION_COMPLETED" || visit.id === patient.id)
    .sort((a, b) => {
      const aDate = visitTimestamp(a);
      const bDate = visitTimestamp(b);
      if (aDate === null && bDate !== null) return 1;
      if (bDate === null && aDate !== null) return -1;
      if (aDate !== bDate) return (bDate ?? 0) - (aDate ?? 0);
      return String(a.id).localeCompare(String(b.id), undefined, { numeric: true });
    });
  const completedVisits = visits.filter((visit) => visit.status === "CONSULTATION_COMPLETED");
  const latestVisit = completedVisits[0];
  const previousVisit = completedVisits[1];
  const [openId, setOpenId] = useState(patient.id);
  const [historyFilter, setHistoryFilter] = useState("all");
  const [historySearch, setHistorySearch] = useState("");
  const [allExpanded, setAllExpanded] = useState(false);
  const [historyFrom, setHistoryFrom] = useState("");
  const [historyTo, setHistoryTo] = useState("");
  const [historySort, setHistorySort] = useState("newest");
  const [prescriptionsOnly, setPrescriptionsOnly] = useState(false);
  const [followUpsOnly, setFollowUpsOnly] = useState(false);
  const [followUpDateOnly, setFollowUpDateOnly] = useState(false);
  const [followUpInstructionsOnly, setFollowUpInstructionsOnly] = useState(false);
  const [allergiesOnly, setAllergiesOnly] = useState(false);
  const [documentsOnly, setDocumentsOnly] = useState(false);
  const [diagnosisOnly, setDiagnosisOnly] = useState(false);
  const [missingDiagnosisOnly, setMissingDiagnosisOnly] = useState(false);
  const [managementPlanOnly, setManagementPlanOnly] = useState(false);
  const [medicationInstructionsOnly, setMedicationInstructionsOnly] = useState(false);
  const [clinicalAssessmentOnly, setClinicalAssessmentOnly] = useState(false);
  const [complaintOnly, setComplaintOnly] = useState(false);
  const [missingDocumentsOnly, setMissingDocumentsOnly] = useState(false);
  const [noRecordedAllergiesOnly, setNoRecordedAllergiesOnly] = useState(false);
  const [completeClinicalRecordOnly, setCompleteClinicalRecordOnly] = useState(false);
  const [ayushVisitsOnly, setAyushVisitsOnly] = useState(false);
  const [nonAyushVisitsOnly, setNonAyushVisitsOnly] = useState(false);
  const [upcomingFollowUpsOnly, setUpcomingFollowUpsOnly] = useState(false);
  const [overdueFollowUpsOnly, setOverdueFollowUpsOnly] = useState(false);
  const [prescriptionsMissingInstructionsOnly, setPrescriptionsMissingInstructionsOnly] = useState(false);
  const [missingPrescriptionOnly, setMissingPrescriptionOnly] = useState(false);
  const [missingFollowUpOnly, setMissingFollowUpOnly] = useState(false);
  const [missingAssessmentOnly, setMissingAssessmentOnly] = useState(false);
  const [missingComplaintOnly, setMissingComplaintOnly] = useState(false);
  const [incompleteClinicalRecordOnly, setIncompleteClinicalRecordOnly] = useState(false);
  const [historyDepartment, setHistoryDepartment] = useState("all");
  const [historyDoctor, setHistoryDoctor] = useState("all");
  const [csvExportMessage, setCsvExportMessage] = useState("");
  const historyDepartments = [...new Set(visits.map((visit) => String(visit.department || "").trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  const historyDoctors = [...new Set(visits.map((visit) => String(visit.assignedDoctor || visit.doctor || "").trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  const prescriptionVisitCount = visits.filter(hasRecordedPrescription).length;
  const followUpVisitCount = visits.filter(hasRecordedFollowUp).length;
  const allergyVisitCount = visits.filter((visit) => recordedAllergyNames(visit).length > 0).length;
  const documentVisitCount = visits.filter((visit) => documentNames(visit).length > 0).length;
  const diagnosisVisitCount = visits.filter((visit) => String(visit.consultation?.diagnosis || "").trim().length > 0).length;
  const followUpInstructionCount = visits.filter((visit) => String(visit.consultation?.followUpInstruction || "").trim().length > 0).length;
  const managementPlanVisitCount = visits.filter(hasRecordedManagementPlan).length;
  const medicationInstructionVisitCount = visits.filter(hasMedicationInstructions).length;
  const filteredVisits = visits.filter((visit) => {
    if (historyFilter === "completed" && visit.status !== "CONSULTATION_COMPLETED") return false;
    if (historyFilter === "in-progress" && visit.status === "CONSULTATION_COMPLETED") return false;
    if (historyFilter === "current" && visit.id !== patient.id) return false;
    if (historyDepartment !== "all" && String(visit.department || "").trim() !== historyDepartment) return false;
    if (historyDoctor !== "all" && String(visit.assignedDoctor || visit.doctor || "").trim() !== historyDoctor) return false;
    const query = historySearch.trim().toLowerCase();
    const medicationText = (visit.consultation?.medications || []).flatMap((med) => Object.values(med || {})).join(" ");
    const searchable = [visit.id, visit.patientId, visit.mobile, visit.abhaId, visit.status, visit.name, visit.complaint, visit.consultation?.assessment, visit.consultation?.diagnosis, visit.department, visit.assignedDoctor, visit.doctor, visit.consultation?.followUpInstruction, medicationText, recordedAllergyNames(visit).join(" "), documentNames(visit).join(" ")].filter(Boolean).join(" ").toLowerCase();
    if (query && !searchable.includes(query)) return false;
    const visitDate = visitDateKey(visit);
    if (historyFrom && (!visitDate || visitDate < historyFrom)) return false;
    if (historyTo && (!visitDate || visitDate > historyTo)) return false;
    if (prescriptionsOnly && !hasRecordedPrescription(visit)) return false;
    if (followUpsOnly && !hasRecordedFollowUp(visit)) return false;
    if (followUpDateOnly && !String(visit.consultation?.followUpDate || "").trim()) return false;
    if (followUpInstructionsOnly && !String(visit.consultation?.followUpInstruction || "").trim()) return false;
    const hasRecordedAllergy = recordedAllergyNames(visit).length > 0;
    if (allergiesOnly && !hasRecordedAllergy) return false;
    if (documentsOnly && documentNames(visit).length === 0) return false;
    const hasDiagnosis = Boolean(String(visit.consultation?.diagnosis || "").trim());
    if (diagnosisOnly && !hasDiagnosis) return false;
    if (missingDiagnosisOnly && hasDiagnosis) return false;
    if (managementPlanOnly && !hasRecordedManagementPlan(visit)) return false;
    if (medicationInstructionsOnly && !hasMedicationInstructions(visit)) return false;
    if (clinicalAssessmentOnly && !hasClinicalAssessment(visit)) return false;
    if (complaintOnly && !hasRecordedComplaint(visit)) return false;
    if (missingDocumentsOnly && documentNames(visit).length > 0) return false;
    if (noRecordedAllergiesOnly && recordedAllergyNames(visit).length > 0) return false;
    if (completeClinicalRecordOnly && !hasCompleteClinicalRecord(visit)) return false;
    if (ayushVisitsOnly && !isAyush(visit)) return false;
    if (nonAyushVisitsOnly && isAyush(visit)) return false;
    const followUpKey = followUpDateKey(visit);
    const todayKey = localDateKey();
    if (upcomingFollowUpsOnly && (!followUpKey || followUpKey < todayKey)) return false;
    if (overdueFollowUpsOnly && (!followUpKey || followUpKey >= todayKey)) return false;
    if (prescriptionsMissingInstructionsOnly && !hasPrescriptionWithoutInstructions(visit)) return false;
    if (missingPrescriptionOnly && hasRecordedPrescription(visit)) return false;
    if (missingFollowUpOnly && hasRecordedFollowUp(visit)) return false;
    if (missingAssessmentOnly && hasClinicalAssessment(visit)) return false;
    if (missingComplaintOnly && hasRecordedComplaint(visit)) return false;
    if (incompleteClinicalRecordOnly && hasCompleteClinicalRecord(visit)) return false;
    return true;
  }).sort((a, b) => {
    const aDate = visitTimestamp(a);
    const bDate = visitTimestamp(b);
    // Keep undated visits after dated visits in either sort direction.
    if (aDate === null && bDate !== null) return 1;
    if (bDate === null && aDate !== null) return -1;
    if (aDate !== bDate) return historySort === "oldest" ? (aDate ?? 0) - (bDate ?? 0) : (bDate ?? 0) - (aDate ?? 0);
    return String(a.id).localeCompare(String(b.id), undefined, { numeric: true });
  });

  const filteredCompletedCount = filteredVisits.filter((visit) => visit.status === "CONSULTATION_COMPLETED").length;
  const filteredPrescriptionCount = filteredVisits.filter(hasRecordedPrescription).length;
  const filteredFollowUpCount = filteredVisits.filter(hasRecordedFollowUp).length;
  const activeHistoryFilterLabels = [
    [prescriptionsOnly, "Prescriptions only"], [followUpsOnly, "Follow-ups only"],
    [followUpDateOnly, "Follow-up date recorded"], [followUpInstructionsOnly, "Follow-up instructions recorded"],
    [allergiesOnly, "Recorded allergies only"], [documentsOnly, "Visits with documents"],
    [diagnosisOnly, "Visits with diagnosis"], [missingDiagnosisOnly, "Missing diagnosis"],
    [managementPlanOnly, "Management plan recorded"], [medicationInstructionsOnly, "Medication instructions recorded"],
    [clinicalAssessmentOnly, "Clinical assessment recorded"], [complaintOnly, "Complaint recorded"],
    [missingDocumentsOnly, "No documents recorded"], [noRecordedAllergiesOnly, "No allergy record"],
    [completeClinicalRecordOnly, "Diagnosis and plan recorded"], [ayushVisitsOnly, "AYUSH visits only"],
    [nonAyushVisitsOnly, "Non-AYUSH visits only"], [upcomingFollowUpsOnly, "Upcoming follow-ups"],
    [overdueFollowUpsOnly, "Overdue follow-ups"], [prescriptionsMissingInstructionsOnly, "Prescription missing instructions"],
    [missingPrescriptionOnly, "No prescription recorded"], [missingFollowUpOnly, "No follow-up recorded"],
    [missingAssessmentOnly, "Missing clinical assessment"], [missingComplaintOnly, "Missing complaint"],
    [incompleteClinicalRecordOnly, "Incomplete diagnosis or plan"],
  ].filter(([enabled]) => enabled).map(([, label]) => label);
  const printScopeParts = [
    historyFilter !== "all" ? `Status: ${historyFilter}` : "All statuses",
    historyFrom || historyTo ? `Dates: ${historyFrom || "any"} to ${historyTo || "any"}` : "Any date",
    historyDepartment !== "all" ? `Department: ${historyDepartment}` : "All departments",
    historyDoctor !== "all" ? `Doctor: ${historyDoctor}` : "All doctors",
    historySearch.trim() ? `Search: ${historySearch.trim()}` : "No search term",
    historySort === "oldest" ? "Sort: oldest first" : "Sort: newest first",
    ...activeHistoryFilterLabels,
  ];
  const printScopeSummary = printScopeParts.join(" · ");

  const resetHistoryFilters = () => {
    setHistoryFilter("all");
    setHistorySearch("");
    setHistoryFrom("");
    setHistoryTo("");
    setHistorySort("newest");
    setPrescriptionsOnly(false);
    setFollowUpsOnly(false);
    setFollowUpDateOnly(false);
    setFollowUpInstructionsOnly(false);
    setAllergiesOnly(false);
    setDocumentsOnly(false);
    setDiagnosisOnly(false);
    setMissingDiagnosisOnly(false);
    setManagementPlanOnly(false);
    setMedicationInstructionsOnly(false);
    setClinicalAssessmentOnly(false);
    setComplaintOnly(false);
    setMissingDocumentsOnly(false);
    setNoRecordedAllergiesOnly(false);
    setCompleteClinicalRecordOnly(false);
    setAyushVisitsOnly(false);
    setNonAyushVisitsOnly(false);
    setUpcomingFollowUpsOnly(false);
    setOverdueFollowUpsOnly(false);
    setPrescriptionsMissingInstructionsOnly(false);
    setMissingPrescriptionOnly(false);
    setMissingFollowUpOnly(false);
    setMissingAssessmentOnly(false);
    setMissingComplaintOnly(false);
    setIncompleteClinicalRecordOnly(false);
    setHistoryDepartment("all");
    setHistoryDoctor("all");
    setAllExpanded(false);
    setOpenId(patient.id);
  };
  const activeHistoryFilterCount = [historyFilter !== "all", Boolean(historySearch.trim()), Boolean(historyFrom), Boolean(historyTo), historySort !== "newest", prescriptionsOnly, followUpsOnly, followUpDateOnly, followUpInstructionsOnly, allergiesOnly, documentsOnly, diagnosisOnly, missingDiagnosisOnly, managementPlanOnly, medicationInstructionsOnly, clinicalAssessmentOnly, complaintOnly, missingDocumentsOnly, noRecordedAllergiesOnly, completeClinicalRecordOnly, ayushVisitsOnly, nonAyushVisitsOnly, upcomingFollowUpsOnly, overdueFollowUpsOnly, prescriptionsMissingInstructionsOnly, missingPrescriptionOnly, missingFollowUpOnly, missingAssessmentOnly, missingComplaintOnly, incompleteClinicalRecordOnly, historyDepartment !== "all", historyDoctor !== "all"].filter(Boolean).length;
  const applyHistoryDatePreset = (days) => {
    if (days === null) { setHistoryFrom(""); setHistoryTo(""); return; }
    const today = new Date();
    const to = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
    if (days === "year") {
      setHistoryFrom(`${today.getFullYear()}-01-01`);
      setHistoryTo(to);
      return;
    }
    const fromDate = new Date(today);
    fromDate.setDate(fromDate.getDate() - days + 1);
    const from = `${fromDate.getFullYear()}-${String(fromDate.getMonth() + 1).padStart(2, "0")}-${String(fromDate.getDate()).padStart(2, "0")}`;
    setHistoryFrom(from);
    setHistoryTo(to);
  };

  const exportHistoryCsv = (records = filteredVisits, exportLabel = "shown visits") => {
    setCsvExportMessage("");
    try {
    const fields = ["Patient Name", "Patient ID", "ABHA ID", "Visit ID", "Date", "Status", "Care System", "Department", "Doctor", "Complaint", "Clinical Assessment", "Diagnosis", "Management Plan", "Record Completeness", "Medications", "Follow-up", "Allergies", "Documents"];
    const csvCell = (value) => {
      let safeValue = String(value ?? "");
      if (/^[\s\u0000-\u001f]*[=+\-@]/.test(safeValue)) safeValue = `'${safeValue}`;
      return `"${safeValue.replace(/"/g, '""')}"`;
    };
    const rows = records.map((visit) => [
      patient.name || "",
      patient.patientId || "",
      patient.abhaId || "",
      visit.id,
      visit.consultation?.completedAt || visit.createdAt || "",
      visit.status,
      isAyush(visit) ? "AYUSH" : "Non-AYUSH",
      visit.department || "",
      visit.assignedDoctor || visit.doctor || "",
      visit.complaint || "",
      visit.consultation?.assessment || "",
      visit.consultation?.diagnosis || "",
      visit.consultation?.description || visit.consultation?.plan || "",
      hasCompleteClinicalRecord(visit) ? "Diagnosis and plan recorded" : "Diagnosis or plan incomplete",
      (visit.consultation?.medications || []).map((med) => [med?.name, med?.dose, med?.frequency, med?.duration, med?.instructions].filter(Boolean).join(" / ")).filter(Boolean).join("; "),
      [visit.consultation?.followUpDate, visit.consultation?.followUpInstruction].filter(Boolean).join(" — "),
      recordedAllergyNames(visit).join("; "),
      documentNames(visit).join("; "),
    ]);
    const csv = [fields, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n");
    const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    const exportStamp = new Date().toISOString().replace(/[:.]/g, "-");
    link.download = `patient-history-${String(patient.id).replace(/[^a-zA-Z0-9_-]/g, "_")}-${exportStamp}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setCsvExportMessage(`CSV export started for ${records.length} ${records.length === 1 ? "visit" : "visits"} (${exportLabel}).`);
    } catch (error) {
      setCsvExportMessage("CSV export could not be started. Please try again.");
    }
  };

  const copyFilteredHistorySummary = async () => {
    const summary = filteredVisits.map((visit) => [
      `${formatVisitDate(visit)} | Case ${visit.id} | ${visit.status === "CONSULTATION_COMPLETED" ? "Completed" : statusLabel(visit.status)}`,
      `Department: ${visit.department || "Not recorded"}`,
      `Doctor: ${visit.assignedDoctor || visit.doctor || "Not recorded"}`,
      `Care system: ${isAyush(visit) ? "AYUSH" : "Non-AYUSH"}`,
      `Complaint: ${visit.complaint || "Not recorded"}`,
      `Clinical assessment: ${visit.consultation?.assessment || "Not recorded"}`,
      `Diagnosis: ${visit.consultation?.diagnosis || "Not recorded"}`,
      `Management plan: ${visit.consultation?.description || visit.consultation?.plan || "Not recorded"}`,
      `Medications: ${(visit.consultation?.medications || []).map((med) => [med?.name, med?.dose, med?.frequency, med?.duration, med?.instructions].filter(Boolean).join(" / ")).filter(Boolean).join("; ") || "Not recorded"}`,
      `Allergies: ${recordedAllergyNames(visit).join("; ") || "No allergy record"}`,
      `Documents: ${documentNames(visit).join("; ") || "None recorded"}`,
      `Follow-up: ${[visit.consultation?.followUpDate, visit.consultation?.followUpInstruction].filter(Boolean).join(" — ") || "Not recorded"}`,
    ].join("\n")).join("\n\n");
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard API unavailable");
      await navigator.clipboard.writeText(`Patient history summary — ${patient.name}\n${summary}`);
      setCsvExportMessage(`Copied ${filteredVisits.length} visit summaries to clipboard.`);
    } catch (error) {
      setCsvExportMessage("Could not copy the history summary. Check browser clipboard permissions.");
    }
  };

  return (
    <div className="overlay"><section className="modal review-modal" role="dialog" aria-modal="true">
      <button className="modal-close" onClick={close} aria-label="Close dialog">×</button>
      <h2>Patient History — {patient.name}</h2>
      <div className="history-print-header">
        <h2>Patient History — {patient.name}</h2>
        <p>Patient ID: {patient.patientId || "Not recorded"} · Case ID: {patient.id}</p>
        <p>Prepared: {new Date().toLocaleString()}</p>
        <p>Included records: {filteredVisits.length} of {visits.length}</p>
        <p>View scope: {printScopeSummary}</p>
      </div>
      {visits.length <= 1 ? (
        <p className="muted-line">First recorded consultation for this patient in the system.</p>
      ) : (
        <p className="human-loop-note">{visits.length} visits on record. Previous medical history remains available for continuity of care.</p>
      )}
      <section className="history-summary-grid" aria-label="Patient history summary">
        <div className="history-summary-card"><strong>{visits.length}</strong><span>Total visits</span></div>
        <div className="history-summary-card"><strong>{completedVisits.length}</strong><span>Completed</span></div>
        <div className="history-summary-card"><strong>{prescriptionVisitCount}</strong><span>Visits with prescriptions</span></div>
        <div className="history-summary-card"><strong>{followUpVisitCount}</strong><span>Follow-ups recorded</span></div>
        <div className="history-summary-card"><strong>{allergyVisitCount}</strong><span>Visits with allergies</span></div>
        <div className="history-summary-card"><strong>{documentVisitCount}</strong><span>Visits with documents</span></div>
        <div className="history-summary-card"><strong>{diagnosisVisitCount}</strong><span>Visits with diagnosis</span></div>
        <div className="history-summary-card"><strong>{followUpInstructionCount}</strong><span>Visits with follow-up instructions</span></div>
        <div className="history-summary-card"><strong>{managementPlanVisitCount}</strong><span>Visits with management plan</span></div>
        <div className="history-summary-card"><strong>{medicationInstructionVisitCount}</strong><span>Visits with medication instructions</span></div>
      </section>
      <section className="history-summary-grid history-filtered-summary" aria-label="Filtered visit summary">
        <div className="history-summary-card"><strong>{filteredVisits.length}</strong><span>Shown visits</span></div>
        <div className="history-summary-card"><strong>{filteredCompletedCount}</strong><span>Shown completed</span></div>
        <div className="history-summary-card"><strong>{filteredPrescriptionCount}</strong><span>Shown with prescriptions</span></div>
        <div className="history-summary-card"><strong>{filteredFollowUpCount}</strong><span>Shown with follow-ups</span></div>
      </section>
      <div className="history-controls">
        <label className="history-search-label" htmlFor="patient-history-search">Search visit history</label>
        <div className="history-search-row">
          <input id="patient-history-search" type="search" value={historySearch} onChange={(event) => setHistorySearch(event.target.value)} placeholder="Search case ID, complaint, diagnosis, doctor, allergy or document…" />
          {historySearch && <button type="button" className="history-utility-button" onClick={() => setHistorySearch("")}>Clear search</button>}
        </div>
        <div className="history-filter-tabs" role="group" aria-label="Filter patient visits">
          <button type="button" className={historyFilter === "all" ? "active" : ""} aria-pressed={historyFilter === "all"} onClick={() => setHistoryFilter("all")}>All visits</button>
          <button type="button" className={historyFilter === "completed" ? "active" : ""} aria-pressed={historyFilter === "completed"} onClick={() => setHistoryFilter("completed")}>Completed</button>
          <button type="button" className={historyFilter === "in-progress" ? "active" : ""} aria-pressed={historyFilter === "in-progress"} onClick={() => setHistoryFilter("in-progress")}>In progress</button>
          <button type="button" className={historyFilter === "current" ? "active" : ""} aria-pressed={historyFilter === "current"} onClick={() => setHistoryFilter("current")}>Current case</button>
        </div>
        <div className="history-extra-filters">
          <label>From <input type="date" value={historyFrom} max={historyTo || undefined} onChange={(event) => setHistoryFrom(event.target.value)} /></label>
          <label>To <input type="date" value={historyTo} min={historyFrom || undefined} onChange={(event) => setHistoryTo(event.target.value)} /></label>
          <label>Sort <select value={historySort} onChange={(event) => setHistorySort(event.target.value)}><option value="newest">Newest first</option><option value="oldest">Oldest first</option></select>{historySort !== "newest" && <button type="button" className="history-inline-clear" onClick={() => setHistorySort("newest")}>Reset sort</button>}</label>
          <label>Department <select value={historyDepartment} onChange={(event) => setHistoryDepartment(event.target.value)}><option value="all">All departments</option>{historyDepartments.map((department) => <option key={department} value={department}>{department}</option>)}</select>{historyDepartment !== "all" && <button type="button" className="history-inline-clear" onClick={() => setHistoryDepartment("all")}>Clear department</button>}</label>
          <label>Doctor <select value={historyDoctor} onChange={(event) => setHistoryDoctor(event.target.value)}><option value="all">All doctors</option>{historyDoctors.map((doctor) => <option key={doctor} value={doctor}>{doctor}</option>)}</select>{historyDoctor !== "all" && <button type="button" className="history-inline-clear" onClick={() => setHistoryDoctor("all")}>Clear doctor</button>}</label>
        </div>
        <div className="history-date-presets" role="group" aria-label="Quick date ranges">
          <span>Quick range:</span>
          <button type="button" className="history-utility-button" onClick={() => applyHistoryDatePreset(30)}>Last 30 days</button>
          <button type="button" className="history-utility-button" onClick={() => applyHistoryDatePreset(90)}>Last 90 days</button>
          <button type="button" className="history-utility-button" onClick={() => applyHistoryDatePreset("year")}>This year</button>
          <button type="button" className="history-utility-button" onClick={() => applyHistoryDatePreset(null)}>Any date</button>
          {(historyFrom || historyTo) && <button type="button" className="history-utility-button" onClick={() => { setHistoryFrom(""); setHistoryTo(""); }}>Clear date range</button>}
        </div>
        <div className="history-filter-tabs history-flag-filters" role="group" aria-label="Additional visit filters">
          <button type="button" className={prescriptionsOnly ? "active" : ""} aria-pressed={prescriptionsOnly} onClick={() => { setPrescriptionsOnly((value) => !value); setMissingPrescriptionOnly(false); }}>Prescriptions only</button>
          <button type="button" className={followUpsOnly ? "active" : ""} aria-pressed={followUpsOnly} onClick={() => { setFollowUpsOnly((value) => !value); setMissingFollowUpOnly(false); }}>Follow-ups only</button>
          <button type="button" className={followUpDateOnly ? "active" : ""} aria-pressed={followUpDateOnly} onClick={() => setFollowUpDateOnly((value) => !value)}>Follow-up date recorded</button>
          <button type="button" className={followUpInstructionsOnly ? "active" : ""} aria-pressed={followUpInstructionsOnly} onClick={() => setFollowUpInstructionsOnly((value) => !value)}>Follow-up instructions recorded</button>
          <button type="button" className={allergiesOnly ? "active" : ""} aria-pressed={allergiesOnly} onClick={() => setAllergiesOnly((value) => !value)}>Recorded allergies only</button>
          <button type="button" className={documentsOnly ? "active" : ""} aria-pressed={documentsOnly} onClick={() => setDocumentsOnly((value) => !value)}>Visits with documents</button>
          <button type="button" className={diagnosisOnly ? "active" : ""} aria-pressed={diagnosisOnly} onClick={() => setDiagnosisOnly((value) => !value)}>Visits with diagnosis</button>
          <button type="button" className={missingDiagnosisOnly ? "active" : ""} aria-pressed={missingDiagnosisOnly} onClick={() => setMissingDiagnosisOnly((value) => !value)}>Missing diagnosis</button>
          <button type="button" className={managementPlanOnly ? "active" : ""} aria-pressed={managementPlanOnly} onClick={() => setManagementPlanOnly((value) => !value)}>Management plan recorded</button>
          <button type="button" className={medicationInstructionsOnly ? "active" : ""} aria-pressed={medicationInstructionsOnly} onClick={() => setMedicationInstructionsOnly((value) => !value)}>Medication instructions recorded</button>
          <button type="button" className={clinicalAssessmentOnly ? "active" : ""} aria-pressed={clinicalAssessmentOnly} onClick={() => { setClinicalAssessmentOnly((value) => !value); setMissingAssessmentOnly(false); }}>Clinical assessment recorded</button>
          <button type="button" className={complaintOnly ? "active" : ""} aria-pressed={complaintOnly} onClick={() => { setComplaintOnly((value) => !value); setMissingComplaintOnly(false); }}>Complaint recorded</button>
          <button type="button" className={missingDocumentsOnly ? "active" : ""} aria-pressed={missingDocumentsOnly} onClick={() => setMissingDocumentsOnly((value) => !value)}>No documents recorded</button>
          <button type="button" className={noRecordedAllergiesOnly ? "active" : ""} aria-pressed={noRecordedAllergiesOnly} onClick={() => setNoRecordedAllergiesOnly((value) => !value)}>No allergy record</button>
          <button type="button" className={completeClinicalRecordOnly ? "active" : ""} aria-pressed={completeClinicalRecordOnly} onClick={() => setCompleteClinicalRecordOnly((value) => !value)}>Diagnosis and plan recorded</button>
          <button type="button" className={ayushVisitsOnly ? "active" : ""} aria-pressed={ayushVisitsOnly} onClick={() => { setAyushVisitsOnly((value) => !value); setNonAyushVisitsOnly(false); }}>AYUSH visits only</button>
          <button type="button" className={nonAyushVisitsOnly ? "active" : ""} aria-pressed={nonAyushVisitsOnly} onClick={() => { setNonAyushVisitsOnly((value) => !value); setAyushVisitsOnly(false); }}>Non-AYUSH visits only</button>
          <button type="button" className={upcomingFollowUpsOnly ? "active" : ""} aria-pressed={upcomingFollowUpsOnly} onClick={() => setUpcomingFollowUpsOnly((value) => !value)}>Upcoming follow-ups</button>
          <button type="button" className={overdueFollowUpsOnly ? "active" : ""} aria-pressed={overdueFollowUpsOnly} onClick={() => setOverdueFollowUpsOnly((value) => !value)}>Overdue follow-ups</button>
          <button type="button" className={prescriptionsMissingInstructionsOnly ? "active" : ""} aria-pressed={prescriptionsMissingInstructionsOnly} onClick={() => setPrescriptionsMissingInstructionsOnly((value) => !value)}>Prescription missing instructions</button>
          <button type="button" className={missingPrescriptionOnly ? "active" : ""} aria-pressed={missingPrescriptionOnly} onClick={() => { setMissingPrescriptionOnly((value) => !value); setPrescriptionsOnly(false); }}>No prescription recorded</button>
          <button type="button" className={missingFollowUpOnly ? "active" : ""} aria-pressed={missingFollowUpOnly} onClick={() => { setMissingFollowUpOnly((value) => !value); setFollowUpsOnly(false); }}>No follow-up recorded</button>
          <button type="button" className={missingAssessmentOnly ? "active" : ""} aria-pressed={missingAssessmentOnly} onClick={() => { setMissingAssessmentOnly((value) => !value); setClinicalAssessmentOnly(false); }}>Missing clinical assessment</button>
          <button type="button" className={missingComplaintOnly ? "active" : ""} aria-pressed={missingComplaintOnly} onClick={() => { setMissingComplaintOnly((value) => !value); setComplaintOnly(false); }}>Missing complaint</button>
          <button type="button" className={incompleteClinicalRecordOnly ? "active" : ""} aria-pressed={incompleteClinicalRecordOnly} onClick={() => setIncompleteClinicalRecordOnly((value) => !value)}>Incomplete diagnosis or plan</button>
        </div>
        <div className="history-reset-row">
          <span role="status" aria-live="polite">{activeHistoryFilterCount} active {activeHistoryFilterCount === 1 ? "filter" : "filters"}</span>
          <button type="button" className="history-utility-button" onClick={resetHistoryFilters} disabled={activeHistoryFilterCount === 0}>Reset all filters</button>
        </div>
        <div className="history-export-actions">
          <button type="button" className="history-utility-button" onClick={() => exportHistoryCsv(filteredVisits, "shown visits")} disabled={filteredVisits.length === 0}>Export shown visits (CSV)</button>
          <button type="button" className="history-utility-button" onClick={() => exportHistoryCsv(visits, "all visits")} disabled={visits.length === 0}>Export all visits (CSV)</button>
          <button type="button" className="history-utility-button" onClick={copyFilteredHistorySummary} disabled={filteredVisits.length === 0}>Copy shown summary</button>
          <button type="button" className="history-utility-button" onClick={() => window.print()}>Print history</button>
        </div>
        {activeHistoryFilterLabels.length > 0 && <p className="history-export-status" aria-label="Active history filters">Active filters: {activeHistoryFilterLabels.join(" · ")}</p>}
        <p className="history-export-status" role="status" aria-live="polite">{csvExportMessage}</p>
      </div>
      {latestVisit && previousVisit && (
        <section className="clinical-box history-comparison" aria-label="Latest and previous visit comparison">
          <h3>Latest vs Previous Visit</h3>
          <div className="review-detail"><span>Latest complaint</span><b>{latestVisit.complaint || "Not recorded"}</b></div>
          <div className="review-detail"><span>Previous complaint</span><b>{previousVisit.complaint || "Not recorded"}</b></div>
          <div className="review-detail"><span>Latest diagnosis</span><b>{latestVisit.consultation?.diagnosis || "Not recorded"}</b></div>
          <div className="review-detail"><span>Previous diagnosis</span><b>{previousVisit.consultation?.diagnosis || "Not recorded"}</b></div>
          <small className="human-loop-note">Comparison displays recorded visit details only; it does not infer clinical improvement or deterioration.</small>
        </section>
      )}
      <div className="history-timeline-toolbar">
        <span role="status" aria-live="polite">Showing {filteredVisits.length} of {visits.length} {visits.length === 1 ? "visit" : "visits"}</span>
        {filteredVisits.length > 0 && <button type="button" className="history-utility-button" onClick={() => { if (allExpanded) { setAllExpanded(false); setOpenId(null); } else { setAllExpanded(true); } }}>{allExpanded ? "Collapse all" : "Expand all"}</button>}
      </div>
      <div className="visit-timeline">
        {filteredVisits.length === 0 && (
          <div className="history-no-results" role="status">
            {visits.length === 0 ? (
              <p>No previous visit records are available for this patient.</p>
            ) : (
              <>
                <p>No visits match this search or filter.</p>
                <button type="button" className="history-utility-button" onClick={resetHistoryFilters}>Clear search and all filters</button>
              </>
            )}
          </div>
        )}
        {filteredVisits.map((visit) => {
          const isOpen = allExpanded || openId === visit.id;
          const isAyushVisit = isAyush(visit);
          const dateLabel = formatVisitDate(visit);
          const visitPanelId = `history-visit-${String(visit.id).replace(/[^a-zA-Z0-9_-]/g, "_")}`;
          const recordedAllergies = recordedAllergyNames(visit);
          return (
            <article className="visit-entry" key={visit.id}>
              <button className="visit-entry-head" aria-expanded={isOpen} aria-controls={visitPanelId} aria-label={`${isOpen ? "Collapse" : "Expand"} ${visit.department || "General OPD"} visit, case ${visit.id}, ${dateLabel}`} onClick={() => { setAllExpanded(false); setOpenId(isOpen ? null : visit.id); }}>
                <span>{isOpen ? "▼" : "▶"}</span>
                <div>
                  <b>{isAyushVisit ? "🌿 " : ""}{visit.department || "General OPD"} Consultation</b>
                  <small>{visit.complaint || "Not provided"} · {visit.assignedDoctor || visit.doctor || "—"} · Case {visit.id} · {dateLabel}</small>
                <span className="visit-entry-tags">
                  {hasRecordedPrescription(visit) && <small className="visit-info-tag">Prescription</small>}
                  {hasRecordedFollowUp(visit) && <small className="visit-info-tag">Follow-up</small>}
                  {String(visit.consultation?.diagnosis || "").trim() && <small className="visit-info-tag">Diagnosis</small>}
                  {documentNames(visit).length > 0 && <small className="visit-info-tag">Documents</small>}
                  {recordedAllergies.length > 0 && <small className="visit-info-tag visit-info-tag-alert">Allergy</small>}
                  {hasRecordedManagementPlan(visit) && <small className="visit-info-tag">Management plan</small>}
                  {hasMedicationInstructions(visit) && <small className="visit-info-tag">Medication instructions</small>}
                </span>
                </div>
                <span className={visit.status === "CONSULTATION_COMPLETED" ? "confirmed-status" : "badge-warn"}>
                  {visit.status === "CONSULTATION_COMPLETED" ? "✓ Completed" : statusLabel(visit.status)}
                </span>
              </button>
              <div className="visit-entry-body" id={visitPanelId} hidden={!isOpen}>
                  <div className="review-detail"><span>Date</span><b>{dateLabel}{visit.status !== "CONSULTATION_COMPLETED" ? " · In progress" : ""}</b></div>
                  <div className="review-detail"><span>Doctor</span><b>{visit.assignedDoctor || visit.doctor || "—"}</b></div>
                  <div className="review-detail"><span>Department</span><b>{visit.department || "General OPD"}</b></div>
                  <div className="review-detail"><span>Complaint</span><b>{visit.complaint || "Not provided"}</b></div>
                  {visit.status === "CONSULTATION_COMPLETED" && (
                    <>
                      <div className="review-detail"><span>Clinical Assessment</span><b>{visit.consultation?.assessment || "Not provided"}</b></div>
                      <div className="review-detail"><span>Diagnosis / Impression</span><b>{visit.consultation?.diagnosis || "Not provided"}</b></div>
                      <div className="review-detail"><span>Management Plan</span><b>{visit.consultation?.description || visit.consultation?.plan || "Not recorded"}</b></div>
                      {Array.isArray(visit.consultation?.medications) && visit.consultation.medications.length > 0 && (
                        <div className="review-detail"><span>Prescription History</span><b>{visit.consultation.medications.filter((med) => med && Object.values(med).some((value) => value && value !== "DOCTOR")).map((med) => [med.name, med.dose, med.frequency, med.duration, med.instructions].filter(Boolean).join(" — ")).filter(Boolean).join("; ") || "No medication details recorded"}</b></div>
                      )}
                      {visit.consultation?.followUpDate && (
                        <div className="review-detail"><span>Follow-up</span><b>{visit.consultation.followUpDate}{visit.consultation.followUpInstruction ? ` — ${visit.consultation.followUpInstruction}` : ""}</b></div>
                      )}
                      {recordedAllergies.length > 0 && (
                        <div className="review-detail"><span>Recorded allergies</span><b className="allergy">{recordedAllergies.join(", ")}</b></div>
                      )}
                    </>
                  )}
                  {documentNames(visit).length > 0 && (
                    <div className="review-detail"><span>Documents</span><b>{documentNames(visit).join(", ")}</b></div>
                  )}
              </div>
            </article>
          );
        })}
      </div>
    </section></div>
  );
}

// Assigned → In Consultation → Completed, at a glance.
function MiniPipeline({ status }) {
  const steps = ["Assigned", "In Consultation", "Completed"];
  const stageIndex = status === "CONSULTATION_COMPLETED" ? 2 : status === "IN_CONSULTATION" ? 1 : 0;
  return <div className="status-pipeline doctor-pipeline">
    {steps.map((label, i) => <div className={"pipeline-step" + (i < stageIndex ? " done" : i === stageIndex ? " current" : "")} key={label}>
      <span className="pipeline-dot">{i < stageIndex ? "✓" : i === stageIndex ? "●" : "○"}</span>
      <small>{label}</small>
    </div>)}
  </div>;
}

function ConsultationForm({ ayush, consult, setConsult, onComplete, onSaveDraft, onCancel }) {
  const update = (key) => (e) => setConsult((c) => ({ ...c, [key]: e.target.value }));

  const addMedication = () => {
    setConsult((c) => ({
      ...c,
      medications: [
        ...(Array.isArray(c.medications) ? c.medications : []),
        { name: "", dose: "", frequency: "", duration: "", instructions: "", source: "DOCTOR" },
      ],
    }));
  };

  const updateMedication = (index, key) => (e) => {
    const value = e.target.value;
    setConsult((c) => ({
      ...c,
      medications: (c.medications || []).map((med, i) => i === index ? { ...med, [key]: value, source: "DOCTOR" } : med),
    }));
  };

  const removeMedication = (index) => {
    setConsult((c) => ({
      ...c,
      medications: (c.medications || []).filter((_, i) => i !== index),
    }));
  };

  const medications = Array.isArray(consult.medications) ? consult.medications : [];

  return (
    <section className="consultation-panel doctor-consultation-form">
      <div className="consultation-form-header">
        <div>
          <span className="landing-eyebrow">CONSULTATION ENTRY</span>
          <h2 className="review-section-title">{ayush ? "Ayurvedic Consultation" : "Doctor Consultation"}</h2>
          <p className="human-loop-note">Description and medications are optional. Final clinical decisions remain with the physician / Vaidya.</p>
        </div>
        <span className="optional-badge">All fields optional</span>
      </div>

      <div className="consultation-section-heading">Clinical Description / Management Plan <span>(Optional)</span></div>
      <textarea
        className="consultation-description"
        value={consult.description || ""}
        onChange={update("description")}
        placeholder="Enter clinical description, management plan, lifestyle advice or follow-up guidance. (Optional)"
        aria-label="Clinical description or management plan"
      />

      <div className="consultation-section-heading medication-heading">
        <span>Active Formulations &amp; Medications <span>(Optional)</span></span>
        <button type="button" className="btn btn-outline btn-sm" onClick={addMedication}>＋ Add Medication</button>
      </div>

      <div className="medication-table-wrap">
        <table className="medication-table">
          <thead>
            <tr>
              <th>Medicine / Formulation</th>
              <th>Dose</th>
              <th>Frequency</th>
              <th>Duration</th>
              <th>Instructions</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {medications.length === 0 ? (
              <tr>
                <td colSpan="6" className="medication-empty">No medications added. Medication entry is optional.</td>
              </tr>
            ) : medications.map((med, index) => (
              <tr key={`med-${index}`}>
                <td><input value={med.name || ""} onChange={updateMedication(index, "name")} placeholder="Medicine / formulation (Optional)" /></td>
                <td><input value={med.dose || ""} onChange={updateMedication(index, "dose")} placeholder="Dose" /></td>
                <td><input value={med.frequency || ""} onChange={updateMedication(index, "frequency")} placeholder="Frequency" /></td>
                <td><input value={med.duration || ""} onChange={updateMedication(index, "duration")} placeholder="Duration" /></td>
                <td><input value={med.instructions || ""} onChange={updateMedication(index, "instructions")} placeholder="Instructions (Optional)" /></td>
                <td><button type="button" className="medication-remove" onClick={() => removeMedication(index)}>Remove</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="medication-add-row">
        <span>Use <b>＋ Add Medication</b> to add another optional prescription row.</span>
        <span className="doctor-form-note">Doctor / Vaidya verification required</span>
      </div>

      <div className="consultation-disclaimer">
        <span aria-hidden="true">ⓘ</span>
        <span>All fields in this consultation section are optional. Final prescription and clinical decisions are made by the physician / Vaidya.</span>
      </div>

      <div className="review-actions consultation-form-actions">
        <button className="btn btn-outline" onClick={onCancel}>Cancel</button>
        <button className="btn btn-outline" onClick={onSaveDraft}>Save Draft</button>
        <button className="btn btn-primary" onClick={onComplete}>✓ Save Consultation</button>
      </div>
    </section>
  );
}

function Sources({ patient, close }) {
  const docs = documentNames(patient);
  const answers = patient.intake?.answers || [];
  return <div className="overlay"><section className="modal source-modal" role="dialog" aria-modal="true">
    <button className="modal-close" onClick={close} aria-label="Close dialog">×</button>
    <h2>Clinical Data Origin &amp; Audit Trail — Case #{patient.id}</h2>
    <article className="source-card">
      <h3>Patient Responses</h3>
      {answers.length ? <ul>{answers.map((a,i)=><li key={`${a.questionId}-${i}`}><b>{a.questionId}:</b> {Array.isArray(a.value)?a.value.join(', '):String(a.value)} · <span>Source: {a.source || 'PATIENT'}</span></li>)}</ul> : <p>No normalized patient responses recorded.</p>}
    </article>
    {patient.redFlags?.length > 0 && <article className="source-card"><h3>Red Flags</h3><p>{patient.redFlags.join(', ')}</p><span className="verification-badge">Source: Safety Screening Rules</span></article>}
    {docs.length > 0 && <article className="source-card">
      <h3>Uploaded Documents</h3><p><b>Source Type:</b> Uploaded Record</p><ul>{docs.map(name=><li key={name}>📄 {name}</li>)}</ul><span className="ocr-tag">Demo OCR / Extracted Data · Requires Physician Validation</span>
    </article>}
    {patient.consultation && <article className="source-card"><h3>Doctor Consultation</h3><p><b>Description / Management Plan:</b> {patient.consultation.description || patient.consultation.plan || 'Not recorded'}</p>{Array.isArray(patient.consultation.medications) && patient.consultation.medications.length > 0 && <p><b>Medications:</b> {patient.consultation.medications.map((med) => med.name).filter(Boolean).join(', ') || 'Not recorded'}</p>}<span className="verification-badge">Source: Doctor</span></article>}
  </section></div>;
}
