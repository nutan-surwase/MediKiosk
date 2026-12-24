import { useCallback, useEffect, useRef, useState } from "react";
import { speechLocale } from "./VoiceQuestion.jsx";

const clean = (value) => String(value || "").replace(/\s+/g, " ").trim();

function getVoice(locale) {
  const voices = window.speechSynthesis?.getVoices?.() || [];
  const base = locale.toLowerCase().split("-")[0];
  return voices.find((voice) => voice.lang?.toLowerCase() === locale.toLowerCase())
    || voices.find((voice) => voice.lang?.toLowerCase().startsWith(`${base}-`))
    || (base === "mr" ? voices.find((voice) => voice.lang?.toLowerCase().startsWith("hi-")) : null)
    || null;
}

/** Patient-only, scoped screen reader. It deliberately reads only the active
 * screen's actionable cards/form fields, never the whole page. */
export default function PatientAutoRead({ lang = "en", screenKey, scope = "auto", children }) {
  const rootRef = useRef(null);
  const runRef = useRef(0);
  const lastRunKeyRef = useRef("");
  const itemsRef = useRef([]);
  const [speakingElement, setSpeakingElement] = useState(null);
  const [autoEnabled, setAutoEnabled] = useState(() => {
    try { return sessionStorage.getItem("medikiosk-patient-auto-read") !== "off"; } catch { return true; }
  });
  const [status, setStatus] = useState("idle");
  const locale = speechLocale(lang);

  const stop = useCallback(() => {
    runRef.current += 1;
    window.speechSynthesis?.cancel?.();
    setSpeakingElement(null);
    setStatus("stopped");
  }, []);

  const speakItems = useCallback((items, force = false) => {
    if (!items?.length || !window.speechSynthesis || typeof window.SpeechSynthesisUtterance === "undefined") return;
    if (!autoEnabled && !force) return;
    const run = ++runRef.current;
    window.speechSynthesis.cancel();
    let index = 0;
    setStatus("speaking");
    const next = () => {
      if (run !== runRef.current) return;
      if (index >= items.length) {
        setSpeakingElement(null);
        setStatus("idle");
        return;
      }
      const item = items[index++];
      const message = clean(item.text);
      if (!message) return next();
      setSpeakingElement(item.element || null);
      const utterance = new SpeechSynthesisUtterance(message);
      const itemLocale = item.lang || locale;
      utterance.lang = itemLocale;
      const voice = getVoice(itemLocale);
      if (voice) utterance.voice = voice;
      utterance.rate = 1.08;
      utterance.onend = next;
      utterance.onerror = next;
      window.speechSynthesis.speak(utterance);
    };
    next();
  }, [autoEnabled, locale]);

  const collectItems = useCallback(() => {
    const root = rootRef.current;
    if (!root) return [];
    let elements = [];
    if (scope === "language-cards") {
      elements = [...root.querySelectorAll(".mk-language-card")].map((card) => {
        const native = card.querySelector(".mk-language-native");
        return { element: card, text: native?.textContent, lang: card.dataset.speechLang || locale };
      });
    } else if (scope === "choices") {
      elements = [...root.querySelectorAll(".entry-card, .consultation-choice-card, .mobile-choice-card")].map((card) => ({
        element: card,
        text: card.querySelector("strong")?.textContent || card.querySelector("h2")?.textContent || card.querySelector("b")?.textContent || card.getAttribute("aria-label")
      }));
    } else if (scope === "form") {
      const form = root.querySelector(".entry-form, form, .mobile-form, .registration-form");
      if (!form) return [];
      elements = [...form.querySelectorAll("h2, .large-field, .terminal-pick, .consent-check, .entry-form > button, .mobile-form button, .registration-form button")].map((element) => ({ element, text: element.innerText || element.textContent }));
    } else if (scope === "docs") {
      elements = [...root.querySelectorAll(".terminal-docs-actions .terminal-pick, .terminal-docs-buttons button, .terminal-docs-empty p, .terminal-docs-empty > span, .terminal-doc-card .terminal-doc-info, .terminal-doc-remove, .terminal-footer button")].map((element) => ({ element, text: element.innerText || element.textContent }));
    } else if (scope === "review") {
      elements = [...root.querySelectorAll(".review-detail, .human-loop-note, .mobile-review p, .terminal-footer button, .mobile-card > button")].map((element) => ({ element, text: element.innerText || element.textContent }));
    } else if (scope === "mobile-entry") {
      elements = [...root.querySelectorAll(".mobile-tabs button")].map((element) => ({ element, text: element.innerText || element.textContent }));
    } else if (scope === "mobile-form") {
      elements = [...root.querySelectorAll(".mobile-card .mobile-field, .mobile-card .mobile-pick, .mobile-card > button")].map((element) => ({ element, text: element.innerText || element.textContent }));
    } else if (scope === "mobile-records") {
      elements = [...root.querySelectorAll(".record-drop, .mobile-card > button")].map((element) => ({ element, text: element.innerText || element.textContent }));
    } else if (scope === "test-entry") {
      elements = [...root.querySelectorAll(".tests-tabs button")].map((element) => ({ element, text: element.innerText || element.textContent }));
    } else if (scope === "test-form") {
      elements = [...root.querySelectorAll(".tests-form-grid label, .tests-form-grid button")].map((element) => ({ element, text: element.innerText || element.textContent }));
    } else if (scope === "test-options") {
      elements = [...root.querySelectorAll(".tests-group h3")].map((element) => ({ element, text: element.innerText || element.textContent }));
    } else if (scope === "test-confirmation") {
      elements = [...root.querySelectorAll(".tests-ticket-top, .tests-ticket h2, .tests-ticket > p, .tests-code, .tests-booked-list, .tests-confirmation > button")].map((element) => ({ element, text: element.innerText || element.textContent }));
    } else if (scope === "none") {
      elements = [];
    } else {
      elements = [...root.querySelectorAll(".entry-card, .consultation-choice-card, .mobile-choice-card, .entry-form h2, .entry-form .large-field, .entry-form .terminal-pick, .entry-form .consent-check, .entry-form > button, .mobile-tabs button, .mobile-stepper, .mobile-card > h1")].map((element) => ({ element, text: element.innerText || element.textContent }));
    }
    return elements.filter((item) => clean(item.text) && item.element && item.element.getClientRects().length);
  }, [scope, locale]);

  const replay = useCallback(() => {
    const items = collectItems();
    itemsRef.current = items;
    speakItems(items, true);
  }, [collectItems, speakItems]);

  useEffect(() => {
    const runKey = `${screenKey || "screen"}|${scope}|${lang}`;
    lastRunKeyRef.current = runKey;
    let cancelled = false;
    let timer = null;
    let attempts = 0;
    let started = false;

    // Do not mark a screen as read until its targets are present and speech
    // has actually been queued. This also avoids React StrictMode's
    // development mount/cleanup cycle swallowing the first automatic read.
    const tryStart = () => {
      if (cancelled || started || !autoEnabled) return;
      let alreadyRead = false;
      try { alreadyRead = sessionStorage.getItem(`medikiosk-patient-read:${runKey}`) === "yes"; } catch {}
      if (alreadyRead) return;

      const items = collectItems();
      if (!items.length) {
        attempts += 1;
        if (attempts < 12) timer = window.setTimeout(tryStart, 250);
        return;
      }

      // Some browsers populate the speech voice list shortly after page load.
      // Wait briefly for it, but never hold the patient screen for long.
      const voices = window.speechSynthesis?.getVoices?.() || [];
      if (!voices.length && attempts < 6) {
        attempts += 1;
        timer = window.setTimeout(tryStart, 180);
        return;
      }

      started = true;
      itemsRef.current = items;
      try { sessionStorage.setItem(`medikiosk-patient-read:${runKey}`, "yes"); } catch {}
      speakItems(items);
    };

    timer = window.setTimeout(tryStart, 350);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      runRef.current += 1;
      window.speechSynthesis?.cancel?.();
      setSpeakingElement(null);
      setStatus("idle");
    };
  }, [screenKey, scope, lang, collectItems, autoEnabled, speakItems]);

  useEffect(() => {
    if (!speakingElement) return undefined;
    speakingElement.classList.add("mk-auto-speaking");
    return () => speakingElement.classList.remove("mk-auto-speaking");
  }, [speakingElement]);

  const toggleAuto = () => {
    const next = !autoEnabled;
    if (next) {
      try { sessionStorage.removeItem(`medikiosk-patient-read:${lastRunKeyRef.current}`); } catch {}
    }
    setAutoEnabled(next);
    try { sessionStorage.setItem("medikiosk-patient-auto-read", next ? "on" : "off"); } catch {}
    if (!next) stop();
  };

  return <div ref={rootRef} className="mk-patient-auto-read">
    {children}
    <div className="mk-patient-voice-controls" role="group" aria-label="Patient voice reading controls">
      <button type="button" className={autoEnabled ? "active" : ""} onClick={toggleAuto} aria-pressed={autoEnabled}>{autoEnabled ? "🔊 Auto Read ON" : "🔇 Auto Read OFF"}</button>
      <button type="button" onClick={() => { if (window.speechSynthesis?.paused) { window.speechSynthesis.resume(); setStatus("speaking"); } else { window.speechSynthesis?.pause?.(); setStatus("paused"); } }} disabled={status === "idle" || status === "stopped"}>{status === "paused" ? "▶ Resume" : "Ⅱ Pause"}</button>
      <button type="button" onClick={stop}>■ Stop</button>
      <button type="button" onClick={replay}>↻ Repeat</button>
    </div>
    <style>{`
      .mk-patient-auto-read .mk-auto-speaking{outline:3px solid #e5a900!important;outline-offset:4px!important;animation:mk-auto-read-pulse .75s ease-in-out infinite alternate;border-radius:10px!important;position:relative;z-index:1}
      @keyframes mk-auto-read-pulse{from{box-shadow:0 0 0 0 rgba(229,169,0,.12)}to{box-shadow:0 0 0 8px rgba(229,169,0,.24)}}
      .mk-patient-voice-controls{position:fixed;z-index:10020;left:50%;bottom:12px;transform:translateX(-50%);display:flex;flex-wrap:wrap;justify-content:center;gap:6px;padding:7px;background:rgba(255,255,255,.97);border:1px solid #d5e1eb;border-radius:13px;box-shadow:0 5px 22px rgba(18,52,77,.18);max-width:calc(100vw - 20px)}
      .mk-patient-voice-controls button{border:1px solid #cbd9e4;border-radius:8px;background:#fff;color:#12344d;padding:8px 10px;font-size:12px;font-weight:700;cursor:pointer}
      .mk-patient-voice-controls button.active{background:#123f5c;color:#fff;border-color:#123f5c}
      .mk-patient-voice-controls button:disabled{opacity:.45;cursor:not-allowed}
      @media(max-width:560px){.mk-patient-voice-controls{bottom:7px;gap:4px}.mk-patient-voice-controls button{font-size:11px;padding:7px}}
    `}</style>
  </div>;
}
