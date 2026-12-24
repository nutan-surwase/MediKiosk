// ---------------------------------------------------------------------------
// STEP 3 — Shared Adaptive Question Engine.
//
// ONE reusable, data-driven question engine used by BOTH Kiosk and Online
// Patient modes. Loads JSON question banks, walks common + disease-specific
// question lists honoring conditional branches, and produces normalized,
// language-independent answers that feed straight into the existing shared
// Patient Case (savePatientIntake) and the existing redFlagEngine field
// shape. Zero AI calls anywhere in this file.
// ---------------------------------------------------------------------------

import common from "../data/questions/common.json";
import chestPain from "../data/questions/chest-pain.json";
import fever from "../data/questions/fever.json";
import cough from "../data/questions/cough.json";
import headache from "../data/questions/headache.json";
import abdominalPain from "../data/questions/abdominal-pain.json";
import jointPain from "../data/questions/joint-pain.json";
import backPain from "../data/questions/back-pain.json";
import vomiting from "../data/questions/vomiting.json";
import diarrhea from "../data/questions/diarrhea.json";
import skinProblem from "../data/questions/skin-problem.json";
import diabetes from "../data/questions/diabetes.json";
import hypertension from "../data/questions/hypertension.json";
import injury from "../data/questions/injury.json";
import urinaryComplaint from "../data/questions/urinary-complaint.json";

// STEP 4 — AYUSH / Ayurveda question modules. Each is a small, focused JSON
// bank (same shape as disease banks) chained together into one continuous
// interview by startAyushInterview() below. Zero new architecture: reuses
// the exact same question/branch/priority/localize machinery as the
// modern-medicine complaint banks.
import ayushGeneral from "../data/questions/ayurveda/general.json";
import ayushPrakriti from "../data/questions/ayurveda/prakriti.json";
import ayushVikriti from "../data/questions/ayurveda/vikriti.json";
import ayushDashavidha from "../data/questions/ayurveda/dashavidha.json";
import ayushAshtavidha from "../data/questions/ayurveda/ashtavidha.json";
import ayushTrividha from "../data/questions/ayurveda/trividha.json";
import ayushAhara from "../data/questions/ayurveda/ahara.json";
import ayushVihara from "../data/questions/ayurveda/vihara.json";
import ayushAgni from "../data/questions/ayurveda/agni.json";
import ayushKoshtha from "../data/questions/ayurveda/koshtha.json";
import ayushNidanaSamprapti from "../data/questions/ayurveda/nidana-samprapti.json";

// Registry of all disease-specific complaint banks. Adding a new disease
// only requires: (1) a new JSON file, (2) one import line, (3) one entry
// here. No changes to KioskTerminal.jsx / MobilePortal.jsx are needed.
const COMPLAINT_BANKS = {
  chest_pain: chestPain,
  fever,
  cough,
  headache,
  abdominal_pain: abdominalPain,
  joint_pain: jointPain,
  back_pain: backPain,
  vomiting,
  diarrhea,
  skin_problem: skinProblem,
  diabetes,
  hypertension,
  injury,
  urinary_complaint: urinaryComplaint,
};

// STEP 4 — AYUSH modules in demo flow order (Step 9 of the brief):
// General Complaint -> Prakriti -> Vikriti -> Dashavidha -> Ashtavidha /
// Trividha -> Ahara -> Vihara -> Agni / Koshtha -> Nidana-Samprapti.
// Every module's `questions` are concatenated, in this order, into one
// AYUSH interview. Modules are conditional sections: since almost every
// question inside them is `required: false` / priority "relevant" or
// "optional", the engine's existing recomputeActiveIds()/isComplete()
// logic already means most patients are only asked a subset (Step 9/14 —
// "ask the right questions, not all questions"), without needing a second
// engine.
const AYUSH_MODULES_IN_ORDER = [
  ayushGeneral,
  ayushPrakriti,
  ayushVikriti,
  ayushDashavidha,
  ayushAshtavidha,
  ayushTrividha,
  ayushAhara,
  ayushVihara,
  ayushAgni,
  ayushKoshtha,
  ayushNidanaSamprapti,
];

// Single pseudo-"complaint" id representing the whole chained AYUSH
// interview. Kept out of COMPLAINT_BANKS/COMMON_COMPLAINT_OPTIONS so the
// Step 3 common-complaint picker UI is completely unaffected; callers
// enter this path explicitly via startAyushInterview() when
// consultationType === 'AYURVEDA' (Step 9).
export const AYUSH_COMPLAINT_ID = "ayurveda_assessment";

const COMMON_QUESTIONS_BY_ID = Object.fromEntries(
  common.questions.map((q) => [q.id, q])
);

// The buttons shown on the "common complaint" picker (Step 3 requirement).
// Order matches the brief's priority list of high-value demo conditions.
export const COMMON_COMPLAINT_OPTIONS = [
  "fever",
  "chest_pain",
  "cough",
  "headache",
  "abdominal_pain",
  "joint_pain",
  "back_pain",
  "vomiting",
  "diarrhea",
  "skin_problem",
  "urinary_complaint",
];

export function getAllComplaints() {
  return Object.values(COMPLAINT_BANKS);
}

export function getComplaintBank(complaintId) {
  if (complaintId === AYUSH_COMPLAINT_ID) return getAyushVirtualBank();
  return COMPLAINT_BANKS[complaintId] || null;
}

function localize(field, lang, fallbackLang = "en") {
  if (!field) return "";
  return field[lang] ?? field[fallbackLang] ?? field.en ?? Object.values(field)[0] ?? "";
}

// Builds a single virtual "bank" object (same shape as a disease JSON file)
// by concatenating every AYUSH module's questions in flow order. This is
// the only place that knows about the individual module files — everything
// downstream (buildQuestionList, recomputeActiveIds, localizeQuestion,
// answerQuestion, toIntakeFields) treats it exactly like any other
// complaint bank, so no second engine is needed (Step 7/17 compliance).
function getAyushVirtualBank() {
  const questions = AYUSH_MODULES_IN_ORDER.flatMap((mod) =>
    (mod.questions || []).map((q) => ({ ...q, ayushModule: mod.id }))
  );
  return {
    id: AYUSH_COMPLAINT_ID,
    name: {
      en: "Ayurveda / AYUSH Assessment",
      hi: "आयुर्वेद / आयुष मूल्यांकन",
      mr: "आयुर्वेद / आयुष मूल्यांकन",
    },
    icon: "🌿",
    aliases: [],
    // Reuse the shared common history bank (onset, severity, history,
    // medicines, allergy) ahead of the AYUSH-specific modules, exactly as
    // every modern-medicine bank does (Step 1/9).
    commonQuestions: [
      "common_onset",
      "common_severity",
      "common_progression",
      "common_history",
      "common_medicines",
      "common_allergy",
    ],
    questions,
  };
}

// Build the ordered list of question definitions for a complaint: its
// declared common questions first, then its disease-specific questions.
// Common question ids not listed on the bank fall back to a sensible
// default core set so a hand-authored JSON that omits `commonQuestions`
// still works.
const DEFAULT_COMMON_IDS = [
  "common_onset",
  "common_severity",
  "common_history",
  "common_medicines",
  "common_allergy",
];

function buildQuestionList(bank) {
  const commonIds = bank.commonQuestions || DEFAULT_COMMON_IDS;
  const commonQs = commonIds
    .map((id) => COMMON_QUESTIONS_BY_ID[id])
    .filter(Boolean)
    .map((q) => ({ ...q, source: "common" }));
  const diseaseQs = (bank.questions || []).map((q) => ({
    ...q,
    source: "disease",
  }));
  return [...commonQs, ...diseaseQs];
}

// ---------------------------------------------------------------------------
// Engine state shape:
//   {
//     complaintId,
//     questionList: [...],       // full ordered list (base, before branching)
//     activeIds: [id, ...],      // ids currently "live" given answers so far
//     answers: { [questionId]: normalizedAnswer },
//     currentIndex: 0,
//   }
// ---------------------------------------------------------------------------

/**
 * Start a new interview for a complaint. Returns the initial engine state.
 */
export function startInterview(complaintId) {
  const bank = getComplaintBank(complaintId);
  if (!bank) return null;
  const questionList = buildQuestionList(bank);
  return {
    complaintId,
    questionList,
    activeIds: questionList.map((q) => q.id),
    answers: {},
    currentIndex: 0,
  };
}

/**
 * STEP 4 — Start the chained AYUSH/Ayurveda interview (Step 9 flow). Used
 * when consultationType === 'AYURVEDA' instead of startInterview(). Returns
 * an engine state identical in shape to a normal complaint interview, so
 * every other function in this file (getNextQuestion, answerQuestion,
 * goBack, isComplete, getProgress, toIntakeFields) works unchanged.
 */
export function startAyushInterview() {
  return startInterview(AYUSH_COMPLAINT_ID);
}

export function isAyushComplaint(complaintId) {
  return complaintId === AYUSH_COMPLAINT_ID;
}

function findQuestion(state, id) {
  return state.questionList.find((q) => q.id === id) || null;
}

// Recompute which question ids are "active" (should be asked) given the
// current answers. This walks the base ordered list and, for any question
// with `branches`, only keeps the branch's follow-up ids if the matching
// answer was given — implementing Step 17 (editing an earlier answer
// recalculates/removes stale follow-ups).
function recomputeActiveIds(state) {
  const alwaysOnIds = new Set(state.questionList.map((q) => q.id));
  const branchOnlyIds = new Set();
  const enabledBranchIds = new Set();

  for (const q of state.questionList) {
    if (!q.branches) continue;
    for (const followUps of Object.values(q.branches)) {
      for (const id of followUps) branchOnlyIds.add(id);
    }
  }

  for (const q of state.questionList) {
    if (!q.branches) continue;
    const answer = state.answers[q.id];
    if (answer === undefined) continue;
    const branchKey = answer.value === true ? "yes" : answer.value === false ? "no" : String(answer.value);
    const followUps = q.branches[branchKey];
    if (followUps) followUps.forEach((id) => enabledBranchIds.add(id));
  }

  const activeIds = state.questionList
    .map((q) => q.id)
    .filter((id) => {
      if (!branchOnlyIds.has(id)) return true; // not a conditional question
      return enabledBranchIds.has(id);
    });

  return activeIds;
}

/**
 * Return the next unanswered active question (or null if the interview is
 * complete), given the language to localize question/option text into.
 */
export function getNextQuestion(state, lang = "en") {
  if (!state) return null;
  const activeIds = recomputeActiveIds(state);
  const nextId = activeIds.find((id) => state.answers[id] === undefined);
  if (!nextId) return null;
  const q = findQuestion(state, nextId);
  if (!q) return null;
  return localizeQuestion(q, lang);
}

function localizeQuestion(q, lang) {
  return {
    id: q.id,
    type: q.type,
    required: q.required !== false,
    source: q.source,
    ayushModule: q.ayushModule,
    text: localize(q.question, lang),
    options: (q.options || []).map((opt) => ({
      id: opt.id,
      label: localize(opt.label, lang),
      exclusive: !!opt.exclusive,
    })),
  };
}

/**
 * Record an answer for a question, normalizing it into a language-
 * independent shape (Step 8): { questionId, value, language, displayValue }.
 * Returns a NEW engine state (does not mutate the input).
 */
export function answerQuestion(state, questionId, rawValue, lang = "en") {
  const q = findQuestion(state, questionId);
  if (!q) return state;

  let value = rawValue;
  let displayValue = rawValue;

  if (q.type === "yes_no") {
    const normalizedRaw = String(rawValue ?? "").trim().toLocaleLowerCase();
    const yesValues = ["yes", "true", "होय", "हो", "हाँ", "हां"];
    const noValues = ["no", "false", "नाही", "नहीं"];
    if (rawValue === true || yesValues.includes(normalizedRaw)) {
      value = true;
      displayValue = localize({ en: "Yes", hi: "हाँ", mr: "होय" }, lang);
    } else if (rawValue === false || noValues.includes(normalizedRaw)) {
      value = false;
      displayValue = localize({ en: "No", hi: "नहीं", mr: "नाही" }, lang);
    } else {
      // A patient's spoken/typed answer outside the Yes/No choices is kept verbatim.
      value = String(rawValue ?? "");
      displayValue = value;
    }
  } else if (q.type === "single_choice" || q.type === "scale" || q.type === "body_location") {
    const opt = (q.options || []).find((o) => o.id === rawValue);
    value = rawValue;
    displayValue = opt ? localize(opt.label, lang) : rawValue;
  } else if (q.type === "multi_choice") {
    const ids = Array.isArray(rawValue) ? rawValue : [rawValue];
    value = ids;
    displayValue = ids
      .map((id) => {
        const opt = (q.options || []).find((o) => o.id === id);
        return opt ? localize(opt.label, lang) : id;
      })
      .join(", ");
  } else {
    // text, number, duration
    value = rawValue;
    displayValue = rawValue;
  }

  const normalizedAnswer = {
    questionId,
    value,
    language: lang,
    displayValue,
    source: "PATIENT",
  };

  const nextAnswers = { ...state.answers, [questionId]: normalizedAnswer };
  const nextState = { ...state, answers: nextAnswers };

  // Step 17 — recalculate branch state. If this answer changed such that a
  // previously-active follow-up question is no longer reachable, drop its
  // stale stored answer so it never leaks into the final normalized case.
  const activeIds = new Set(recomputeActiveIds(nextState));
  const prunedAnswers = Object.fromEntries(
    Object.entries(nextAnswers).filter(([id]) => activeIds.has(id))
  );

  return { ...nextState, answers: prunedAnswers };
}

/**
 * Move back to the previous active question. Answers are preserved
 * (Step 16 — Back navigation does not lose state).
 */
export function goBack(state) {
  const activeIds = recomputeActiveIds(state);
  const answeredIds = activeIds.filter((id) => state.answers[id] !== undefined);
  if (answeredIds.length === 0) return state;
  const lastAnsweredId = answeredIds[answeredIds.length - 1];
  const { [lastAnsweredId]: _removed, ...rest } = state.answers;
  return { ...state, answers: rest };
}

/**
 * Whether the interview has collected all required active questions.
 */
export function isComplete(state) {
  if (!state) return false;
  const activeIds = recomputeActiveIds(state);
  return activeIds.every((id) => {
    const q = findQuestion(state, id);
    if (!q || q.required === false) return true;
    return state.answers[id] !== undefined;
  });
}

/**
 * Progress info for display (Step 14). Uses actual question-tree progress,
 * not a fake timer-based percentage.
 */
export function getProgress(state) {
  if (!state) return { answered: 0, total: 0, percent: 0 };
  const activeIds = recomputeActiveIds(state);
  const answered = activeIds.filter((id) => state.answers[id] !== undefined).length;
  const total = activeIds.length;
  const percent = total ? Math.round((answered / total) * 100) : 0;
  return { answered, total, percent };
}

// ---------------------------------------------------------------------------
// Bridge to the existing shared Patient Case (Step 9/10) — converts the
// engine's normalized answers into exactly the flat clinical-meaning fields
// that savePatientIntake / redFlagEngine already expect (complaint,
// duration, severity, symptoms[], history[], allergies[], medicines[]),
// so existing consumers (HospitalDashboard, DoctorPortal, FHIR, History)
// keep working untouched.
// ---------------------------------------------------------------------------

const SEVERITY_LABELS = { mild: "1-3 Mild", moderate: "4-6 Moderate", severe: "7-10 Severe" };
const DURATION_LABELS = {
  today: "Today / Sudden Onset",
  "2_3_days": "2 – 3 Days",
  "1_week": "1 Week",
  over_month: "More than 1 Month",
};

export function toIntakeFields(state, lang = "en") {
  if (!state) return null;
  const bank = getComplaintBank(state.complaintId);
  const answers = state.answers;
  const get = (id) => answers[id];

  const onset = get("common_onset");
  const severity = get("common_severity");
  const history = get("common_history");
  const medicinesText = get("common_medicines");
  const allergy = get("common_allergy");

  const symptoms = [];
  // Preserve non-option free-text responses as patient-reported symptoms so
  // they flow into the shared case/history and deterministic red-flag screen.
  for (const [questionId, answer] of Object.entries(answers)) {
    const knownOptions = findQuestion(state, questionId)?.options || [];
    const customValues = (Array.isArray(answer?.value) ? answer.value : [answer?.value])
      .filter((v) => typeof v === "string" && v.trim() && !knownOptions.some((option) => option.id === v));
    if (customValues.length && !["common_medicines"].includes(questionId)) {
      customValues.forEach((v) => symptoms.push(`${questionId}: ${v.trim()}`));
    }
  }
  let breathlessness = false;
  let sweating = false;
  let confusion = false;
  for (const [qid, ans] of Object.entries(answers)) {
    if (!ans || ans.value !== true) continue;
    const id = qid.toLowerCase();
    if (/breathlessness|shortness|difficulty.?breathing/.test(id)) { breathlessness = true; symptoms.push("Breathlessness"); }
    if (/sweating|diaphoresis/.test(id)) { sweating = true; symptoms.push("Sweating"); }
    if (/confusion|drowsy/.test(id)) { confusion = true; symptoms.push("Confusion / unusual drowsiness"); }
    const labels = { cp_radiation:"Pain radiating to arm/jaw/back", vm_blood:"Blood in vomit", dr_blood:"Blood/mucus in stool", sk_swelling_face:"Facial/throat swelling", hd_worst_ever:"Sudden severe headache", in_bleeding:"Active bleeding", ur_blood:"Blood in urine", ur_flank_pain:"Flank/kidney area pain with fever" };
    if (labels[qid]) symptoms.push(labels[qid]);
  }

  const historyLabels = Array.isArray(history?.value)
    ? history.value.map((id) => {
        if (id === "hypertension") return "Hypertension / High BP";
        if (id === "diabetes") return "Diabetes";
        if (id === "asthma") return "Asthma";
        if (id === "heart_disease") return "Heart disease";
        const historyOptions = findQuestion(state, "common_history")?.options || [];
        if (typeof id === "string" && id !== "none" && !historyOptions.some((o) => o.id === id)) return id; // patient's own words
        return "None";
      })
    : [];

  const allergyLabel =
    allergy?.value === "penicillin"
      ? "Penicillin / Antibiotics"
      : allergy?.value === "nsaids"
      ? "NSAIDs / Painkillers"
      : "No Known Allergies";

  const medicines = (medicinesText?.value || "").trim()
    ? [medicinesText.value.trim()]
    : [];

  // STEP 4 — AYUSH structured output (Step 8/12 of the brief). When this
  // interview is the chained Ayurveda pathway, also derive the same
  // qualitative fields DoctorPortal.jsx already reads off `ayushData`
  // (prakritiTraits, vikritiImbalance, aharaShakti, satva, nidra,
  // dashavidhaStatus), sourced from this engine's own normalized answers
  // instead of AyushIntake.jsx's static hardcoded values. No autonomous
  // diagnosis is produced — only a structured summary of what the patient
  // reported, clearly labeled downstream as needing physician/Vaidya
  // verification (Step 10).
  const ayushData = isAyushComplaint(state.complaintId)
    ? buildAyushSummary(answers, lang)
    : undefined;

  return {
    complaint: localize(bank?.name, "en"), // canonical English label, existing consumers expect English text
    complaintDisplay: localize(bank?.name, lang),
    duration: DURATION_LABELS[onset?.value] || onset?.displayValue || "",
    severity: SEVERITY_LABELS[severity?.value] || severity?.displayValue || "",
    symptoms,
    history: historyLabels.length ? historyLabels : ["None"],
    allergies: [allergyLabel],
    medicines,
    // raw fields the existing redFlagEngine.evaluateRedFlags() expects
    breathlessness,
    sweating,
    confusion,
    // full normalized answer set, for the shared case's intake.answers
    answers: Object.values(answers),
    // STEP 4 — present only for the AYUSH pathway; undefined otherwise so
    // existing modern-medicine cases are byte-for-byte unchanged.
    ayushData,
  };
}

// STEP 4 — Builds the same qualitative AYUSH fields DoctorPortal.jsx
// already displays (see isAyush()/ayushInfo destructuring in
// components/Portals/DoctorPortal.jsx), from this engine's own answers.
// Every value is the patient's own reported selection, not a computed
// diagnosis — the Dashavidha "status" is simply how many of the tenfold
// module's own questions were answered, mirroring the honest "9/10
// Completed" style already used by AyushIntake.jsx.
function buildAyushSummary(answers, lang) {
  const get = (id) => answers[id];

  const prakritiAns = [get("pk_body_frame"), get("pk_appetite_tendency"), get("pk_temperament")].filter(Boolean);
  const prakritiTraits = prakritiAns.length
    ? prakritiAns.map((a) => a.displayValue).join(", ")
    : "Not discussed";

  const vikritiAns = get("vk_current_imbalance");
  const vikritiImbalance =
    vikritiAns && vikritiAns.displayValue ? vikritiAns.displayValue : "Not discussed";

  const aharaAns = get("ah_appetite_now");
  const aharaShakti = aharaAns ? aharaAns.displayValue : "Not discussed";

  const satvaAns = get("vh_satva");
  const satva = satvaAns ? satvaAns.displayValue : "Not discussed";

  const nidraAns = get("vh_nidra");
  const nidra = nidraAns ? nidraAns.displayValue : "Not discussed";

  const dashavidhaIds = ["dv_prakriti_note", "dv_sara", "dv_satmya", "dv_vaya"];
  const dashavidhaAnswered = dashavidhaIds.filter((id) => answers[id] !== undefined).length;

  return {
    prakritiTraits,
    vikritiImbalance,
    aharaShakti,
    satva,
    nidra,
    dashavidhaStatus: `${dashavidhaAnswered}/${dashavidhaIds.length} Completed`,
    // Full structured detail for a richer DoctorPortal view if/when it
    // chooses to read it; existing shorthand fields above remain the
    // compatibility surface so DoctorPortal.jsx needs zero changes.
    chiefComplaint: get("ay_chief_complaint")?.displayValue || "Not discussed",
    chronicity: get("ay_chronicity")?.displayValue || "Not discussed",
    agni: get("ag_digestion_after_meal")?.displayValue || "Not discussed",
    koshtha: get("ko_bowel_tendency")?.displayValue || "Not discussed",
    nidanaTrigger: get("ns_suspected_trigger")?.displayValue || "Not discussed",
    language: lang,
    source: "PATIENT",
    verificationNote: "Structured assessment — physician/Vaidya verification required.",
  };
}

export function getComplaintLabel(complaintId, lang = "en") {
  const bank = getComplaintBank(complaintId);
  return bank ? localize(bank.name, lang) : "";
}

export function getComplaintIcon(complaintId) {
  const bank = getComplaintBank(complaintId);
  return bank?.icon || "🩺";
}
