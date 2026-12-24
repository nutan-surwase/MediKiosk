import { useState } from "react";
import { useDemo } from "../../context/DemoContext.jsx";

// Shared Admin / Doctor login + register screens. Hospital is an
// organization (hospitalId) that both roles belong to — there is no
// separate "Hospital" role or button anywhere in the app.
export default function StaffAuth({ role, mode, onBack, onSuccess }) {
  const { registerAdmin, registerDoctor, loginStaff, findHospital } = useDemo();
  const isDoctor = role === "DOCTOR";
  const roleLabel = isDoctor ? "Doctor" : "Admin";

  const [form, setForm] = useState({ name: "", contact: "", password: "", hospitalId: "", hospitalName: "", specialization: "" });
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [offerCreateHospital, setOfferCreateHospital] = useState(false);

  const isLogin = mode === "login";

  const doLogin = () => {
    setError("");
    const result = loginStaff(form.contact, form.password, role);
    if (result.error) { setError(result.error); return; }
    onSuccess(result.session);
  };

  const doRegister = (createNewHospital = false) => {
    setError(""); setOfferCreateHospital(false);
    if (!form.name || !form.contact || !form.hospitalId) { setError("Please fill in all required fields."); return; }
    if (isDoctor) {
      const result = registerDoctor({ name: form.name, contact: form.contact, password: form.password, specialization: form.specialization, hospitalId: form.hospitalId });
      if (result.error) { setError(result.error); return; }
      setNotice(`Registration submitted. Your account is PENDING_APPROVAL until ${result.hospital.hospitalName} approves it. You can log in once approved.`);
      return;
    }
    const result = registerAdmin({ name: form.name, contact: form.contact, password: form.password, hospitalId: form.hospitalId, hospitalName: form.hospitalName, createNewHospital });
    if (result.error) {
      if (!findHospital(form.hospitalId.trim())) setOfferCreateHospital(true);
      setError(result.error);
      return;
    }
    setNotice(`Admin account created for ${result.hospital.hospitalName} (${result.hospital.hospitalId}). You can log in now.`);
  };

  if (notice) {
    return (
      <section className="terminal">
        <header className="terminal-header"><div><strong>MEDIKIOSK</strong><span>— {roleLabel} Registration</span></div><button className="btn btn-outline btn-sm" onClick={onBack}>← Home</button></header>
        <div className="terminal-landing">
          <div className="transmitted">
            <span>✓</span>
            <h1>Registration Received</h1>
            <p>{notice}</p>
            <button className="btn btn-primary" onClick={onBack}>Back to Home</button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="terminal">
      <header className="terminal-header">
        <div><strong>MEDIKIOSK</strong><span>— {roleLabel} {isLogin ? "Login" : "Registration"}</span></div>
        <button className="btn btn-outline btn-sm" onClick={onBack}>← Home</button>
      </header>
      <div className="terminal-landing">
        <div className="entry-form" style={{ maxWidth: 560, margin: "0 auto" }}>
          <h2>{isLogin ? `${roleLabel} login` : `${roleLabel} registration`}</h2>

          {isLogin ? (
            <>
              <div className="entry-fields">
                <Input label="Email / Mobile" value={form.contact} onChange={(v) => set("contact", v)} />
                <Input label="Password" value={form.password} onChange={(v) => set("password", v)} type="password" />
              </div>
              <div className="demo-login-picks" style={{ display: "grid", gap: 8, marginTop: 10 }}>
                <p className="form-hint" style={{ margin: 0 }}><b>Demo {roleLabel} accounts</b> — all use password <b>demo1234</b>.</p>
                {role === "ADMIN" && [
                  ["admin@demo.medikiosk", "ADM-001 · Demo Admin"],
                  ["admin2@demo.medikiosk", "ADM-002 · Admin Two"],
                  ["admin3@demo.medikiosk", "ADM-003 · Admin Three"],
                  ["admin4@demo.medikiosk", "ADM-004 · Admin Four"],
                  ["admin5@demo.medikiosk", "ADM-005 · Admin Five"],
                ].map(([email, label]) => (
                  <button key={email} type="button" className="quick-login" onClick={() => { set("contact", email); set("password", "demo1234"); }}>
                    👤 {label}
                  </button>
                ))}
                {role === "DOCTOR" && [
                  ["doctor@demo.medikiosk", "Dr. Anjali Sharma · Cardiology"],
                  ["priya@demo.medikiosk", "Dr. Priya Shah · General Medicine"],
                  ["neha@demo.medikiosk", "Dr. Neha Rao · Neurology"],
                  ["arjun@demo.medikiosk", "Dr. Arjun Joshi · Dermatology"],
                  ["kulkarni@demo.medikiosk", "Vd. S. Kulkarni · Ayurveda / Kayachikitsa"],
                ].map(([email, label]) => (
                  <button key={email} type="button" className="quick-login" onClick={() => { set("contact", email); set("password", "demo1234"); }}>
                    👨‍⚕️ {label}
                  </button>
                ))}
              </div>
              {error && <p className="form-error">{error}</p>}
              <button className="btn btn-primary" disabled={!form.contact || !form.password} onClick={doLogin}>Login →</button>
            </>
          ) : (
            <>
              <div className="entry-fields">
                <Input label="Full Name" value={form.name} onChange={(v) => set("name", v)} />
                <Input label="Email / Mobile" value={form.contact} onChange={(v) => set("contact", v)} />
              </div>
              <div className="entry-fields">
                <Input label="Password" value={form.password} onChange={(v) => set("password", v)} type="password" />
                <Input label="Hospital ID" value={form.hospitalId} onChange={(v) => set("hospitalId", v)} placeholder="e.g. H001" />
              </div>
              {isDoctor && (
                <div className="entry-fields">
                  <Input label="Specialization" value={form.specialization} onChange={(v) => set("specialization", v)} />
                </div>
              )}
              {!isDoctor && (
                <p className="form-hint">Demo hospital available: <b>H001 — MediKiosk Demo Hospital</b>. Enter a new Hospital ID to register a new organization.</p>
              )}
              {isDoctor && (
                <p className="form-hint">Ask your hospital admin for the correct Hospital ID. New doctor accounts start as <b>PENDING_APPROVAL</b> until the admin approves.</p>
              )}
              {error && <p className="form-error">{error}</p>}
              {offerCreateHospital && !isDoctor && (
                <div className="row">
                  <button className="btn btn-outline btn-sm" onClick={() => doRegister(true)}>+ Create Hospital "{form.hospitalId}"</button>
                </div>
              )}
              <button className="btn btn-primary" disabled={!form.name || !form.contact || !form.hospitalId} onClick={() => doRegister(false)}>Register →</button>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

function Input({ label, value, onChange, type = "text", placeholder }) {
  return (
    <label className="large-field">
      <span>{label}</span>
      <input type={type} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}
