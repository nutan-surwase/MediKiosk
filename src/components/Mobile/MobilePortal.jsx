import { useState } from "react";
import { useDemo } from "../../context/DemoContext.jsx";
import QuestionEngineFlow from "../Shared/QuestionEngineFlow.jsx";
import ConsultationTypeSelector from "../Shared/ConsultationTypeSelector.jsx";
import AyushAssessment from "../Kiosk/AyushAssessment.jsx";
import XrayCenter from "../Kiosk/XrayCenter.jsx";
import PatientAutoRead from "../Shared/PatientAutoRead.jsx";
import { evaluateRedFlags } from "../../services/redFlagEngine.js";

export default function MobilePortal() {
  const {
    setActivePortal,
    patientLang,
    startPatientCase,
    savePatientProfile,
    savePatientIntake,
    savePatientDocuments,
    submitPatientCase,
    findPatientByIdentifier,
  } = useDemo();

  const [tab, setTab] = useState("new");
  const [tabChosen, setTabChosen] = useState(false);
  const [step, setStep] = useState(1);
  const [profile, setProfile] = useState({ name: "", age: "", gender: "", mobile: "", department: "", pin: "" });
  const [consultationType, setConsultationType] = useState("");
  const [loginError, setLoginError] = useState("");
  const [intake, setIntake] = useState(null);
  const [scanning, setScanning] = useState(false);
  const [record, setRecord] = useState(false);
  const [pass, setPass] = useState(null);

  const update = (key, value) => setProfile((current) => ({ ...current, [key]: value }));

  const openConsultationChoice = () => {
    setLoginError("");
    setConsultationType("");
    setIntake(null);
    setStep(2);
  };

  const loginExisting = () => {
    setLoginError("");
    const identifier = profile.mobile.trim();
    if (!identifier) return setLoginError("Enter your mobile number or ABHA ID.");
    if (!/^\d{4}$/.test(profile.pin)) return setLoginError("Enter the 4-digit Security PIN / OTP.");
    const found = findPatientByIdentifier(identifier);
    if (!found) return setLoginError("No patient profile was found. Please use New Patient Pre-Registration.");
    setProfile((current) => ({ ...current, ...found.patient, age: String(found.patient.age || ""), department: "" }));
    openConsultationChoice();
  };

  const quick = () => {
    setLoginError("");
    setProfile({ name: "Demo Mobile Patient", age: "42", gender: "Male", mobile: "9999999998", department: "", pin: "1234" });
    setConsultationType("");
    setIntake(null);
    setStep(2);
  };

  const profileReady = !!(profile.name && profile.age && profile.gender && profile.mobile);

  const selectConsultation = (type) => {
    const department = type === "AYURVEDA" ? "Ayurveda / AYUSH OPD" : "General OPD / Modern Medicine";
    setConsultationType(type);
    setProfile((current) => ({ ...current, department }));
    const draft = startPatientCase("ONLINE", { consultationType: type });
    savePatientProfile(
      { name: profile.name, age: Number(profile.age), gender: profile.gender, mobile: profile.mobile, abhaId: "" },
      { sourceChannel: "ONLINE", consultationType: type, mode: department, baseCase: draft },
    );
    setIntake(null);
    setRecord(false);
    setStep(3);
  };

  const onInterviewComplete = ({ complaintId, intakeFields }) => {
    const triage = evaluateRedFlags({
      chiefComplaint: intakeFields.complaint,
      symptoms: intakeFields.symptoms,
      answers: intakeFields.answers,
      breathlessness: intakeFields.breathlessness,
      sweating: intakeFields.sweating,
      confusion: intakeFields.confusion,
      severity: intakeFields.severity,
      age: Number(profile.age),
    });
    setIntake({ complaintId, fields: intakeFields, triage });
  };

  const submit = () => {
    if (!intake) return;
    const { fields } = intake;
    const selectedType = consultationType || "GENERAL";
    const documents = record
      ? [{ id: "demo-prescription-1", fileName: "Prescription_Scan.pdf", documentType: "Prescription", status: "Ready", sourceChannel: "ONLINE" }]
      : [];
    const extractedMedicine = record
      ? { value: "Amlodipine 5 mg (1-0-0)", source: "UPLOADED_DOCUMENT", documentId: documents[0]?.id }
      : null;
    const medicines = extractedMedicine ? [...fields.medicines, extractedMedicine.value] : fields.medicines;
    const triage = intake.triage || evaluateRedFlags({
      chiefComplaint: fields.complaint,
      symptoms: fields.symptoms,
      answers: fields.answers,
      breathlessness: fields.breathlessness,
      sweating: fields.sweating,
      confusion: fields.confusion,
      severity: fields.severity,
      age: Number(profile.age),
    });
    const draft = startPatientCase("ONLINE", { consultationType: selectedType });
    const profileCase = savePatientProfile(
      { name: profile.name, age: Number(profile.age), gender: profile.gender, mobile: profile.mobile, abhaId: "" },
      { sourceChannel: "ONLINE", consultationType: selectedType, mode: profile.department, baseCase: draft },
    );
    const intakeCase = savePatientIntake(
      {
        complaint: fields.complaint,
        duration: fields.duration,
        severity: fields.severity,
        symptoms: fields.symptoms,
        history: fields.history,
        allergies: fields.allergies,
        medicines,
        answers: fields.answers,
        ayushData: fields.ayushData,
        medicationProvenance: extractedMedicine ? [extractedMedicine] : [],
      },
      {
        priority: selectedType === "AYURVEDA" ? "MEDIUM" : triage.priority,
        redFlags: triage.reasons || [],
        suggestedDepartment: selectedType === "AYURVEDA" ? "Ayurveda / Kayachikitsa" : triage.recommendedDepartment,
      },
    );
    const documentCase = savePatientDocuments(documents);
    const finalCase = submitPatientCase(
      {
        sourceChannel: "ONLINE",
        status: "WAITING_FOR_ARRIVAL",
        token: null,
        priority: selectedType === "AYURVEDA" ? "MEDIUM" : triage.priority,
        redFlags: triage.reasons || [],
        consultationType: selectedType,
        suggestedDepartment: selectedType === "AYURVEDA" ? "Ayurveda / Kayachikitsa" : triage.recommendedDepartment,
        patient: { name: profile.name, age: Number(profile.age), gender: profile.gender, mobile: profile.mobile, abhaId: "" },
        intake: {
          complaint: fields.complaint,
          duration: fields.duration,
          severity: fields.severity,
          symptoms: fields.symptoms,
          history: fields.history,
          allergies: fields.allergies,
          medicines,
          answers: fields.answers,
          ayushData: fields.ayushData,
        },
        documents,
        baseCase: documentCase || intakeCase || profileCase,
        extra: {
          verificationToken: null,
          ayushData: fields.ayushData,
          medicationProvenance: extractedMedicine ? [extractedMedicine] : [],
          summary: `${profile.name} submitted mobile pre-registration for ${fields.complaint}.`,
          timestamp: new Date().toISOString(),
        },
      },
      { workflowStatus: "waiting_for_arrival" },
    );
    if (finalCase) setPass({ id: finalCase.id, token: finalCase.token });
  };

  if (pass) {
    return (
      <PatientAutoRead lang={patientLang} screenKey="mobile-pass">
      <main className="mobile-portal">
        <MobileHeader home={() => setActivePortal(null)} />
        <div className="mobile-pass">
          <span className="pass-check">✓</span>
          <h1>PRE-REGISTRATION COMPLETE</h1>
          <p>Case ID: <strong>{pass.id}</strong></p>
          <div className="token-box"><span>ARRIVAL VERIFICATION TOKEN</span><strong>{pass.token}</strong><i>▦</i></div>
          <span className="arrival-badge">🟡 WAITING FOR ARRIVAL</span>
          <p className="pass-instructions">Please present this 6-digit token or show this screen to the hospital receptionist upon arrival to join the active queue.</p>
          <XrayCenter caseId={pass.id} patientName={profile.name} defaultLocation="home" />
          <button className="btn btn-primary" onClick={() => setActivePortal(null)}>Return to Home</button>
        </div>
      </main>
      </PatientAutoRead>
    );
  }

  return (
    <PatientAutoRead lang={patientLang} screenKey={`${step}-${tab}-${tabChosen}`} scope={step === 1 ? (tabChosen ? "mobile-form" : "mobile-entry") : step === 2 ? "choices" : step === 4 ? "mobile-records" : step === 5 ? "review" : "none"}>
    <main className="mobile-portal">
      <MobileHeader home={() => setActivePortal(null)} />
      <div className="mobile-wrap">
        <button className="mobile-quick" onClick={quick}>📱 Load Profile: Demo Mobile Patient (Mobile)</button>
<div className="demo-user-shortcuts"><span>Demo users:</span><button type="button" onClick={()=>setProfile(p=>({...p,mobile:"9999999101",pin:"1234"}))}>General 1</button><button type="button" onClick={()=>setProfile(p=>({...p,mobile:"9999999102",pin:"1234"}))}>General 2</button><button type="button" onClick={()=>setProfile(p=>({...p,mobile:"9999999103",pin:"1234"}))}>General 3</button><button type="button" onClick={()=>setProfile(p=>({...p,mobile:"9999999104",pin:"1234"}))}>General 4</button><button type="button" onClick={()=>setProfile(p=>({...p,mobile:"9999999105",pin:"1234"}))}>General 5</button><button type="button" onClick={()=>setProfile(p=>({...p,mobile:"9999999201",pin:"1234"}))}>AYUSH 1</button><button type="button" onClick={()=>setProfile(p=>({...p,mobile:"9999999202",pin:"1234"}))}>AYUSH 2</button><button type="button" onClick={()=>setProfile(p=>({...p,mobile:"9999999203",pin:"1234"}))}>AYUSH 3</button><button type="button" onClick={()=>setProfile(p=>({...p,mobile:"9999999204",pin:"1234"}))}>AYUSH 4</button><button type="button" onClick={()=>setProfile(p=>({...p,mobile:"9999999205",pin:"1234"}))}>AYUSH 5</button></div>
        <div className="mobile-stepper">
          {[[1, "Profile"], [2, "Consultation"], [3, "Symptoms"], [4, "Records"], [5, "Review"]].map(([n, label]) => (
            <span key={n} className={step === n ? "active" : step > n ? "done" : ""}>{n} {label}</span>
          ))}
        </div>

        {step === 1 && (
          <section className="mobile-card">
            <div className="mobile-tabs">
              <button className={tab === "new" ? "active" : ""} onClick={() => { setTab("new"); setTabChosen(true); }}>New Patient Pre-Registration</button>
              <button className={tab === "login" ? "active" : ""} onClick={() => { setTab("login"); setTabChosen(true); }}>Patient Login / Identifier</button>
            </div>
            <h1>{tab === "new" ? "Patient details" : "Secure patient access"}</h1>
            {tab === "login" ? (
              <>
                <Field label="Mobile Number / ABHA ID"><input value={profile.mobile} onChange={(e) => update("mobile", e.target.value.replace(/\D/g, ""))} /></Field>
                <Field label="Security PIN / OTP"><input value={profile.pin} inputMode="numeric" maxLength={4} onChange={(e) => update("pin", e.target.value.replace(/\D/g, "").slice(0, 4))} /></Field>
                {loginError && <p className="form-error">{loginError}</p>}
                <button className="btn btn-primary btn-block" onClick={loginExisting} disabled={!profile.mobile || profile.pin.length !== 4}>Login &amp; Choose OPD →</button>
              </>
            ) : (
              <>
                <Field label="Full Name"><input value={profile.name} placeholder="e.g. Demo Mobile Patient" onChange={(e) => update("name", e.target.value)} /></Field>
                <Field label="Age"><input value={profile.age} inputMode="numeric" onChange={(e) => update("age", e.target.value.replace(/\D/g, ""))} /></Field>
                <Field label="Contact Number"><input value={profile.mobile} inputMode="numeric" onChange={(e) => update("mobile", e.target.value.replace(/\D/g, ""))} /></Field>
                <Pick label="Gender" values={["Male", "Female", "Other"]} value={profile.gender} onChange={(v) => update("gender", v)} />
                <button className="btn btn-primary btn-block" onClick={openConsultationChoice} disabled={!profileReady}>Register &amp; Choose OPD →</button>
              </>
            )}
          </section>
        )}

        {step === 2 && (
          <section className="mobile-card consultation-mobile-card">
            <ConsultationTypeSelector patientName={profile.name} compact onSelect={selectConsultation} onBack={() => setStep(1)} />
          </section>
        )}

        {step === 3 && (
          <section className="mobile-card">
            <h1>{consultationType === "AYURVEDA" ? "AYUSH structured assessment" : "Symptom intake"}</h1>
            {consultationType === "AYURVEDA" ? (
              <AyushAssessment lang={patientLang} patient={profile} onBack={() => setStep(2)} onComplete={onInterviewComplete} onContinue={() => setStep(4)} />
            ) : (
              <>
                <QuestionEngineFlow lang={patientLang} dense consultationType="GENERAL" onComplete={onInterviewComplete} />
                {intake && <button className="btn btn-primary btn-block" onClick={() => setStep(4)}>Continue to Medical Records →</button>}
              </>
            )}
          </section>
        )}

        {step === 4 && (
          <section className="mobile-card">
            <h1>Medical records</h1>
            <p className="mobile-muted">Upload existing prescription, lab report, or discharge summary. This step is optional.</p>
            <div className="record-drop">
              <span>📄</span><strong>Upload Existing Prescription, Lab Report, or Discharge Summary</strong>
              <button type="button" onClick={() => { setScanning(true); window.setTimeout(() => { setScanning(false); setRecord(true); }, 900); }}>📷 Take Photo / Scan Document</button>
              <button type="button" onClick={() => { setScanning(true); window.setTimeout(() => { setScanning(false); setRecord(true); }, 900); }}>📁 Choose File</button>
            </div>
            {scanning && <div className="scanner"><i />Preparing document preview…</div>}
            {record && <div className="extracted-card"><strong>Prescription</strong><p>Extracted medication: <b>Amlodipine 5 mg (1-0-0)</b></p><span>⚠ Needs Clinical Verification</span></div>}
            <button className="btn btn-primary btn-block" onClick={() => setStep(5)}>Continue to Review →</button>
          </section>
        )}

        {step === 5 && (
          <section className="mobile-card">
            <h1>Review pre-registration</h1>
            <div className="mobile-review">
              <p><span>Patient</span><b>{profile.name}, {profile.age} {profile.gender}</b></p>
              <p><span>Consultation</span><b>{consultationType === "AYURVEDA" ? "🌿 Ayurveda / AYUSH OPD" : "🏥 General OPD / Modern Medicine"}</b></p>
              <p><span>Primary Complaint</span><b>{intake?.fields.complaint || "—"} {intake?.fields.duration ? `(${intake.fields.duration})` : ""}</b></p>
              <p><span>Extracted Medications</span><b>{record ? "Amlodipine 5 mg" : "—"}</b></p>
              <p><span>Priority</span><b>{consultationType === "AYURVEDA" ? "MEDIUM" : intake?.triage?.priority || "NORMAL"}</b></p>
              <p><span>Source</span><b>📱 Mobile Pre-Registration</b></p>
            </div>
            <button className="btn btn-primary btn-block" onClick={submit} disabled={!intake}>Submit Pre-Registration Case ➔</button>
          </section>
        )}
      </div>
    </main>
    </PatientAutoRead>
  );
}

function MobileHeader({ home }) { return <header className="mobile-header"><button onClick={home} aria-label="Go back">←</button><div><strong>MEDIKIOSK</strong><span>Patient Mobile Portal</span></div></header>; }
function Field({ label, children }) { return <label className="mobile-field"><span>{label}</span>{children}</label>; }
function Pick({ label, values, value, onChange }) { return <fieldset className="mobile-pick"><legend>{label}</legend><div>{values.map((item) => <button key={item} className={value === item ? "active" : ""} type="button" onClick={() => onChange(item)}>{item}</button>)}</div></fieldset>; }
