import { useState, useRef } from "react";
import XrayCenter from "./XrayCenter.jsx";
import { useDemo } from "../../context/DemoContext.jsx";
import QuestionEngineFlow from "../Shared/QuestionEngineFlow.jsx";
import ConsultationTypeSelector from "../Shared/ConsultationTypeSelector.jsx";
import AyushAssessment from "./AyushAssessment.jsx";
import { evaluateRedFlags } from "../../services/redFlagEngine.js";
import PatientAutoRead from "../Shared/PatientAutoRead.jsx";

const docTypeOptions=['Prescription','Lab Report','Discharge Summary','Other'];
const acceptedFileTypes=['application/pdf','image/jpeg','image/jpg','image/png'];
const acceptedFileExtensions=['.pdf','.jpg','.jpeg','.png'];
const maxFileSizeBytes=10*1024*1024; // 10MB demo cap
const formatFileSize=bytes=>{if(bytes<1024)return `${bytes} B`;if(bytes<1024*1024)return `${(bytes/1024).toFixed(1)} KB`;return `${(bytes/(1024*1024)).toFixed(1)} MB`};

export default function KioskTerminal(){
 // Step 2 — Kiosk reads/writes patient data through the shared Patient
 // Engine (startPatientCase/savePatientProfile/savePatientIntake/
 // savePatientDocuments/submitPatientCase) instead of building its own
 // independent case object. The UI/flow below is unchanged.
 const {setActivePortal,patientLang,setPatientLang,startPatientCase,savePatientProfile,savePatientIntake,savePatientDocuments,submitPatientCase,findPatientByIdentifier}=useDemo();const [phase,setPhase]=useState('landing');const [entry,setEntry]=useState('');const [patient,setPatient]=useState({name:'',age:'',gender:'',department:'',consent:false,mobile:'',pin:''});const [consultationType,setConsultationType]=useState('');const [reference,setReference]=useState('');const [authError,setAuthError]=useState('');
 // STEP 3 — Adaptive question engine replaces the old hardcoded answers
 // state. `intake` holds the normalized result produced by
 // QuestionEngineFlow (via toIntakeFields) once the interview completes.
 const [intake,setIntake]=useState(null);
 const [documents,setDocuments]=useState([]);const [docError,setDocError]=useState('');const [pendingDocType,setPendingDocType]=useState('Prescription');
 const field=(key,value)=>setPatient(p=>({...p,[key]:value}));
 const quickLogin=()=>{setAuthError('');setPatient({name:'Demo Chest Patient',age:'48',gender:'Male',department:'',consent:true,mobile:'9999999999',pin:'1234'});setConsultationType('');setPhase('consultation')};
 const loginExisting=()=>{setAuthError('');const identifier=patient.mobile.trim();if(!identifier){setAuthError('Enter your mobile number or ABHA ID.');return;}const found=findPatientByIdentifier(identifier);if(!found){setAuthError('No patient profile was found for this mobile number or ABHA ID. Please use New Registration.');return;}const restored={...found.patient,age:String(found.patient.age||''),department:found.patient.department||'General OPD / Modern Medicine',consent:true,mobile:String(found.patient.mobile||identifier),pin:patient.pin};setPatient({...restored,department:''});setConsultationType('');setPhase('consultation')};
  const registrationReady=patient.name&&patient.age&&patient.gender&&patient.consent;
  const beginRegistration=()=>{
   // Open (or continue) the shared in-progress case for this channel, then
   // save the profile fields into it via the shared engine.
   setAuthError('');
   setPhase('consultation');
  };
 const selectConsultation = (type) => {
  const department = type === 'AYURVEDA' ? 'Ayurveda / AYUSH OPD' : 'General OPD / Modern Medicine';
  setConsultationType(type);
  setPatient((current) => ({ ...current, department }));
  const draft = startPatientCase('KIOSK', { consultationType: type });
  savePatientProfile({ name: patient.name, age: Number(patient.age), gender: patient.gender, mobile: patient.mobile, abhaId: '' }, { sourceChannel: 'KIOSK', consultationType: type, mode: department, baseCase: draft });
  setIntake(null);
  setDocuments([]);
  setPhase('intake');
 };

 // Existing red-flag engine evaluates the normalized adaptive answers; no
 // complaint-specific hardcoded check is used here.
 const triage=intake?.triage || null;
 const redFlag=!!triage?.isRedFlag;
 const onInterviewComplete=({complaintId,intakeFields})=>{const t=evaluateRedFlags({chiefComplaint:intakeFields.complaint,symptoms:intakeFields.symptoms,answers:intakeFields.answers,breathlessness:intakeFields.breathlessness,sweating:intakeFields.sweating,confusion:intakeFields.confusion,severity:intakeFields.severity,age:Number(patient.age)});setIntake({complaintId,fields:intakeFields,triage:t})};
 const submit=()=>{
  if(!intake || documents.some(d=>d.status==='Processing'))return;
  const {fields,complaintId}=intake;
  const selectedType=consultationType || (patient.department.includes('Ayurveda')?'AYURVEDA':'GENERAL');
  const department=selectedType==='AYURVEDA'?'Ayurveda / Kayachikitsa':complaintId==='chest_pain'?'Cardiology':'General Medicine';
  // Save the clinical intake into the shared case, then attach documents,
  // then finalize/dispatch it — all through the shared Patient Engine so
  // Kiosk produces exactly the same case shape as Online.
  const intakeCase=savePatientIntake({complaint:fields.complaint,duration:fields.duration,severity:fields.severity,symptoms:fields.symptoms,history:fields.history,allergies:fields.allergies,medicines:fields.medicines,answers:fields.answers,ayushData:fields.ayushData},{priority:triage.priority,redFlags:triage.reasons,suggestedDepartment:selectedType==='AYURVEDA'?'Ayurveda / Kayachikitsa':(triage.recommendedDepartment || department),consultationType:selectedType});
  const documentCase=savePatientDocuments(documents);
  const finalCase=submitPatientCase({sourceChannel:'KIOSK',status:'PENDING_ADMIN_REVIEW',priority:triage.priority,redFlags:triage.reasons,suggestedDepartment:selectedType==='AYURVEDA'?'Ayurveda / Kayachikitsa':(triage.recommendedDepartment || department),consultationType:selectedType,patient:{name:patient.name,age:Number(patient.age),gender:patient.gender,mobile:patient.mobile,abhaId:''},intake:{complaint:fields.complaint,duration:fields.duration,severity:fields.severity,symptoms:fields.symptoms,history:fields.history,allergies:fields.allergies,medicines:fields.medicines,answers:fields.answers,ayushData:fields.ayushData},documents,baseCase:documentCase || intakeCase,extra:{breathlessness:fields.breathlessness,sweating:fields.sweating,ayushData:fields.ayushData,summary:`${patient.name} reports ${fields.complaint} for ${fields.duration}.`,timestamp:new Date().toISOString()}});
  if(!finalCase || !finalCase.assignedAdminId){setDocError('No active hospital admin is available. Please try again later.');return;}
  setReference(finalCase.id);
  setPhase('sent');
 };
 // --- Medical Documents stage (Step 2) -----------------------------------
 // Demo-only, local document handling. No OCR/AI/API calls. Documents are
 // kept in local state and attached to the in-progress case (via the
 // shared engine's savePatientDocuments on submit); the future Review
 // stage will decide what happens with them next.
 const addDocument=file=>{
  setDocError('');
  if(!file)return;
  const extension=file.name?.slice(file.name.lastIndexOf('.')).toLowerCase();
  if(!acceptedFileTypes.includes(file.type) && !acceptedFileExtensions.includes(extension)){setDocError('Please choose a PDF, JPG or PNG file.');return}
  if(file.size>maxFileSizeBytes){setDocError('This file is too large. Please choose a file under 10 MB.');return}
  const docId=`doc-${Date.now()}-${Math.floor(Math.random()*1000)}`;
  const newDoc={id:docId,fileName:file.name,documentType:pendingDocType,fileSize:formatFileSize(file.size),status:'Processing',sourceChannel:'KIOSK'};
  setDocuments(prev=>[...prev,newDoc]);
  // Lightweight local "preparing" animation — no real OCR happens here.
  setTimeout(()=>{setDocuments(prev=>prev.map(d=>d.id===docId?{...d,status:'Ready'}:d))},1100);
 };
 const removeDocument=docId=>setDocuments(prev=>prev.filter(d=>d.id!==docId));
 const skipDocuments=()=>{setDocuments([]);setDocError('');setPhase('review-placeholder')};
 const continueFromDocuments=()=>setPhase('review-placeholder');
 if(phase==='sent'){const savedCase=(()=>{try{return JSON.parse(sessionStorage.getItem('medikiosk-active-case-KIOSK')||'null')}catch{return null}})();return <PatientAutoRead lang={patientLang} screenKey={phase} scope="review"><section className="terminal"><TerminalHeader home={()=>setActivePortal(null)}/><div className="transmitted"><span>✓</span><h1>CASE CONFIRMED</h1><strong>Token: {savedCase?.token||'Assigned'}</strong><div className="terminal-summary-row"><span>Priority</span><strong>{savedCase?.priority||'NORMAL'}</strong></div><div className="terminal-summary-row"><span>Assigned Admin</span><strong>{savedCase?.assignedAdminNumber||'—'} · {savedCase?.assignedAdminName||'—'}</strong></div><p>Status: <b>Waiting for hospital admin review</b>. Case reference: {reference}</p>{savedCase?.id&&<XrayCenter caseId={savedCase.id} patientName={patient.name} defaultLocation="hospital"/>}<button className="btn btn-primary" onClick={()=>{setPhase('landing');setEntry('');setPatient({name:'',age:'',gender:'',department:'',consent:false,mobile:'',pin:''});setConsultationType('');setIntake(null);setDocuments([]);try{sessionStorage.removeItem('medikiosk-active-case-KIOSK')}catch{}}}>Finish &amp; Reset Kiosk</button></div></section></PatientAutoRead>;}
  if(phase==='landing')return <PatientAutoRead lang={patientLang} screenKey={`${phase}-${entry}`} scope={entry ? "form" : "choices"}><section className="terminal"><TerminalHeader home={()=>setActivePortal(null)}/><div className="terminal-landing"><div><span className="landing-eyebrow">KIOSK TERMINAL #01</span><h1>Patient self check-in</h1><label className="large-field"><span>Preferred language</span><select value={patientLang} onChange={e=>setPatientLang(e.target.value)}><option value="en">English</option><option value="hi">हिंदी</option><option value="mr">मराठी</option><option value="te">తెలుగు</option><option value="ta">தமிழ்</option><option value="kn">ಕನ್ನಡ</option><option value="bn">বাংলা</option><option value="gu">ગુજરાતી</option></select></label><p>Start a new clinical intake or securely access a returning patient profile.</p></div><div className="entry-grid"><button className="entry-card" onClick={()=>{setAuthError('');setEntry('register')}}><b>📝 NEW REGISTRATION</b><strong>First Time Visit or New Patient</strong><span>Begin clinical intake for a walk-in patient.</span></button><button className="entry-card" onClick={()=>{setAuthError('');setEntry('login')}}><b>🔑 PATIENT LOGIN</b><strong>Existing Patient / Mobile Account / ABHA ID</strong><span>Use mobile or ABHA details to continue.</span></button></div>{entry==='register'&&<div className="entry-form"><h2>New patient registration</h2><div className="entry-fields"><Input label="Full Name" value={patient.name} onChange={v=>field('name',v)}/><Input label="Age" value={patient.age} numeric onChange={v=>field('age',v)}/></div><Pick label="Gender" options={['Male','Female','Other']} value={patient.gender} onChange={v=>field('gender',v)}/><label className="consent-check"><input type="checkbox" checked={patient.consent} onChange={e=>field('consent',e.target.checked)}/> I consent to preliminary clinical triage evaluation</label><button className="btn btn-primary" disabled={!registrationReady} onClick={beginRegistration}>Start Clinical Intake →</button></div>}{entry==='login'&&<div className="entry-form"><h2>Secure patient login</h2><div className="entry-fields"><Input label="10-Digit Mobile Number / ABHA ID" value={patient.mobile} onChange={v=>field('mobile',v)}/><Input label="4-Digit Security PIN / OTP" value={patient.pin} numeric onChange={v=>field('pin',v)}/></div><button className="quick-login" onClick={quickLogin}>👤 Quick Login: Demo Chest Patient (9999999999)</button>
<div className="demo-user-shortcuts"><span>Demo users:</span><button type="button" onClick={()=>{setAuthError('');setPatient(p=>({...p,mobile:'9999999101',pin:'1234'}))}}>General 1</button><button type="button" onClick={()=>{setAuthError('');setPatient(p=>({...p,mobile:'9999999102',pin:'1234'}))}}>General 2</button><button type="button" onClick={()=>{setAuthError('');setPatient(p=>({...p,mobile:'9999999103',pin:'1234'}))}}>General 3</button><button type="button" onClick={()=>{setAuthError('');setPatient(p=>({...p,mobile:'9999999104',pin:'1234'}))}}>General 4</button><button type="button" onClick={()=>{setAuthError('');setPatient(p=>({...p,mobile:'9999999105',pin:'1234'}))}}>General 5</button><button type="button" onClick={()=>{setAuthError('');setPatient(p=>({...p,mobile:'9999999201',pin:'1234'}))}}>AYUSH 1</button><button type="button" onClick={()=>{setAuthError('');setPatient(p=>({...p,mobile:'9999999202',pin:'1234'}))}}>AYUSH 2</button><button type="button" onClick={()=>{setAuthError('');setPatient(p=>({...p,mobile:'9999999203',pin:'1234'}))}}>AYUSH 3</button><button type="button" onClick={()=>{setAuthError('');setPatient(p=>({...p,mobile:'9999999204',pin:'1234'}))}}>AYUSH 4</button><button type="button" onClick={()=>{setAuthError('');setPatient(p=>({...p,mobile:'9999999205',pin:'1234'}))}}>AYUSH 5</button></div>{authError&&<p className="form-error">{authError}</p>}<button className="btn btn-primary" disabled={!patient.mobile||!patient.pin} onClick={loginExisting}>Continue to Clinical Intake →</button></div>}</div></section></PatientAutoRead>;
 if(phase==='consultation')return <PatientAutoRead lang={patientLang} screenKey={phase} scope="choices"><section className="terminal"><TerminalHeader home={()=>setActivePortal(null)}/><ConsultationTypeSelector patientName={patient.name} onSelect={selectConsultation} onBack={()=>setPhase('landing')}/></section></PatientAutoRead>;
 if(phase==='docs')return <PatientAutoRead lang={patientLang} screenKey={phase} scope="docs"><DocumentsStage documents={documents} docError={docError} pendingDocType={pendingDocType} setPendingDocType={setPendingDocType} onAdd={addDocument} onRemove={removeDocument} onSkip={skipDocuments} onContinue={continueFromDocuments} onBack={()=>setPhase('intake')} onHome={()=>setActivePortal(null)}/></PatientAutoRead>;
 if(phase==='review-placeholder')return <PatientAutoRead lang={patientLang} screenKey={phase} scope="review"><ReviewConfirm patient={patient} intake={intake} documents={documents} onBack={()=>setPhase('docs')} onConfirm={submit} onHome={()=>setActivePortal(null)} /></PatientAutoRead>;
 return <section className="terminal"><TerminalHeader home={()=>setPhase('landing')}/><Stepper phase={phase}/><main className="terminal-grid"><div className="terminal-questions"><div className="question-head"><span className="landing-eyebrow">AUTOMATED INTAKE ENGINE</span><h1>Clinical Intake Questionnaire</h1></div><>{consultationType==="AYURVEDA"?<AyushAssessment lang={patientLang} patient={patient} onBack={()=>setPhase("consultation")} onComplete={onInterviewComplete} onContinue={()=>setPhase("docs")}/>:<QuestionEngineFlow lang={patientLang} consultationType="GENERAL" onComplete={onInterviewComplete}/>}</>{intake&&<footer className="terminal-footer"><button className="btn btn-ghost" onClick={()=>setIntake(null)}>← Restart Questions</button><button className="btn btn-primary" onClick={()=>setPhase('docs')}>Continue to Medical Documents ➔</button></footer>}</div><CasePanel patient={patient} intake={intake} high={redFlag}/></main></section>;
}
function TerminalHeader({home}){return <header className="terminal-header"><button className="btn btn-outline btn-sm" onClick={home}>← Return to Main Portal</button><div><strong>MEDIKIOSK</strong><span>— Kiosk Terminal #01</span></div></header>}
const stepperPhases=['intake','docs','review-placeholder'];
function Stepper({phase='intake'}){const activeIndex=stepperPhases.indexOf(phase)===-1?0:stepperPhases.indexOf(phase);return <div className="registration-progress">{['Registration & Consent','Symptom Intake','Medical Documents','Review & Token'].map((label,index)=><span className={index===activeIndex+1?'active':index<activeIndex+1?'done':''} key={label}><b>{index+1}</b>{label}</span>)}</div>}
function Input({label,value,onChange,numeric}){return <label className="large-field"><span>{label}</span><input value={value} inputMode={numeric?'numeric':'text'} onChange={e=>onChange(numeric?e.target.value.replace(/\D/g,''):e.target.value)}/></label>}
function Pick({label,options,value,onChange}){return <fieldset className="terminal-pick"><legend>{label}</legend><div>{options.map(option=><Tap key={option} active={value===option} onClick={()=>onChange(option)}>{option}</Tap>)}</div></fieldset>}
function Tap({active,onClick,children}){return <button type="button" className={active?'active':''} onClick={onClick}>{children}</button>}
function CasePanel({patient,intake,high}){const fields=intake?.fields;return <aside className="terminal-summary"><h2>📋 CLINICAL CASE SUMMARY</h2><div className="patient-banner"><strong>{patient.name||'Patient'}</strong><span>{patient.age||'—'} · {patient.gender||'—'} · Source: 🖥 KIOSK</span></div>{[['Chief Complaint',fields?.complaint||'—'],['Duration',fields?.duration||'—'],['Breathlessness',fields?fields.breathlessness?'Yes':'No':'—'],['Sweating',fields?fields.sweating?'Yes':'No':'—'],['Past Medical History',fields?.history?.join(', ')||'—'],['Known Allergies',fields?.allergies?.join(', ')||'—']].map(([label,value])=><div className="terminal-summary-row" key={label}><span>{label}</span><strong>{value}</strong></div>)}<div className={high?'priority-alert high':'priority-alert'}>{high?'🔴 HIGH PRIORITY — Potential warning signs detected — clinical review recommended.':'🟢 NORMAL PRIORITY — Routine Consultation'}</div></aside>}

// ---------------------------------------------------------------------------
// STEP 2 — Medical Documents stage.
// Purely local/demo: no OCR, no AI calls, no external upload service. Files
// are only inspected client-side for name/type/size, never uploaded anywhere.
// ---------------------------------------------------------------------------
function DocumentsStage({documents,docError,pendingDocType,setPendingDocType,onAdd,onRemove,onSkip,onContinue,onBack,onHome}){
 const fileInputRef=useRef(null);
 const handleFileChange=e=>{const file=e.target.files&&e.target.files[0];onAdd(file);e.target.value='';};
 const openPicker=()=>fileInputRef.current&&fileInputRef.current.click();
 return <section className="terminal">
  <TerminalHeader home={onHome}/>
  <Stepper phase="docs"/>
  <main className="terminal-docs-wrap">
   <div className="question-head"><span className="landing-eyebrow">STEP 3 OF 4</span><h1>Medical Documents</h1><p>Upload previous prescriptions, lab reports, discharge summaries or other medical records.</p></div>

   <div className="terminal-docs-panel">
    <div className="terminal-docs-actions">
     <Pick label="Document type for next upload" options={docTypeOptions} value={pendingDocType} onChange={setPendingDocType}/>
     <div className="terminal-docs-buttons">
      <button className="btn btn-primary btn-upload" onClick={openPicker}>⬆ Upload Document</button>
      <button className="btn btn-ghost" onClick={onSkip}>Skip for now</button>
     </div>
     <input ref={fileInputRef} type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" style={{display:'none'}} onChange={handleFileChange}/>
    </div>

    {docError&&<div className="terminal-docs-error">⚠ {docError}</div>}

    {documents.length===0?(
     <div className="terminal-docs-empty">
      <span className="terminal-docs-empty-icon">📄</span>
      <p>No medical documents added yet.</p>
      <span>You can upload previous prescriptions, reports or discharge summaries.</span>
     </div>
    ):(
     <div className="terminal-docs-list">
      {documents.map(doc=><DocumentCard key={doc.id} doc={doc} onRemove={()=>onRemove(doc.id)}/>)}
     </div>
    )}
   </div>

   <footer className="terminal-footer">
    <button className="btn btn-ghost" onClick={onBack}>← Back</button>
    <button className="btn btn-primary" onClick={onContinue}>Continue to Review ➔</button>
   </footer>
  </main>
 </section>;
}

function DocumentCard({doc,onRemove}){
 const icon=doc.documentType==='Lab Report'?'🧪':doc.documentType==='Discharge Summary'?'🏥':doc.documentType==='Prescription'?'💊':'📎';
 return <div className="terminal-doc-card">
  <div className="terminal-doc-icon">{icon}</div>
  <div className="terminal-doc-info">
   <strong>{doc.fileName}</strong>
   <span>Type: {doc.documentType} · {doc.fileSize}</span>
   {doc.status==='Processing'?(
    <div className="terminal-doc-progress">
     <span className="terminal-doc-spinner"/> Document received — preparing for extraction…
    </div>
   ):(
    <span className="terminal-doc-status ready">Ready for review ✓</span>
   )}
  </div>
  <button className="btn btn-ghost btn-sm terminal-doc-remove" onClick={onRemove}>Remove</button>
 </div>;
}


function ReviewConfirm({patient,intake,documents,onBack,onConfirm,onHome}){const fields=intake?.fields||{};return <section className="terminal"><TerminalHeader home={onHome}/><Stepper phase="review-placeholder"/><main className="terminal-docs-wrap"><div className="question-head"><span className="landing-eyebrow">STEP 4 OF 4</span><h1>Review &amp; Confirm</h1><p>Verify the information before generating a token and sending this case to hospital administration.</p></div><div className="terminal-docs-panel"><div className="review-detail"><span>Patient</span><b>{patient.name} · {patient.age} · {patient.gender}</b></div><div className="review-detail"><span>Complaint</span><b>{fields.complaint||'—'} · {fields.duration||'—'}</b></div><div className="review-detail"><span>Priority</span><b>{intake?.triage?.priority||'NORMAL'}</b></div><div className="review-detail"><span>Documents</span><b>{documents.length||0}</b></div><div className="human-loop-note">✓ Patient-confirmed information will receive one token and one active-admin assignment.</div></div><footer className="terminal-footer"><button className="btn btn-ghost" onClick={onBack}>← Back</button><button className="btn btn-primary" disabled={!intake || documents.some(d=>d.status==='Processing')} onClick={onConfirm}>✓ Confirm &amp; Generate Token</button></footer></main></section>;}
