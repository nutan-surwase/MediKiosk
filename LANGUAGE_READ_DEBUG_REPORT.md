# MediKiosk Language + Read Website Debug Report

## Files inspected
- `src/components/Shared/LanguageReadTools.jsx`
- `src/components/Shared/language-read-tools.css`
- `src/context/DemoContext.jsx`
- `src/App.jsx`
- `src/i18n/dict.js`
- `src/main.jsx`
- `package.json`

## Root causes found in the previous implementation
1. The Google Translate callback was only registered in the branch that created the script. If the script element already existed, the callback/initialization path could be skipped.
2. Language application was attempted only at fixed 350/500/1400 ms intervals. If Google Translate had not created `.goog-te-combo` yet, the selected language was saved but not applied.
3. The previous CSS hid `.goog-te-gadget` completely. This could hide the translation control used by the script and made initialization harder to diagnose.
4. Read Website immediately collected the current DOM text. It did not wait for translation to finish or verify that the visible page had changed language, so English page text was sent to speech synthesis.
5. Speech synthesis was given a language tag but the code did not check whether the browser actually had a Hindi/Marathi voice. Browsers can fall back to a default English voice when a requested voice is unavailable.
6. React replaces portal content during navigation and questionnaire steps. Newly rendered text could therefore return in English after the initial translation pass.

## Corrections made
- Reworked translator initialization so the callback is registered before script loading and the widget is initialized whether the script is newly loaded or already present.
- Added a retry-based wait for the Google Translate language select instead of relying on fixed short delays.
- Kept the Google Translate widget off-screen without applying `display:none` to the entire gadget.
- Added language reapplication after top-level portal changes and after React updates inside `#app-main`, with a short lock to avoid repeatedly translating the translator's own DOM mutations.
- Added a translation-state check before Read Website starts. It will no longer silently read the English DOM while Hindi/Marathi is selected.
- Added browser voice detection. Hindi/Marathi reading now requires an installed matching speech voice; if unavailable, the interface displays a clear setup message instead of silently using English.
- Kept the global language preference in localStorage and retained the existing portal-refresh persistence code.

## Important limitations
- Website translation is still provided by Google's external Website Translator script. It requires an internet connection and can be blocked by network policy, browser privacy settings, or extensions. It can also mistranslate clinical terminology; clinical text must be reviewed before real-world use.
- Hindi/Marathi speech requires the corresponding text-to-speech voice to be installed and exposed by the browser/Windows. The code checks for the voice and reports when it is missing.
- This patch does not replace the application's entire UI with a fully hand-authored translation dictionary. The existing `src/i18n/dict.js` is only used by components that call its translation helpers. Google Translate remains the mechanism for broad coverage across the existing UI.
- A full Vite production build and browser end-to-end test could not be completed in this environment because dependency installation (`npm ci`) timed out and Vite was unavailable. ZIP integrity and source-level checks were completed; this report does not claim a successful production build.
