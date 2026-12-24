import { useCallback, useEffect, useRef, useState } from "react";
import { useDemo } from "../../context/DemoContext.jsx";
import "./language-read-tools.css";

const LANGUAGES = [
  { code: "en", label: "English", voice: "en-IN", name: "English" },
  { code: "hi", label: "हिंदी", voice: "hi-IN", name: "Hindi" },
  { code: "mr", label: "मराठी", voice: "mr-IN", name: "Marathi" },
];
const SCRIPT_ID = "medikiosk-google-translate-script";

function saveLanguage(code) {
  try { localStorage.setItem("medikiosk-global-language", code); } catch {}
  // Google Translate reads this cookie during initialization and navigation.
  const cookieValue = code === "en" ? "/en/en" : `/en/${code}`;
  document.cookie = `googtrans=${cookieValue};path=/;max-age=31536000;SameSite=Lax`;
}

function getTranslateSelect() {
  return document.querySelector(".goog-te-combo");
}

function waitForTranslateSelect(timeout = 15000) {
  return new Promise((resolve) => {
    const started = Date.now();
    const check = () => {
      const select = getTranslateSelect();
      if (select) return resolve(select);
      if (Date.now() - started >= timeout) return resolve(null);
      window.setTimeout(check, 200);
    };
    check();
  });
}

function triggerTranslation(select, code) {
  if (!select) return false;
  select.value = code;
  select.dispatchEvent(new Event("change", { bubbles: true }));
  return true;
}

function isPageTranslated() {
  const target = document.documentElement.lang?.toLowerCase() || "";
  if (target.startsWith("hi") || target.startsWith("mr")) return true;
  return [document.documentElement, document.body].some((node) =>
    node?.classList.contains("translated-ltr") || node?.classList.contains("translated-rtl")
  );
}

function waitForVoice(code, timeout = 2500) {
  return new Promise((resolve) => {
    const started = Date.now();
    const find = () => {
      const voices = window.speechSynthesis.getVoices();
      const exact = voices.find((item) => item.lang?.toLowerCase() === LANGUAGES.find((x) => x.code === code)?.voice.toLowerCase());
      const regional = voices.find((item) => item.lang?.toLowerCase().startsWith(`${code}-`));
      if (exact || regional) return resolve(exact || regional);
      if (Date.now() - started >= timeout) return resolve(null);
      window.setTimeout(find, 150);
    };
    find();
  });
}

export default function LanguageReadTools({ showControls = true }) {
  const { lang, setGlobalLanguage } = useDemo();
  const [speaking, setSpeaking] = useState(false);
  const [translateStatus, setTranslateStatus] = useState("Loading language service…");
  const utteranceRef = useRef(null);
  const translateReadyRef = useRef(false);
  const pendingLanguageRef = useRef(lang);
  const translationLockRef = useRef(false);
  const translationUnlockTimerRef = useRef(null);

  const loadTranslator = useCallback(() => {
    if (window.google?.translate?.TranslateElement) {
      try {
        const host = document.getElementById("medikiosk-google-translate-engine");
        if (host && !host.dataset.initialized) {
          new window.google.translate.TranslateElement({
            pageLanguage: "en",
            includedLanguages: "en,hi,mr",
            autoDisplay: false,
            multilanguagePage: true,
          }, host);
          host.dataset.initialized = "true";
        }
      } catch (error) {
        setTranslateStatus("Language service initialization failed. Refresh and try again.");
      }
      return;
    }

    // The callback must exist before the external script is requested.
    window.googleTranslateElementInit = () => {
      try {
        const host = document.getElementById("medikiosk-google-translate-engine");
        if (host && window.google?.translate?.TranslateElement && !host.dataset.initialized) {
          new window.google.translate.TranslateElement({
            pageLanguage: "en",
            includedLanguages: "en,hi,mr",
            autoDisplay: false,
            multilanguagePage: true,
          }, host);
          host.dataset.initialized = "true";
        }
        translateReadyRef.current = true;
        setTranslateStatus("Language service ready");
      } catch {
        setTranslateStatus("Could not initialize translation service.");
      }
    };

    let script = document.getElementById(SCRIPT_ID);
    if (!script) {
      script = document.createElement("script");
      script.id = SCRIPT_ID;
      script.src = "https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit";
      script.async = true;
      script.onerror = () => setTranslateStatus("Translation service did not load. Check internet access or network restrictions.");
      document.head.appendChild(script);
    }
  }, []);

  useEffect(() => {
    saveLanguage(lang);
    loadTranslator();
    let cancelled = false;
    (async () => {
      const select = await waitForTranslateSelect();
      if (cancelled) return;
      if (!select) {
        setTranslateStatus("Translation service unavailable. Check internet access and reload.");
        return;
      }
      translateReadyRef.current = true;
      if (lang !== "en") {
        translationLockRef.current = true;
        window.clearTimeout(translationUnlockTimerRef.current);
        translationUnlockTimerRef.current = window.setTimeout(() => { translationLockRef.current = false; }, 4500);
        triggerTranslation(select, lang);
        setTranslateStatus(`Applying ${LANGUAGES.find((item) => item.code === lang)?.name}…`);
      } else {
        setTranslateStatus("English selected");
      }
    })();
    return () => { cancelled = true; };
  }, [lang, loadTranslator]);

  const changeLanguage = async (code) => {
    pendingLanguageRef.current = code;
    setGlobalLanguage(code);
    saveLanguage(code);
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    setSpeaking(false);
    if (code === "en") {
      setTranslateStatus("English selected. Reloading visible text…");
      // Reloading is the reliable way to remove Google Translate's rewritten DOM.
      window.location.reload();
      return;
    }
    setTranslateStatus(`Translating website to ${LANGUAGES.find((item) => item.code === code)?.name}…`);
    const select = await waitForTranslateSelect();
    if (!select) {
      setTranslateStatus("Translation service unavailable. Check internet access and reload.");
      return;
    }
    translationLockRef.current = true;
    window.clearTimeout(translationUnlockTimerRef.current);
    translationUnlockTimerRef.current = window.setTimeout(() => { translationLockRef.current = false; }, 4500);
    triggerTranslation(select, code);
    window.setTimeout(() => {
      if (pendingLanguageRef.current !== code) return;
      setTranslateStatus(isPageTranslated() ? `${LANGUAGES.find((item) => item.code === code)?.name} translation applied` : "Translation requested. If text stays English, the translation service may be blocked by your network.");
    }, 1800);
  };

  const readPage = async () => {
    if (!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) {
      setTranslateStatus("This browser does not support text-to-speech.");
      return;
    }
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }

    if (lang !== "en") {
      setTranslateStatus("Preparing translated text for reading…");
      const select = await waitForTranslateSelect(5000);
      if (select && select.value !== lang) triggerTranslation(select, lang);
      // Give the translation engine time to replace the visible text before reading it.
      await new Promise((resolve) => window.setTimeout(resolve, 2200));
      if (!isPageTranslated()) {
        setTranslateStatus("The page is still in English, so it cannot be read in the selected language. Check that Google Translate is not blocked, then select the language again.");
        return;
      }
    }

    const language = LANGUAGES.find((item) => item.code === lang) || LANGUAGES[0];
    const voice = await waitForVoice(lang);
    if (lang !== "en" && !voice) {
      setTranslateStatus(`No ${language.name} speech voice is installed in this browser/Windows. Add the ${language.name} text-to-speech voice in Windows language settings, then try again.`);
      return;
    }

    const main = document.getElementById("app-main") || document.body;
    const text = (main.innerText || main.textContent || "").replace(/\s+/g, " ").trim().slice(0, 14000);
    if (!text) {
      setTranslateStatus("There is no visible page text to read.");
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = language.voice;
    if (voice) utterance.voice = voice;
    utterance.rate = 0.92;
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = (event) => {
      setSpeaking(false);
      setTranslateStatus(`Speech could not start (${event.error || "unknown error"}).`);
    };
    utteranceRef.current = utterance;
    window.speechSynthesis.speak(utterance);
    setSpeaking(true);
    setTranslateStatus(`Reading in ${language.name}`);
  };

  // React replaces portal content during navigation. Ask Google Translate to
  // translate the newly rendered content again instead of leaving new screens
  // in English while the language selector still shows Hindi/Marathi.
  useEffect(() => {
    let timer;
    const onRouteChanged = () => {
      if (lang === "en") return;
      window.clearTimeout(timer);
      timer = window.setTimeout(async () => {
        const select = await waitForTranslateSelect(5000);
        if (select && !translationLockRef.current) {
          translationLockRef.current = true;
          window.clearTimeout(translationUnlockTimerRef.current);
          translationUnlockTimerRef.current = window.setTimeout(() => { translationLockRef.current = false; }, 4500);
          triggerTranslation(select, lang);
          setTranslateStatus(`Refreshing ${LANGUAGES.find((item) => item.code === lang)?.name} translation…`);
        }
      }, 350);
    };
    window.addEventListener("medikiosk-route-changed", onRouteChanged);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("medikiosk-route-changed", onRouteChanged);
    };
  }, [lang]);

  // Observe content changes inside a portal (for example, advancing a patient
  // questionnaire). Newly rendered React text is sent through the translator
  // once the previous translation pass has settled.
  useEffect(() => {
    const root = document.getElementById("app-main");
    if (!root || lang === "en") return undefined;
    let debounceTimer;
    const observer = new MutationObserver(() => {
      if (translationLockRef.current) return;
      window.clearTimeout(debounceTimer);
      debounceTimer = window.setTimeout(() => {
        if (translationLockRef.current) return;
        const select = getTranslateSelect();
        if (!select) return;
        translationLockRef.current = true;
        window.clearTimeout(translationUnlockTimerRef.current);
        translationUnlockTimerRef.current = window.setTimeout(() => { translationLockRef.current = false; }, 4500);
        triggerTranslation(select, lang);
      }, 650);
    });
    observer.observe(root, { childList: true, subtree: true, characterData: true });
    return () => {
      observer.disconnect();
      window.clearTimeout(debounceTimer);
    };
  }, [lang]);

  useEffect(() => () => {
    window.clearTimeout(translationUnlockTimerRef.current);
    if (window.speechSynthesis) window.speechSynthesis.cancel();
  }, []);

  return <>
    <div id="medikiosk-google-translate-engine" aria-hidden="true" />
    {showControls && <aside className="mk-language-read-tools" aria-label="Language and read website controls">
      <label className="mk-language-select-label" htmlFor="mk-global-language">Language</label>
      <select id="mk-global-language" value={lang} onChange={(event) => changeLanguage(event.target.value)} aria-label="Select website language">
        {LANGUAGES.map((item) => <option value={item.code} key={item.code}>{item.label}</option>)}
      </select>
      <button type="button" className={speaking ? "mk-read-button is-speaking" : "mk-read-button"} onClick={readPage} aria-pressed={speaking} title={speaking ? "Stop reading website" : "Read website aloud"}>
        <span aria-hidden="true">{speaking ? "⏹" : "🔊"}</span><span>{speaking ? "Stop reading" : "Read website"}</span>
      </button>
      <span className="mk-translation-status" role="status">{translateStatus}</span>
    </aside>}
  </>;
}
