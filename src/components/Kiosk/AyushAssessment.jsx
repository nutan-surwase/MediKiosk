import { useMemo, useState } from "react";
import { termMeaning } from "../../data/ayurvedicTerms.js";

import {
  startAyushInterview,
  getNextQuestion,
  answerQuestion,
  goBack,
  isComplete,
  getProgress,
  toIntakeFields,
} from "../../services/questionEngine.js";

import VoiceQuestion from "../Shared/VoiceQuestion.jsx";
const MODULE_META = {
  ayush_general: ["1", "Clinical concern"],
  ayush_prakriti: ["2", "Prakriti"],
  ayush_vikriti: ["3", "Vikriti"],
  ayush_dashavidha: ["4", "Dashavidha Pariksha"],
  ayush_ashtavidha: ["5", "Ashtavidha Pariksha"],
  ayush_trividha: ["6", "Trividha Pariksha"],
  ayush_ahara: ["7", "Ahara"],
  ayush_vihara: ["8", "Vihara"],
  ayush_agni: ["9", "Agni"],
  ayush_koshtha: ["10", "Koshtha"],
  ayush_nidana_samprapti: ["11", "Nidana & Samprapti"],
};

const DASH_ITEMS = [
  ["Prakriti", ["pk_body_frame", "pk_appetite_tendency", "pk_temperament"]],
  ["Vikriti", ["vk_current_imbalance"]],
  ["Sara", ["dv_sara"]],
  ["Samhanana", []],
  ["Pramana", []],
  ["Satmya", ["dv_satmya"]],
  ["Satva", ["vh_satva"]],
  ["Ahara Shakti", ["ah_appetite_now"]],
  ["Vihara / Vyayama", ["vh_activity_level"]],
  ["Vaya", ["dv_vaya"]],
];

const ASHTA_ITEMS = [
  ["Nadi", []],
  ["Mutra", ["av_mutra"]],
  ["Mala", ["av_mala"]],
  ["Jihva", ["av_jihva"]],
  ["Shabda", ["av_shabda"]],
  ["Sparsha", ["av_sparsha"]],
  ["Drik", ["av_drik"]],
  ["Akriti", ["av_akriti"]],
];

const TRIVIDHA_ITEMS = [
  ["Darshana", ["tv_darshana_note"]],
  ["Sparshana", ["tv_sparshana_note"]],
  ["Prashna", ["tv_prashna_note"]],
];

function answerMap(answers = []) {
  return Object.fromEntries((answers || []).map((a) => [a.questionId, a]));
}

function answerText(map, ids) {
  const values = ids.map((id) => map[id]?.displayValue).filter(Boolean);
  return values.length ? values.join(" · ") : "Not reported";
}

function deriveDosha(map) {
  const score = { Vata: 0, Pitta: 0, Kapha: 0 };
  const add = (text = "") => {
    if (/Vata/i.test(text)) score.Vata += 1;
    if (/Pitta/i.test(text)) score.Pitta += 1;
    if (/Kapha/i.test(text)) score.Kapha += 1;
  };
  ["pk_body_frame", "pk_appetite_tendency", "pk_temperament", "vk_current_imbalance"].forEach((id) => add(map[id]?.displayValue));
  const ranked = Object.entries(score).sort((a, b) => b[1] - a[1]);
  if (!ranked[0] || ranked[0][1] === 0) return "Needs clinician assessment";
  const top = ranked.filter(([, v]) => v === ranked[0][1]).map(([k]) => k);
  return top.length > 1 ? top.join("–") : top[0];
}

function buildGuidance(map, fields) {
  const vata = /Vata/i.test(answerText(map, ["vk_current_imbalance", "pk_body_frame", "pk_appetite_tendency", "pk_temperament"]));
  const pitta = /Pitta/i.test(answerText(map, ["vk_current_imbalance", "pk_body_frame", "pk_appetite_tendency", "pk_temperament"]));
  const kapha = /Kapha/i.test(answerText(map, ["vk_current_imbalance", "pk_body_frame", "pk_appetite_tendency", "pk_temperament"]));
  const digestion = map.ag_digestion_after_meal?.displayValue || "";
  const routine = map.vh_daily_routine?.displayValue || "";
  const sleep = map.vh_nidra?.displayValue || "";
  const trigger = map.ns_suspected_trigger?.displayValue || "";

  const pathya = [];
  const apathya = [];
  if (vata) {
    pathya.push("Prefer warm, freshly cooked meals and a regular meal schedule.");
    pathya.push("Keep daily routine and sleep timing steady; use gentle movement rather than over-exertion.");
    apathya.push("Avoid frequent meal skipping, excessive cold foods and irregular sleep.");
  }
  if (pitta) {
    pathya.push("Favor balanced meals and cooling, non-irritating food choices; keep hydration adequate.");
    apathya.push("Limit very spicy foods, excessive heat exposure and long gaps between meals.");
  }
  if (kapha) {
    pathya.push("Favor lighter meals, regular physical activity and avoid prolonged daytime inactivity.");
    apathya.push("Reduce heavy, very oily foods and long periods of sitting when possible.");
  }
  if (!pathya.length) pathya.push("Keep meals regular, stay hydrated and maintain a consistent sleep-wake routine.");
  if (!apathya.length) apathya.push("Avoid major diet or lifestyle changes without discussing them with a qualified clinician.");
  if (/disturbed|irregular|stress/i.test(sleep + routine)) pathya.push("Prioritize a consistent bedtime and a short wind-down period before sleep.");

  const focus = [];
  if (/acidic|burning/i.test(digestion) || pitta) focus.push("Agni support: regular meals and less dietary irritation.");
  if (/gassy|unpredictable|hard|constipation/i.test(digestion) || vata) focus.push("Vata balance: warmth, regularity and gentle activity.");
  if (/heavy|kapha/i.test(digestion) || kapha) focus.push("Kapha management: light routine, movement and meal discipline.");
  if (trigger) focus.push(`Possible trigger reported: ${trigger}.`);
  if (!focus.length) focus.push("Maintain a regular routine and review the assessment with a Vaidya.");

  return {
    dosha: deriveDosha(map),
    focus,
    pathya: [...new Set(pathya)],
    apathya: [...new Set(apathya)],
    safety: "These are education/lifestyle suggestions based on patient-reported answers, not a diagnosis or prescription. Final Ayurvedic assessment and any medicines or Panchakarma plan require a qualified Vaidya/doctor.",
    complaint: fields?.complaintDisplay || fields?.complaint || "AYUSH assessment",
  };
}

export default function AyushAssessment({ lang = "en", patient, onComplete, onBack, onContinue }) {
  const [state, setState] = useState(() => startAyushInterview());
  const [completed, setCompleted] = useState(false);
  const [tab, setTab] = useState("dashavidha");

  const current = useMemo(() => (completed ? null : getNextQuestion(state, lang)), [completed, state, lang]);
  const progress = useMemo(() => getProgress(state), [state]);
  const fields = useMemo(() => (completed ? toIntakeFields(state, lang) : null), [completed, state, lang]);
  // Keep a live map during the questionnaire. The old code only populated `map`
  // after completion, so the live snapshot always showed "Not reported".
  const liveMap = useMemo(() => answerMap(Object.values(state.answers || {})), [state.answers]);
  const map = useMemo(() => (completed ? answerMap(fields?.answers) : liveMap), [completed, fields, liveMap]);
  const guidance = useMemo(() => buildGuidance(map, fields), [map, fields]);
  const currentModule = MODULE_META[current?.ayushModule] || MODULE_META.ayush_general;

  const handleAnswer = (value) => {
    if (!current) return;
    setState((prev) => answerQuestion(prev, current.id, value, lang));
  };

  const finish = () => {
    setCompleted(true);
    const intakeFields = toIntakeFields(state, lang);
    onComplete?.({ complaintId: "ayurveda_assessment", intakeFields });
  };

  const selected = (id) => liveMap[id]?.displayValue || "Not reported";

  return (
    <section className="ayush-assessment">
      <header className="ayush-assessment-head">
        <div>
          <span className="landing-eyebrow">AYUSH OPD · STRUCTURED ASSESSMENT</span>
          <h1>दशविध परीक्षा <span className="ayush-inline-meaning">(10-Fold Clinical Assessment)</span></h1>
          <p>Synthesized from patient answers for a structured Ayurvedic review. Patient: <strong>{patient?.name || "Patient"}</strong></p>
        </div>
        <div className="ayush-assessment-badge">🌿 Vaidya Verification Required</div>
      </header>

      {!completed ? (
        <>
          <div className="ayush-module-rail">
            {Object.entries(MODULE_META).map(([id, [num, label]]) => {
              const active = id === currentModule?.id || label === currentModule?.[1];
              return <span key={id} className={active ? "active" : ""}><b>{num}</b><span className="ayush-term-label">{label}</span>{termMeaning(label) && <small className="ayush-term-meaning">{termMeaning(label)}</small>}</span>;
            })}
          </div>
          <div className="ayush-question-layout">
            <div className="ayush-question-card">
              <div className="ayush-q-top"><span>{currentModule[0]} · {currentModule[1]}</span><strong>{progress.answered}/{progress.total} answered</strong></div>
              <div className="ayush-progress"><i style={{ width: `${progress.percent}%` }} /></div>
              {current ? <AyushQuestion key={`${current.id}-${lang}`} question={current} lang={lang} onAnswer={handleAnswer} onBack={() => setState((prev) => goBack(prev))} /> : null}
              {!current && isComplete(state) && (
                <div className="ayush-ready">
                  <span>✓</span><h2>Assessment questions completed</h2><p>Review the structured Ayurvedic summary and suggested focus areas.</p><button className="btn btn-primary" onClick={finish}>Generate Ayurvedic Summary →</button>
                </div>
              )}
            </div>
            <aside className="ayush-live-panel">
              <h2>Live assessment snapshot</h2>
              <div><span>Prakriti pattern</span><strong>{deriveDosha(answerMap(Object.values(state.answers)))}</strong></div>
              <div><span>Vikriti</span><strong>{selected("vk_current_imbalance")}</strong></div>
              <div><span>Agni</span><strong>{selected("ag_digestion_after_meal")}</strong></div>
              <div><span>Satva</span><strong>{selected("vh_satva")}</strong></div>
              <div><span>Dashavidha</span><strong>{["pk_body_frame", "dv_sara", "dv_satmya", "dv_vaya"].filter((id) => liveMap[id] !== undefined).length}/4 reported</strong></div>
              <small>Answers are patient-reported and are intended to support clinician review.</small>
            </aside>
          </div>
        </>
      ) : (
        <div className="ayush-results">
          <nav className="ayush-result-tabs" aria-label="Ayurvedic assessment sections">
            {[
              ["dashavidha", "1. Dashavidha Pariksha", "10-fold clinical assessment"],
              ["ashtavidha", "2. Ashtavidha & Trividha", "8-fold + 3-fold clinical examination"],
              ["nidana", "3. Nidana & Samprapti", "Causes & disease development"],
              ["pharma", "4. Pharmacopoeia & Panchakarma", "Medicines & five cleansing therapies"],
              ["pathya", "5. Pathya-Apathya", "Recommended & avoid"],
            ].map(([id, label]) => <button key={id} className={tab === id ? "active" : ""} onClick={() => setTab(id)} type="button">{label}</button>)}
          </nav>
          <section className="ayush-result-panel">
            {tab === "dashavidha" && <DashavidhaPanel map={map} guidance={guidance} />}
            {tab === "ashtavidha" && <AshtavidhaPanel map={map} />}
            {tab === "nidana" && <NidanaPanel map={map} />}
            {tab === "pharma" && <PharmaPanel guidance={guidance} />}
            {tab === "pathya" && <PathyaPanel guidance={guidance} />}
          </section>
          <div className="ayush-result-footer"><span>✓ Structured assessment saved for clinician review. No autonomous diagnosis or prescription.</span><button className="btn btn-primary" onClick={() => { const intakeFields = toIntakeFields(state, lang); onComplete?.({ complaintId: "ayurveda_assessment", intakeFields }); onContinue?.(); }}>Continue to Medical Documents →</button></div>
        </div>
      )}
    </section>
  );
}

function AyushQuestion({ question, lang, onAnswer, onBack }) {
  return (
    <VoiceQuestion
      question={question}
      lang={lang}
      onAnswer={onAnswer}
      wrapperClass="ayush-q-body"
      gridClass="ayush-option-grid"
      optionClass=""
      footer={
        <div className="ayush-q-actions">
          <button className="btn btn-ghost" onClick={onBack}>← Back</button>
          {question.required === false && question.type !== "text" && question.type !== "number" && question.type !== "duration" && (
            <button className="btn btn-ghost" onClick={() => onAnswer("")}>Skip question</button>
          )}
        </div>
      }
    />
  );
}

function DashavidhaPanel({ map, guidance }) {
  return <>
    <div className="ayush-result-heading"><div><h2>दशविध परीक्षा (10-Fold Clinical Assessment Matrix)</h2><p>Structured from the patient's answers, with missing parameters left for clinical examination.</p></div><span>🌿 Charaka-based framework</span></div>
    <div className="dashavidha-result-grid">{DASH_ITEMS.map(([label, ids], i) => <article key={label}><b>{i + 1}. {label}</b><small>{termMeaning(label) || (label === "Prakriti" ? "Baseline constitution" : label === "Vikriti" ? "Current morbidity / imbalance" : label === "Sara" ? "Dhatu / tissue vitality" : label === "Samhanana" ? "Body compactness" : label === "Pramana" ? "Anthropometry / BMI" : label === "Satmya" ? "Habituation / diet" : label === "Satva" ? "Mental resilience" : label === "Ahara Shakti" ? "Digestive capacity" : label === "Vihara / Vyayama" ? "Activity / endurance" : "Chronological stage")}</small><strong>{ids.length ? answerText(map, ids) : "To be assessed clinically"}</strong></article>)}</div>
    <div className="ayush-guidance-box"><div><span>Suggested focus</span><strong>{guidance.dosha}</strong></div><p>{guidance.focus[0]}</p><p>{guidance.focus[1]}</p></div>
  </>;
}

function AshtavidhaPanel({ map }) {
  return <><div className="ayush-result-heading"><div><h2>अष्टविध एवं त्रिविध परीक्षा</h2><p>Nadi, Jihva, Mutra, Mala, Shabda, Sparsha, Drik and Akriti, plus the threefold clinical view.</p></div><span>Yogaratnakara-inspired layout</span></div><div className="ashtavidha-result-grid">{ASHTA_ITEMS.map(([label, ids], i) => <article key={label}><b>{i + 1}. {label}</b><small>{termMeaning(label)}</small><strong>{ids.length ? answerText(map, ids) : "Clinician observation required"}</strong></article>)}</div><div className="trividha-result-grid">{TRIVIDHA_ITEMS.map(([label, ids]) => <article key={label}><b>{label}</b><small>{termMeaning(label)}</small><strong>{answerText(map, ids)}</strong></article>)}</div></>;
}

function NidanaPanel({ map }) { return <><div className="ayush-result-heading"><div><h2>निदान, संप्राप्ति एवं स्रोतस-विज्ञानी</h2><p>Reported contributing factors and progression pattern.</p></div><span>Structured etiopathogenesis profile</span></div><div className="nidana-columns"><article><h3>1. Nidana Sevanā <small>(reported causes / contributing factors)</small></h3><ul><li>{answerText(map, ["ns_suspected_trigger"])}</li><li>{answerText(map, ["ns_progression_pattern"])}</li><li>{answerText(map, ["ay_chronicity"])}</li></ul></article><article><h3>2. Samprapti <small>(disease development overview)</small></h3><ul><li>Dosha pattern: {deriveDosha(map)}</li><li>Agni: {answerText(map, ["ag_digestion_after_meal"])}</li><li>Koshtha: {answerText(map, ["ko_bowel_tendency"])}</li><li>Clinical verification required for Srotas (body channels), Dushya (affected tissues) and Sthana (disease site).</li></ul></article></div></>;
}

function PharmaPanel({ guidance }) { return <><div className="ayush-result-heading"><div><h2>🌿 Tailored Ayurvedic Formulation & Panchakarma Discussion</h2><p>Education-only suggestions to support a qualified Vaidya's final plan.</p></div><span>Govt. Ayurveda framework</span></div><div className="pharma-grid"><article><b>1. Agni & Ahara focus</b><p>{guidance.focus.find((x) => /Agni/i.test(x)) || "Maintain regular meals and discuss digestive support with a Vaidya."}</p></article><article><b>2. Dosha-balancing focus</b><p>{guidance.focus.find((x) => /Vata|Kapha/i.test(x)) || `Current reported pattern: ${guidance.dosha}.`}</p></article><article><b>3. Aushadha (Medicines / classical formulations)</b><p>Any classical formulation, dose, Anupana (medicine vehicle) or Sevanakala (medicine timing) should be selected only after clinical examination and contraindication review.</p></article><article><b>4. Panchakarma (Five therapeutic cleansing procedures)</b><p>Suitability, sequence and timing require in-person assessment; the app does not recommend Panchakarma autonomously.</p></article></div></>; }

function PathyaPanel({ guidance }) { return <><div className="ayush-result-heading"><div><h2>पथ्यापथ्य (Dietary & Lifestyle Do's and Don'ts)</h2><p>Practical, conservative lifestyle guidance generated from the patient's reported pattern.</p></div><span>AYUSH Health Promotion</span></div><div className="pathya-columns"><article className="pathya"><h3>● ✓ PATHYA <small>· Recommended / wholesome</small></h3>{guidance.pathya.map((x) => <p key={x}>• {x}</p>)}</article><article className="apathya"><h3>● ✕ APATHYA <small>· Avoid / unwholesome</small></h3>{guidance.apathya.map((x) => <p key={x}>• {x}</p>)}</article></div><div className="ayush-safety-note">{guidance.safety}</div></>; }
