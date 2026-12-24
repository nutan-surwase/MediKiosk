# Do Tests Portal — Change & Verification Notes

## Added
- Added a third Patient Access card: **Do Tests**.
- Added a dedicated diagnostic booking screen with existing-patient lookup and new-patient details.
- Added selectable categories: blood tests, imaging/radiology (including X-ray), urine/other samples, and heart/basic checks.
- Added date selection and time slots with a local demo capacity of four bookings per slot.
- Added a booking reference and demo verification code.
- Added a downloadable PDF booking confirmation containing patient details, selected tests, date, time, centre, reference and preparation/safety notes.
- Saved demo bookings in browser localStorage under `medikiosk-test-bookings-v1`.

## Files changed
- `src/App.jsx` — route for the new `tests` portal.
- `src/components/Landing/PatientGate.jsx` — added the Do Tests entry card and updated helper text.
- `src/components/Portals/DoTestsPortal.jsx` — new booking UI and flow.
- `src/styles/layout.css` — responsive styling for the new card and booking portal.

## Existing functionality
- Existing Kiosk, Mobile, Doctor, Hospital and X-ray components were not removed or intentionally modified.
- Existing patient case/demo data and authentication logic were not modified.
- PDF generation reuses the existing browser-side PDF helper in `xrayService.js`.

## Important prototype limitations
- This is a frontend-only demo: bookings are stored in the current browser only.
- The slots are simulated and are not connected to live hospital/lab availability.
- The demo access PIN follows the existing prototype pattern and is not real authentication or OTP verification.
- No SMS/email confirmation or hospital-side booking is connected.
- CT, MRI, ultrasound and other investigations may require a doctor's prescription, clinical review, safety screening or preparation. The catalogue is not medical advice.
- The PDF is a booking confirmation, not a prescription or test report.

## Verification
- Source edits and imports were reviewed manually.
- A production build could not be run in this environment because dependency installation did not complete (registry install timed out; offline cache lacked the Vite plugin tarball). Please run `npm install` and `npm run build` in the extracted project on the development machine before relying on it.
