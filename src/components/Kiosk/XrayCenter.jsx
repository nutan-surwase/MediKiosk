import { useEffect, useState } from "react";
import { useDemo } from "../../context/DemoContext.jsx";
import {
  BODY_PARTS, loadXrayRequests, saveXrayRequest, requestsForCase,
  openReport, downloadReport, reportFileName,
} from "../../services/xrayService.js";

// X-Ray request + report card. Shown on the same page after the case is
// confirmed, for both walk-in ("I am in the hospital") and pre-registered
// ("I am at home") patients.
const STEPS = ["Requested", "X-ray done", "Report ready"];
const STEP_INDEX = { REQUESTED: 0, BOOKED: 0, DONE: 1, REPORT_READY: 2 };
const SLOTS = ["09:00 - 10:00", "10:00 - 11:00", "11:00 - 12:00", "14:00 - 15:00", "15:00 - 16:00"];
const MAX_UPLOAD = 900 * 1024;

// Clickable body map: each region is a tappable/keyboard-focusable shape.
const REGIONS = [
  { part: "Head / Skull", el: <circle cx="100" cy="30" r="22" /> },
  { part: "Neck", el: <rect x="91" y="52" width="18" height="14" rx="4" /> },
  { part: "Chest", el: <rect x="66" y="68" width="68" height="52" rx="10" /> },
  { part: "Abdomen", el: <rect x="70" y="122" width="60" height="48" rx="10" /> },
  { part: "Left Arm / Shoulder", el: <rect x="30" y="68" width="30" height="100" rx="14" /> },
  { part: "Right Arm / Shoulder", el: <rect x="140" y="68" width="30" height="100" rx="14" /> },
  { part: "Left Knee / Leg", el: <rect x="70" y="174" width="26" height="120" rx="12" /> },
  { part: "Right Knee / Leg", el: <rect x="104" y="174" width="26" height="120" rx="12" /> },
];

function BodyMap({ value, onPick }) {
  return (
    <svg viewBox="0 0 200 300" className="xray-body" role="group" aria-label="Body map. Tap the body part for the X-ray">
      {REGIONS.map(({ part, el }) => (
        <g key={part} className={"xray-region" + (value === part ? " active" : "")} role="button" tabIndex={0}
          aria-label={part} aria-pressed={value === part}
          onClick={() => onPick(part)}
          onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onPick(part); } }}>
          <title>{part}</title>{el}
        </g>
      ))}
      <path className="xray-spine" d="M100 68 V170" />
    </svg>
  );
}

export default function XrayCenter({ caseId, patientName, defaultLocation = "hospital" }) {
  const { cases, updateCase } = useDemo();
  const [location, setLocation] = useState(defaultLocation);
  const [bodyPart, setBodyPart] = useState("");
  const [slotDate, setSlotDate] = useState("");
  const [slot, setSlot] = useState(SLOTS[0]);
  const [requests, setRequests] = useState(() => requestsForCase(caseId));
  const [message, setMessage] = useState("");

  useEffect(() => { setRequests(requestsForCase(caseId)); }, [caseId]);

  const today = new Date().toISOString().slice(0, 10);
  const refresh = (req) => { saveXrayRequest(req); setRequests(requestsForCase(caseId)); };
  const uid = () => "XR-" + String(Date.now()).slice(-6) + Math.floor(Math.random() * 90 + 10);

  const request = () => {
    setMessage("");
    if (!bodyPart) { setMessage("Please tap the body part on the picture first."); return; }
    if (location === "home" && !slotDate) { setMessage("Please choose a date for your X-ray appointment."); return; }
    const n = loadXrayRequests().length + 1;
    refresh({
      id: uid(), caseId, patientName, location, bodyPart, createdAt: new Date().toISOString(),
      status: location === "home" ? "BOOKED" : "REQUESTED",
      room: location === "hospital" ? "Radiology Room " + ((n % 3) + 1) : "",
      queueToken: location === "hospital" ? "X-" + String(n).padStart(2, "0") : "",
      slotDate: location === "home" ? slotDate : "", slot: location === "home" ? slot : "",
      sentToDoctor: false,
    });
    setBodyPart("");
    setMessage(location === "home" ? "X-ray appointment booked." : "X-ray requested. Please go to the radiology room shown below.");
  };

  const onUpload = (e) => {
    setMessage("");
    const file = e.target.files?.[0]; e.target.value = "";
    if (!file) return;
    if (!bodyPart) { setMessage("Please tap the body part first, then upload your existing X-ray."); return; }
    if (!/pdf|image/.test(file.type)) { setMessage("Please upload a PDF or an image file."); return; }
    if (file.size > MAX_UPLOAD) { setMessage("File is too large for this demo (limit about 900 KB)."); return; }
    const reader = new FileReader();
    reader.onload = () => {
      refresh({
        id: uid(), caseId, patientName, location, bodyPart, createdAt: new Date().toISOString(),
        status: "REPORT_READY", uploadedDataUrl: reader.result, uploadedName: file.name,
        reportAt: new Date().toISOString(), sentToDoctor: false,
      });
      setBodyPart(""); setMessage("Your existing X-ray was added.");
    };
    reader.onerror = () => setMessage("Could not read that file. Please try again.");
    reader.readAsDataURL(file);
  };

  // Prototype-only stand-in for the radiology department.
  const advance = (req) => {
    if (req.status === "REQUESTED" || req.status === "BOOKED") refresh({ ...req, status: "DONE" });
    else if (req.status === "DONE") refresh({ ...req, status: "REPORT_READY", reportAt: new Date().toISOString() });
  };

  const sendToDoctor = (req) => {
    const target = (cases || []).find((c) => c.id === caseId);
    if (!target) { setMessage("Could not find your case to attach the report. Please ask the reception desk."); return; }
    const name = req.uploadedName || reportFileName(req);
    const docs = Array.isArray(target.documents) ? target.documents : [];
    const reports = Array.isArray(target.xrayReports) ? target.xrayReports : [];
    if (reports.some((r) => r.id === req.id)) { refresh({ ...req, sentToDoctor: true }); return; }
    updateCase(caseId, {
      documents: docs.includes(name) ? docs : [...docs, name],
      xrayReports: [...reports, { id: req.id, bodyPart: req.bodyPart, fileName: name, reportAt: req.reportAt, sample: !req.uploadedDataUrl, patientName: req.patientName, caseId: req.caseId, location: req.location}],
    });
    refresh({ ...req, sentToDoctor: true });
    setMessage("Report sent to your doctor.");
  };

  return (
    <section className="xray-center" aria-label="X-ray and reports">
      <h2>🩻 X-Ray &amp; Reports</h2>

      <div className="xray-location" role="group" aria-label="Where are you now?">
        <button type="button" className={location === "hospital" ? "active" : ""} aria-pressed={location === "hospital"} onClick={() => setLocation("hospital")}>🏥 I am in the hospital</button>
        <button type="button" className={location === "home" ? "active" : ""} aria-pressed={location === "home"} onClick={() => setLocation("home")}>🏠 I am at home</button>
      </div>

      <div className="xray-grid">
        <BodyMap value={bodyPart} onPick={setBodyPart} />
        <div className="xray-form">
          <p className="xray-picked">{bodyPart ? <>Selected: <b>{bodyPart}</b></> : "Tap the body part on the picture."}</p>
          <label className="xray-select">Or choose from list
            <select value={bodyPart} onChange={(e) => setBodyPart(e.target.value)}>
              <option value="">Select body part</option>
              {BODY_PARTS.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </label>
          {location === "home" && (
            <div className="xray-slot">
              <label>Date<input type="date" min={today} value={slotDate} onChange={(e) => setSlotDate(e.target.value)} /></label>
              <label>Time<select value={slot} onChange={(e) => setSlot(e.target.value)}>{SLOTS.map((s) => <option key={s}>{s}</option>)}</select></label>
            </div>
          )}
          <button type="button" className="btn btn-primary btn-block" onClick={request}>
            {location === "home" ? "Book X-ray" : "Do X-ray"}
          </button>
          {location === "home" && <p className="xray-note">An X-ray cannot be taken at home. Booking gives you a time at the hospital radiology department.</p>}
          <label className="xray-upload">
            Already have an X-ray? Upload (PDF or image)
            <input type="file" accept="application/pdf,image/*" onChange={onUpload} />
          </label>
        </div>
      </div>

      {message && <p className="xray-message" role="status">{message}</p>}

      {requests.length > 0 && (
        <div className="xray-list">
          {requests.map((req) => {
            const idx = STEP_INDEX[req.status] ?? 0;
            return (
              <article className="xray-card" key={req.id}>
                <header><strong>{req.bodyPart}</strong><span className="xray-id">{req.id} · {req.location === "home" ? "Home booking" : "Hospital"}</span></header>
                <ol className="xray-progress" aria-label="X-ray status">
                  {STEPS.map((s, i) => <li key={s} className={i < idx ? "done" : i === idx ? "active" : ""}>{s}</li>)}
                </ol>
                {req.status === "REQUESTED" && <p className="xray-info">Go to <b>{req.room}</b> · Queue token <b>{req.queueToken}</b></p>}
                {req.status === "BOOKED" && <p className="xray-info">Appointment: <b>{req.slotDate}</b>, <b>{req.slot}</b> at the hospital radiology department.</p>}
                {req.status === "DONE" && <p className="xray-info">X-ray completed. The report will appear here when released.</p>}
                {(req.status === "REQUESTED" || req.status === "BOOKED" || req.status === "DONE") && (
                  <button type="button" className="btn btn-ghost btn-sm xray-demo" onClick={() => advance(req)}>
                    Radiology desk (demo): {req.status === "DONE" ? "Release report" : "Mark X-ray done"}
                  </button>
                )}
                {req.status === "REPORT_READY" && (
                  <div className="xray-report">
                    <p className="xray-info">📄 <b>{req.uploadedName || reportFileName(req)}</b>{!req.uploadedDataUrl && <em> — demo sample, not a real report</em>}</p>
                    <div className="xray-actions">
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => openReport(req)}>View</button>
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => downloadReport(req)}>Download PDF</button>
                      <button type="button" className="btn btn-primary btn-sm" disabled={req.sentToDoctor} onClick={() => sendToDoctor(req)}>
                        {req.sentToDoctor ? "✓ Sent to doctor" : "Send to doctor"}
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
