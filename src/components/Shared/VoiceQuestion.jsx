import { useEffect, useRef, useState } from "react";

// ---------------------------------------------------------------------------
// VoiceQuestion — one question screen with full voice assistance.
//
//  1. READ ALOUD: the question, then every option one by one, in the website's
//     current language. The option being spoken BLINKS while its name is said.
//  2. SPEAK YOUR ANSWER: the patient taps the mic button and speaks.
//       - If it matches an option  -> that option blinks and is selected.
//       - If it does NOT match any option -> the spoken words themselves are
//         accepted as the answer (free text) and the interview moves on.
//
// Used by the general question flow (Kiosk + Online) and the AYUSH assessment.
// ---------------------------------------------------------------------------

const LOCALES = { en: "en-IN", hi: "hi-IN", mr: "mr-IN", te: "te-IN", ta: "ta-IN", kn: "kn-IN", bn: "bn-IN", gu: "gu-IN" };
export const speechLocale = (lang) => LOCALES[lang] || "en-IN";

const LABELS = {
  en: { repeat: "Repeat", pause: "Pause", resume: "Resume", stop: "Stop", speak: "Speak Your Answer", listening: "Listening… Speak now", reading: "Reading question and options…", transcript: "Recognized answer", free: "Or type your answer", submit: "Use this answer", cont: "Continue →", skip: "Skip", unsupportedTts: "Text-to-speech is not available in this browser.", unsupported: "Voice recognition is not supported here. You can type your answer.", noSpeech: "No speech was detected. Please try again or type your answer.", saving: "Answer received…" },
  hi: { repeat: "फिर से सुनें", pause: "रोकें", resume: "जारी रखें", stop: "बंद करें", speak: "अपना जवाब बोलें", listening: "सुन रहे हैं… अब बोलें", reading: "प्रश्न और विकल्प पढ़े जा रहे हैं…", transcript: "पहचाना गया जवाब", free: "या अपना जवाब लिखें", submit: "यह जवाब इस्तेमाल करें", cont: "आगे बढ़ें →", skip: "छोड़ें", unsupportedTts: "इस ब्राउज़र में आवाज़ उपलब्ध नहीं है।", unsupported: "इस ब्राउज़र में आवाज़ पहचान उपलब्ध नहीं है। आप जवाब लिख सकते हैं।", noSpeech: "आवाज़ सुनाई नहीं दी। फिर कोशिश करें या जवाब लिखें।", saving: "जवाब मिल गया…" },
  mr: { repeat: "पुन्हा ऐका", pause: "थांबवा", resume: "पुन्हा सुरू करा", stop: "बंद करा", speak: "तुमचे उत्तर बोला", listening: "ऐकत आहे… आता बोला", reading: "प्रश्न आणि पर्याय वाचले जात आहेत…", transcript: "ओळखलेले उत्तर", free: "किंवा तुमचे उत्तर लिहा", submit: "हे उत्तर वापरा", cont: "पुढे →", skip: "वगळा", unsupportedTts: "या ब्राउझरमध्ये आवाज उपलब्ध नाही.", unsupported: "या ब्राउझरमध्ये आवाज ओळख उपलब्ध नाही. तुम्ही उत्तर लिहू शकता.", noSpeech: "आवाज ऐकू आला नाही. पुन्हा प्रयत्न करा किंवा उत्तर लिहा.", saving: "उत्तर मिळाले…" },
};

const YES_LABEL = { en: "Yes", hi: "हाँ", mr: "होय" };
const NO_LABEL = { en: "No", hi: "नहीं", mr: "नाही" };
const YES_WORDS = ["yes", "yeah", "yep", "yup", "haan", "han", "ha", "haa", "हाँ", "हां", "हो", "होय", "बरोबर"];
const NO_WORDS = ["no", "nope", "nahi", "nahin", "नहीं", "नही", "नाही", "नको", "नाय"];

// ---- Pick the best installed voice for the language -----------------------
function pickVoice(locale) {
  const voices = window.speechSynthesis?.getVoices?.() || [];
  if (!voices.length) return { voice: null, lang: locale };
  const want = locale.toLowerCase();
  const base = want.split("-")[0];
  const vLang = (v) => String(v.lang || "").replace("_", "-").toLowerCase();
  const exact = voices.find((v) => vLang(v) === want);
  if (exact) return { voice: exact, lang: exact.lang };
  const prefix = voices.find((v) => vLang(v).startsWith(base));
  if (prefix) return { voice: prefix, lang: prefix.lang };
  // Marathi voices are often missing; Hindi (Devanagari) reads Marathi text fine.
  if (base === "mr") {
    const hi = voices.find((v) => vLang(v).startsWith("hi"));
    if (hi) return { voice: hi, lang: hi.lang };
  }
  return { voice: null, lang: locale };
}

// ---- Match what the patient said against the options ----------------------
const norm = (value) =>
  String(value ?? "")
    .toLocaleLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, " ")
    .trim();

const phraseIn = (haystack, needle) => ` ${haystack} `.includes(` ${needle} `);

export function matchSpokenOptions(spoken, options, type) {
  const heard = norm(spoken);
  if (!heard) return [];
  const scored = [];
  for (const opt of options) {
    let candidates = [opt.spoken, opt.label, String(opt.id).replace(/_/g, " "), ...(opt.aliases || [])];
    if (type === "yes_no") candidates = [...candidates, ...(opt.id === "yes" ? YES_WORDS : NO_WORDS)];
    candidates = [...new Set(candidates.map(norm).filter(Boolean))];
    let best = 0;
    for (const c of candidates) {
      if (c === heard) best = Math.max(best, 3000 + c.length);
      else if (phraseIn(heard, c)) best = Math.max(best, 2000 + c.length);
      else if (heard.length >= 3 && phraseIn(c, heard)) best = Math.max(best, 1000 + heard.length);
    }
    if (best) scored.push({ id: opt.id, score: best });
  }
  if (!scored.length) return [];

  if (type === "multi_choice") {
    const strong = scored.filter((s) => s.score >= 2000);
    const picked = strong.length ? strong : scored.length === 1 ? scored : [];
    const ids = picked.map((s) => s.id);
    const exclusive = options.find((o) => o.exclusive && ids.includes(o.id));
    return exclusive ? [exclusive.id] : ids;
  }
  if (type === "yes_no" && scored.length > 1) return []; // "yes … no" — treat as free text
  scored.sort((a, b) => b.score - a.score);
  if (scored.length > 1 && scored[0].score === scored[1].score) return []; // ambiguous
  return [scored[0].id];
}

export default function VoiceQuestion({
  question,
  lang = "en",
  onAnswer,
  wrapperClass = "terminal-question",
  gridClass = "tap-grid",
  optionClass = "qe-tap",
  footer = null,
  extraTop = null,
}) {
  const L = LABELS[lang] || LABELS.en;
  const locale = speechLocale(lang);

  const [multiSelection, setMultiSelection] = useState([]);
  const [textValue, setTextValue] = useState("");
  const [transcript, setTranscript] = useState("");
  const [voiceStatus, setVoiceStatus] = useState("");
  const [highlighted, setHighlighted] = useState([]); // matched by the patient's voice
  const [speakingId, setSpeakingId] = useState(null); // option currently being read aloud
  const [listening, setListening] = useState(false);

  const recognitionRef = useRef(null);
  const submitTimerRef = useRef(null);
  const runRef = useRef(0); // invalidates stale speech events after cancel()

  const options =
    question.type === "yes_no"
      ? [
          { id: "yes", label: YES_LABEL[lang] || YES_LABEL.en },
          { id: "no", label: NO_LABEL[lang] || NO_LABEL.en },
        ]
      : question.options || [];
  const hasOptions = options.length > 0;

  // ---- Read aloud: question, then each option, blinking the current one ----
  const stopSpeaking = () => {
    runRef.current += 1;
    window.speechSynthesis?.cancel?.();
    setSpeakingId(null);
  };

  const speakQuestion = () => {
    const synth = window.speechSynthesis;
    if (!synth || typeof SpeechSynthesisUtterance === "undefined") {
      setVoiceStatus(L.unsupportedTts);
      return;
    }
    synth.cancel();
    const run = ++runRef.current;
    const queue = [{ text: question.text, optionId: null }, ...options.map((o) => ({ text: o.spoken || o.label, optionId: o.id }))].filter((q) => q.text);
    const { voice, lang: voiceLang } = pickVoice(locale);

    queue.forEach((item, index) => {
      const utterance = new SpeechSynthesisUtterance(item.text);
      // Some languages fall back to English text in the question bank; read that with an English voice.
      const englishOnly = lang !== "en" && /^[\x00-\x7F]*$/.test(item.text);
      utterance.lang = englishOnly ? "en-IN" : voiceLang;
      if (voice && !englishOnly) utterance.voice = voice;
      utterance.rate = 0.88;
      utterance.onstart = () => {
        if (run !== runRef.current) return;
        setSpeakingId(item.optionId);
      };
      const finish = () => {
        if (run !== runRef.current) return;
        if (index === queue.length - 1) {
          setSpeakingId(null);
          setVoiceStatus("");
        }
      };
      utterance.onend = finish;
      utterance.onerror = finish;
      synth.speak(utterance);
    });
    setVoiceStatus(L.reading);
  };

  useEffect(() => {
    const synth = window.speechSynthesis;
    let timer;
    let started = false;
    const begin = () => {
      if (started) return;
      started = true;
      synth?.removeEventListener?.("voiceschanged", begin);
      speakQuestion();
    };
    if (synth && (synth.getVoices?.() || []).length === 0) {
      // Voices load asynchronously in Chrome — wait briefly so the right language voice is chosen.
      synth.addEventListener?.("voiceschanged", begin);
      timer = window.setTimeout(begin, 400);
    } else {
      begin();
    }
    return () => {
      started = true;
      if (timer) window.clearTimeout(timer);
      synth?.removeEventListener?.("voiceschanged", begin);
      runRef.current += 1;
      synth?.cancel?.();
      recognitionRef.current?.stop?.();
      if (submitTimerRef.current) window.clearTimeout(submitTimerRef.current);
    };
    // The component is keyed by question id; a language change should replay it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [question.id, lang]);

  // ---- Answer by voice -------------------------------------------------------
  const scheduleSubmit = (value, delay) => {
    if (submitTimerRef.current) window.clearTimeout(submitTimerRef.current);
    setVoiceStatus(L.saving);
    submitTimerRef.current = window.setTimeout(() => onAnswer(value), delay);
  };

  const handleVoiceResult = (spoken) => {
    const said = String(spoken || "").trim();
    setTranscript(said);
    if (!said) return;

    if (!hasOptions) {
      // text / number / duration questions: the spoken words are the answer
      setTextValue(said);
      scheduleSubmit(said, 900);
      return;
    }

    const ids = matchSpokenOptions(said, options, question.type);
    if (ids.length) {
      setHighlighted(ids);
      if (question.type === "multi_choice") {
        setMultiSelection(ids);
        scheduleSubmit(ids, 750);
      } else if (question.type === "yes_no") {
        scheduleSubmit(ids[0] === "yes", 750);
      } else {
        scheduleSubmit(ids[0], 750);
      }
      return;
    }

    // Not one of the listed options — still accept what the patient said.
    setHighlighted([]);
    setTextValue(said);
    scheduleSubmit(question.type === "multi_choice" ? [said] : said, 1100);
  };

  const startListening = () => {
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) {
      setVoiceStatus(L.unsupported);
      return;
    }
    try {
      stopSpeaking(); // so the microphone does not hear the question being read
      recognitionRef.current?.stop?.();
      if (submitTimerRef.current) window.clearTimeout(submitTimerRef.current);
      setHighlighted([]);
      const recognition = new Recognition();
      let gotFinal = false;
      recognition.lang = locale;
      recognition.interimResults = true;
      recognition.continuous = false;
      recognition.maxAlternatives = 1;
      recognition.onstart = () => {
        setListening(true);
        setVoiceStatus(L.listening);
      };
      recognition.onerror = (event) => {
        setListening(false);
        setVoiceStatus(event.error === "no-speech" ? L.noSpeech : L.unsupported);
      };
      recognition.onend = () => {
        setListening(false);
        if (!gotFinal) setVoiceStatus((current) => (current === L.listening ? L.noSpeech : current));
      };
      recognition.onresult = (event) => {
        const result = event.results[event.results.length - 1];
        const text = result?.[0]?.transcript || "";
        if (result?.isFinal) {
          gotFinal = true;
          handleVoiceResult(text);
        } else {
          setTranscript(text);
        }
      };
      recognitionRef.current = recognition;
      setTranscript("");
      recognition.start();
    } catch {
      setListening(false);
      setVoiceStatus(L.unsupported);
    }
  };

  // ---- Tap handling -------------------------------------------------------
  const toggleMulti = (id) =>
    setMultiSelection((current) => {
      const exclusiveOpt = options.find((o) => o.exclusive);
      if (exclusiveOpt && id === exclusiveOpt.id) return [id];
      const withoutExclusive = current.filter((x) => x !== exclusiveOpt?.id);
      return withoutExclusive.includes(id) ? withoutExclusive.filter((x) => x !== id) : [...withoutExclusive, id];
    });

  const tapOption = (opt) => {
    if (question.type === "yes_no") onAnswer(opt.id === "yes");
    else if (question.type === "multi_choice") toggleMulti(opt.id);
    else onAnswer(opt.id);
  };

  const optionClasses = (opt) =>
    [
      optionClass,
      multiSelection.includes(opt.id) ? "active" : "",
      highlighted.includes(opt.id) ? "qe-voice-highlight" : "",
      speakingId === opt.id ? "qe-voice-speaking" : "",
    ]
      .filter(Boolean)
      .join(" ");

  // ---- UI --------------------------------------------------------------------
  const voiceControls = (
    <div className="qe-voice-panel" aria-label="Voice assistance">
      <div className="qe-voice-actions">
        <button type="button" className={`btn btn-primary btn-sm qe-mic ${listening ? "qe-mic-listening" : ""}`} onClick={startListening} aria-pressed={listening}>🎙 {L.speak}</button>
        <button type="button" className="btn btn-outline btn-sm" onClick={speakQuestion}>{L.repeat}</button>
        <button type="button" className="btn btn-outline btn-sm" onClick={() => window.speechSynthesis?.pause?.()}>{L.pause}</button>
        <button type="button" className="btn btn-outline btn-sm" onClick={() => window.speechSynthesis?.resume?.()}>{L.resume}</button>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => {
            stopSpeaking();
            recognitionRef.current?.stop?.();
            setVoiceStatus("");
          }}
        >
          {L.stop}
        </button>
      </div>
      {voiceStatus && <p className="qe-voice-status" role="status" aria-live="polite">{voiceStatus}</p>}
      {transcript && <p className="qe-transcript" aria-live="polite"><strong>{L.transcript}:</strong> {transcript}</p>}
    </div>
  );

  const freeTextEntry = (
    <div className="qe-free-answer">
      <label className="large-field">
        <span>{L.free}</span>
        <input
          value={textValue}
          onChange={(e) => setTextValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && textValue.trim()) onAnswer(question.type === "multi_choice" ? [textValue.trim()] : textValue.trim());
          }}
        />
      </label>
      <button
        type="button"
        className="btn btn-outline btn-sm"
        disabled={!textValue.trim()}
        onClick={() => onAnswer(question.type === "multi_choice" ? [textValue.trim()] : textValue.trim())}
      >
        {L.submit}
      </button>
    </div>
  );

  return (
    <section className={wrapperClass}>
      <h2>{question.text}</h2>
      {extraTop}
      {voiceControls}
      {hasOptions && (
        <div className={gridClass}>
          {options.map((opt) => (
            <button type="button" key={opt.id} className={optionClasses(opt)} onClick={() => tapOption(opt)}>
              {opt.label}
            </button>
          ))}
        </div>
      )}
      {question.type === "multi_choice" && (
        <button type="button" className="btn btn-primary btn-sm" disabled={!multiSelection.length && question.required} onClick={() => onAnswer(multiSelection)}>
          {L.cont}
        </button>
      )}
      {freeTextEntry}
      {!hasOptions && (
        <div className="row">
          <button type="button" className="btn btn-primary btn-sm" onClick={() => onAnswer(textValue.trim())} disabled={!textValue.trim()}>{L.cont}</button>
          {!question.required && <button type="button" className="btn-ghost btn-sm" onClick={() => onAnswer("")}>{L.skip}</button>}
        </div>
      )}
      {footer}
    </section>
  );
}
