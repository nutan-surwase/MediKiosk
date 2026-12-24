import { useEffect, useState } from "react";

const STORAGE_KEY = "medikiosk-accessibility-settings";
const DEFAULTS = { largeText: false, highContrast: false, easyTouch: false, reducedMotion: false };

function readSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    return { ...DEFAULTS, ...(saved && typeof saved === "object" ? saved : {}) };
  } catch {
    return DEFAULTS;
  }
}

export default function AccessibilityTools() {
  const [settings, setSettings] = useState(readSettings);
  const [announcement, setAnnouncement] = useState("Accessibility options available.");

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("mk-large-text", settings.largeText);
    root.classList.toggle("mk-high-contrast", settings.highContrast);
    root.classList.toggle("mk-easy-touch", settings.easyTouch);
    root.classList.toggle("mk-reduced-motion", settings.reducedMotion);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(settings)); } catch {}
  }, [settings]);

  const toggle = (key, label) => {
    setSettings((current) => {
      const next = { ...current, [key]: !current[key] };
      setAnnouncement(`${label} ${next[key] ? "enabled" : "disabled"}.`);
      return next;
    });
  };

  const reset = () => {
    setSettings(DEFAULTS);
    setAnnouncement("Accessibility settings reset to default.");
  };

  return (
    <>
      <a className="mk-skip-link" href="#app-main">Skip to main content</a>
      <details className="mk-accessibility-tools">
        <summary aria-label="Open accessibility settings">Accessibility</summary>
        <div className="mk-accessibility-panel" aria-label="Accessibility settings">
          <strong>Display and access</strong>
          <button type="button" aria-pressed={settings.largeText} onClick={() => toggle("largeText", "Large text")}>Large text: {settings.largeText ? "On" : "Off"}</button>
          <button type="button" aria-pressed={settings.highContrast} onClick={() => toggle("highContrast", "High contrast")}>High contrast: {settings.highContrast ? "On" : "Off"}</button>
          <button type="button" aria-pressed={settings.easyTouch} onClick={() => toggle("easyTouch", "Larger touch targets")}>Larger buttons: {settings.easyTouch ? "On" : "Off"}</button>
          <button type="button" aria-pressed={settings.reducedMotion} onClick={() => toggle("reducedMotion", "Reduced motion")}>Reduce motion: {settings.reducedMotion ? "On" : "Off"}</button>
          <button type="button" className="mk-accessibility-reset" onClick={reset}>Reset settings</button>
          <span className="mk-sr-only" role="status" aria-live="polite">{announcement}</span>
        </div>
      </details>
    </>
  );
}
