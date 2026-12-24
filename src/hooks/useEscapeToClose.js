import { useEffect } from "react";

// Step 16.5 — keyboard accessibility. Calls `onClose` when the user presses
// Escape while `active` is true. No new dependency, no focus-trap library —
// just closes the currently open dialog, matching the existing WarRoom
// Escape behavior already used elsewhere in the app.
export function useEscapeToClose(active, onClose) {
  useEffect(() => {
    if (!active) return;
    const onKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [active, onClose]);
}
