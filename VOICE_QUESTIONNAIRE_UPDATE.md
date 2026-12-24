# MediKiosk Voice-Assisted Questionnaire Update

## Changes
- `src/components/Shared/QuestionEngineFlow.jsx`: question and option auto-read on each question; Marathi (`mr-IN`), Hindi (`hi-IN`), and English (`en-IN`) speech locales; Repeat/Pause/Resume/Stop controls; speech-to-text answer capture; spoken option matching with temporary highlight; free-text fallback for unmatched speech; manual free-text entry on option questions.
- `src/services/questionEngine.js`: preserves non-option free-text answers in the intake `symptoms` array while retaining the normalized answer object already used by the patient case/history.
- `src/services/redFlagEngine.js`: includes scalar free-text answer values in the existing deterministic warning-sign scan.
- `src/index.css`: styling for voice controls, transcript, free-text field, and selected-option blink; responsive wrapping and reduced-motion support.

## Browser/runtime notes
- Speech synthesis and speech recognition depend on browser support and installed language speech services. Chromium-based browsers commonly expose these APIs; recognition may require microphone permission and an internet connection.
- Voice option matching is exact/contains matching against the localized option label and option id. If speech does not match a predefined option, the recognized words remain available as free text and can be submitted.
- This is patient-reported intake and deterministic safety screening, not an AI diagnosis. Clinical decisions remain with qualified clinicians.

## Verification
- Source-level checks: completed for the modified component and service flow.
- Automated production build and live microphone/TTS testing: not yet run in this environment. Please run `npm run build` and test in Chrome/Edge with microphone permission and Marathi/Hindi/English selected.
