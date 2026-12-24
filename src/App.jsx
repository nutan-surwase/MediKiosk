import { useEffect, useRef, useState } from "react";
import { DemoProvider, useDemo } from "./context/DemoContext.jsx";
import Header from "./components/Sections/Header.jsx";
import RoleSelector from "./components/Landing/RoleSelector.jsx";
import HomePage from "./components/Landing/HomePage.jsx";
import PatientGate from "./components/Landing/PatientGate.jsx";
import StaffAuth from "./components/Landing/StaffAuth.jsx";
import KioskTerminal from "./components/Kiosk/KioskTerminal.jsx";
import AyushIntake from "./components/Kiosk/AyushIntake.jsx";
import MobilePortal from "./components/Mobile/MobilePortal.jsx";
import DoTestsPortal from "./components/Portals/DoTestsPortal.jsx";
import DoctorPortal from "./components/Portals/DoctorPortal.jsx";
import HospitalDashboard from "./components/Portals/HospitalDashboard.jsx";
import WarRoomOverlay from "./components/WarRoom/WarRoomOverlay.jsx";
import AccessibilityTools from "./components/Shared/AccessibilityTools.jsx";
import LanguageReadTools from "./components/Shared/LanguageReadTools.jsx";
import LanguageWelcome from "./components/Landing/LanguageWelcome.jsx";
// LEGACY — kept for a future step, not part of the primary patient/kiosk
// flow. KioskTerminal.jsx (imported above) is the single active kiosk
// journey; the two imports below are pre-existing alternate flows that no
// live button in the app currently routes to.
import KioskFlow from "./components/Kiosk/KioskFlow.jsx";
import KioskSymptomStep from "./components/Kiosk/KioskSymptomStep.jsx";

function AppInner() {
  const { activePortal, setActivePortal } = useDemo();
  const [warRoomOpen, setWarRoomOpen] = useState(false);
  // Step 1 — homepage/auth screen state. Lives outside activePortal so the
  // existing kiosk/mobile/triage/doctor routing (driven by activePortal)
  // stays completely untouched once a user is through the gate.
  const [homeScreen, setHomeScreenState] = useState(() => {
    try { return sessionStorage.getItem("medikiosk-language-welcome-complete") === "yes" ? (sessionStorage.getItem("medikiosk-home-screen") || "home") : "language"; } catch { return "language"; }
  });
  const setHomeScreen = (next) => {
    if (next === "patient") {
      try { Object.keys(sessionStorage).filter((key) => key.startsWith("medikiosk-patient-read:")).forEach((key) => sessionStorage.removeItem(key)); } catch {}
    }
    setHomeScreenState(next);
    try { sessionStorage.setItem("medikiosk-home-screen", next); } catch {}
  };

  useEffect(() => {
    const timer = window.setTimeout(() => {
      window.dispatchEvent(new Event("medikiosk-route-changed"));
    }, 100);
    return () => window.clearTimeout(timer);
  }, [activePortal, homeScreen]);

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.shiftKey && event.altKey && (event.key === "W" || event.key === "w")) {
        event.preventDefault();
        setWarRoomOpen((open) => !open);
      }
      if (event.key === "Escape") setWarRoomOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // When any portal returns to activePortal === null (e.g. "Return to Main
  // Portal" / "Log Out" buttons), land back on the 3-role homepage rather
  // than re-showing whichever auth screen was open before.
  const previousPortal = useRef(activePortal);
  useEffect(() => {
    if (previousPortal.current !== null && activePortal === null) {
      try { Object.keys(sessionStorage).filter((key) => key.startsWith("medikiosk-patient-read:")).forEach((key) => sessionStorage.removeItem(key)); } catch {}
      setHomeScreen("home");
    }
    previousPortal.current = activePortal;
  }, [activePortal]);

  // PRIMARY PATIENT FLOW: "kiosk" → KioskTerminal only. KioskTerminal owns
  // its own internal phase state (landing → registration/login → clinical
  // intake → submit) and is the single source of truth for the patient
  // journey — see Step 1 routing cleanup.
  let screen;
  if (activePortal === "kiosk") screen = <KioskTerminal />;
  else if (activePortal === "ayush") screen = <AyushIntake />;
  else if (activePortal === "mobile") screen = <MobilePortal />;
  else if (activePortal === "tests") screen = <DoTestsPortal />;
  else if (activePortal === "triage") screen = <HospitalDashboard />;
  else if (activePortal === "doctor") screen = <><Header /><DoctorPortal /></>;
  // LEGACY ROUTES — unreachable from any live button in the app today.
  // Preserved (not deleted) for a possible future step; do not wire new
  // buttons to "records" or "intake" without an explicit decision to do so.
  else if (activePortal === "records") screen = <><Header /><KioskFlow /></>;
  else if (activePortal === "intake") screen = <KioskSymptomStep />;
  else if (homeScreen === "language") screen = <LanguageWelcome onContinue={() => setHomeScreen("home")} />;
  else if (homeScreen === "patient") screen = <PatientGate onBack={() => setHomeScreen("home")} />;
  else if (homeScreen === "admin-login") screen = <StaffAuth role="ADMIN" mode="login" onBack={() => setHomeScreen("home")} onSuccess={() => setActivePortal("triage")} />;
  else if (homeScreen === "admin-register") screen = <StaffAuth role="ADMIN" mode="register" onBack={() => setHomeScreen("home")} onSuccess={() => setActivePortal("triage")} />;
  else if (homeScreen === "doctor-login") screen = <StaffAuth role="DOCTOR" mode="login" onBack={() => setHomeScreen("home")} onSuccess={() => setActivePortal("doctor")} />;
  else if (homeScreen === "doctor-register") screen = <StaffAuth role="DOCTOR" mode="register" onBack={() => setHomeScreen("home")} onSuccess={() => setActivePortal("doctor")} />;
  else screen = <HomePage onTriggerWarRoom={() => setWarRoomOpen(true)} onSelect={setHomeScreen} />;

  return <>
    <div id="app-main" tabIndex={-1}>{screen}</div>
    <AccessibilityTools />
    <LanguageReadTools showControls={!(homeScreen === "language" || homeScreen === "patient" || ["kiosk", "mobile", "tests"].includes(activePortal))} />
    {warRoomOpen && <WarRoomOverlay close={() => setWarRoomOpen(false)} />}
  </>;
}

export default function App() {
  return (
    <DemoProvider>
      <AppInner />
    </DemoProvider>
  );
}
