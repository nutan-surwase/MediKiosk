import { useState } from "react";
import { useDemo } from "../../context/DemoContext.jsx";

const fields={
 complaint:['Sandhigata Vata / Joint & Knee Stiffness','Amlapitta / Digestive Acidity','Nidranasha / Sleep Disturbance','Other'],
 chronicity:['Acute (1-2 weeks)','Chronic (1+ months)'],
 prakriti:['Vata-Kapha Tendencies','Pitta Tendencies','Kapha Tendencies'],
 vikriti:['Vata Aggravation','Pitta Imbalance','Kapha Accumulation'],
 dashavidha:['Assessment information collected'],
 ashtavidha:['Assessment information collected'],
 trividha:['Assessment information collected'],
 ahara:['Variable / Vishamagni','Intense / Tikshnagni','Slow / Mandagni','Balanced / Samagni'],
 vihara:['Regular lifestyle','Sedentary lifestyle','Active lifestyle'],
 agni:['Variable / Vishamagni','Intense / Tikshnagni','Slow / Mandagni','Balanced / Samagni'],
 koshtha:['Regular','Hard / Krura','Loose / Mridu'],
 nidanaSamprapti:['Assessment information collected'],
 satva:['Madhyama (Moderate)','High Stress / Anxiety','Calm / Stable']
};

export default function AyushIntake(){
 const {setActivePortal,startPatientCase,savePatientProfile,savePatientIntake,submitPatientCase}=useDemo();
 const [patient,setPatient]=useState({name:'',age:'',gender:''}); const [values,setValues]=useState({}); const [done,setDone]=useState(false); const [error,setError]=useState('');
 const fill=()=>{setPatient({name:'Demo Ayurveda Patient',age:'52',gender:'Female'});setValues(Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,v[0]])))};
 const ready=patient.name&&patient.age&&patient.gender&&Object.keys(fields).every(k=>values[k]);
 const submit=()=>{
  if(!ready||done)return; setError('');
  startPatientCase('KIOSK',{consultationType:'AYURVEDA'});
  savePatientProfile({name:patient.name,age:Number(patient.age),gender:patient.gender,mobile:'',abhaId:''},{sourceChannel:'KIOSK',consultationType:'AYURVEDA',mode:'Ayurveda / AYUSH OPD'});
  const ayushAssessment={prakriti:values.prakriti,vikriti:values.vikriti,dashavidha:values.dashavidha,ashtavidha:values.ashtavidha,trividha:values.trividha,ahara:values.ahara,vihara:values.vihara,agni:values.agni,koshtha:values.koshtha,nidanaSamprapti:values.nidanaSamprapti,satva:values.satva,verifiedByDoctor:false};
  savePatientIntake({complaint:values.complaint,duration:values.chronicity,symptoms:[],history:[],allergies:[],medicines:[],answers:{ayush:ayushAssessment}},{priority:'MEDIUM',redFlags:[],suggestedDepartment:'Ayurveda / Kayachikitsa'});
  const result=submitPatientCase({sourceChannel:'KIOSK',consultationType:'AYURVEDA',status:'PENDING_ADMIN_REVIEW',priority:'MEDIUM',redFlags:[],suggestedDepartment:'Ayurveda / Kayachikitsa',patient:{name:patient.name,age:Number(patient.age),gender:patient.gender,mobile:'',abhaId:''},intake:{complaint:values.complaint,duration:values.chronicity,symptoms:[],history:[],allergies:[],medicines:[],answers:{ayush:ayushAssessment}},extra:{careCategory:'AYURVEDA',mode:'Ayurveda / AYUSH OPD',summary:'AYUSH structured assessment collected for physician verification.',ayushData:ayushAssessment}});
  if(!result?.assignedAdminId){setError('No ACTIVE hospital admin is available. Please try again.');return;} setDone(true);
 };
 if(done)return <main className="ayush"><div className="ayush-confirm"><span>✓</span><h1>AYUSH INTAKE SUBMITTED</h1><p>Token and active-admin assignment have been created. The structured AYUSH assessment remains for Vaidya/doctor verification.</p><button className="btn btn-primary" onClick={()=>setActivePortal(null)}>Finish</button></div></main>;
 return <main className="ayush"><header className="ayush-header"><strong>🌿 MEDIKIOSK — AYUSH OPD Intake</strong><button onClick={()=>setActivePortal('kiosk')}>Back to Kiosk</button></header><section className="ayush-wrap"><span>Dashavidha Pariksha Framework</span><h1>🌿 AYUSH Clinical Assessment Framework</h1><p>Structured assessment only — no autonomous diagnosis or prescription.</p><button className="ayush-fill" onClick={fill}>🌿 Load Profile: Demo Ayurveda Patient (Demo)</button><article className="ayush-card"><h2>Patient details</h2><div className="ayush-patient"><input placeholder="Full name" value={patient.name} onChange={e=>setPatient(p=>({...p,name:e.target.value}))}/><input placeholder="Age" value={patient.age} inputMode="numeric" onChange={e=>setPatient(p=>({...p,age:e.target.value.replace(/\D/g,'')}))}/>{['Male','Female','Other'].map(x=><button className={patient.gender===x?'active':''} key={x} onClick={()=>setPatient(p=>({...p,gender:x}))}>{x}</button>)}</div></article><div className="ayush-grid">{Object.entries(fields).map(([key,list])=><article className="ayush-card" key={key}><h2>{key.replace(/([A-Z])/g,' $1').replace(/^./,x=>x.toUpperCase())}</h2><div className="ayush-options">{list.map(value=><button key={value} className={values[key]===value?'active':''} onClick={()=>setValues(v=>({...v,[key]:value}))}>{value}</button>)}</div></article>)}</div>{error&&<div className="terminal-docs-error">⚠ {error}</div>}<footer className="ayush-footer"><span>Assessment Data Collected for Physician Review</span><button className="btn btn-primary" disabled={!ready} onClick={submit}>Submit AYUSH Assessment ➔</button></footer></section></main>;
}
