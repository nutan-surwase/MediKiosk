import { useDemo } from "../../context/DemoContext.jsx";
import PatientAutoRead from "../Shared/PatientAutoRead.jsx";
import "./language-welcome.css";

const LANGUAGES = [
  {
    code: "mr", native: "मराठी", english: "Marathi", symbol: "अ",
    title: "मेडीकिऑस्कमध्ये आपले स्वागत आहे", prompt: "पुढे जाण्यासाठी आपली भाषा निवडा.",
    button: "मराठी निवडा", voice: "mr-IN",
  },
  {
    code: "en", native: "English", english: "English", symbol: "A",
    title: "Welcome to MediKiosk", prompt: "Please select your language to continue.",
    button: "Select English", voice: "en-IN",
  },
  {
    code: "hi", native: "हिन्दी", english: "Hindi", symbol: "अ",
    title: "मेडीकिऑस्क में आपका स्वागत है", prompt: "आगे बढ़ने के लिए अपनी भाषा चुनें।",
    button: "हिन्दी चुनें", voice: "hi-IN",
  },
];

export default function LanguageWelcome({ onContinue }) {
  const { setGlobalLanguage } = useDemo();
  const chooseLanguage = (language) => {
    setGlobalLanguage(language.code);
    try { sessionStorage.setItem("medikiosk-language-welcome-complete", "yes"); } catch {}
    onContinue();
  };

  return (
    <main className="mk-welcome-page">
      <div className="mk-welcome-glow mk-welcome-glow-one" aria-hidden="true" />
      <div className="mk-welcome-glow mk-welcome-glow-two" aria-hidden="true" />
      <section className="mk-welcome-content">
        <div className="mk-welcome-brand">
          <span className="mk-welcome-logo" aria-hidden="true">✚</span>
          <div><span className="mk-welcome-brand-name">MEDIKIOSK</span><span className="mk-welcome-brand-caption">Patient Health Access Platform</span></div>
        </div>
        <div className="mk-welcome-heading">
          <span className="mk-welcome-eyebrow">WELCOME · स्वागत · स्वागत आहे</span>
          <h1>Choose Your Language</h1>
          <p>Select your preferred language to continue to MediKiosk.</p>
          <span className="mk-welcome-blink" aria-hidden="true">●</span>
        </div>
        <PatientAutoRead lang="en" screenKey="welcome-language-options" scope="language-cards">
          <div className="mk-language-cards" aria-label="Choose website language">
            {LANGUAGES.map((language) => (
              <button className="mk-language-card" type="button" key={language.code} data-speech-lang={language.voice} onClick={() => chooseLanguage(language)}>
                <span className="mk-language-symbol" aria-hidden="true">{language.symbol}</span>
                <span className="mk-language-native">{language.native}</span>
                <span className="mk-language-english">{language.english}</span>
                <span className="mk-language-choose">{language.button} <span aria-hidden="true">→</span></span>
              </button>
            ))}
          </div>
        </PatientAutoRead>
        <div className="mk-welcome-audio"><span aria-hidden="true">🔊</span> Only the three language names are read aloud. Use Repeat if you want to hear them again.</div>
        <footer className="mk-welcome-footer">MediKiosk · Multilingual and accessible patient care</footer>
      </section>
    </main>
  );
}
