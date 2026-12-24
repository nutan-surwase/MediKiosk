import { useMemo, useState, useRef, useEffect } from "react";

// Shared patient search box used by both HospitalDashboard (Admin) and
// DoctorPortal (Doctor). It performs a pure client-side filter over
// whatever `records` array the caller passes in — the caller decides the
// scope (hospital-wide for Admin, own-patients-only for Doctor), so this
// component never reaches into DemoContext itself and cannot leak data
// across hospitals or doctors.
//
// Matching is intentionally forgiving: case id, patient id, name
// (substring, case-insensitive), mobile, and abhaId. Errors in malformed
// records (missing fields, non-string values) are swallowed per-record so
// one bad record can never crash the whole search.
function normalize(value) {
  try {
    return String(value ?? "").trim().toLowerCase();
  } catch {
    return "";
  }
}

function matchesQuery(record, query) {
  try {
    if (!record) return false;
    const q = normalize(query);
    if (!q) return false;
    const fields = [record.id, record.patientId, record.name, record.mobile, record.abhaId];
    return fields.some((f) => normalize(f).includes(q));
  } catch {
    return false;
  }
}


export default function PatientSearch({ records = [], onSelect, placeholder = "Search patient by name, ID, mobile or ABHA ID…" }) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const boxRef = useRef(null);

  // Close the results dropdown on outside click, without interfering with
  // any other modal/drawer already open elsewhere on the page.
  useEffect(() => {
    function handleClick(e) {
      if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const results = useMemo(() => {
    const q = normalize(query);
    if (!q) return [];
    try {
      return (Array.isArray(records) ? records : [])
        .filter((r) => matchesQuery(r, q))
        .slice(0, 25); // cap results so a huge dataset can't freeze the UI
    } catch {
      return [];
    }
  }, [records, query]);

  const handleSelect = (record) => {
    try {
      setOpen(false);
      setQuery("");
      if (typeof onSelect === "function") onSelect(record);
    } catch {
      // Selection failure should never crash the panel — the search box
      // simply resets.
    }
  };

  return (
    <div className="patient-search" ref={boxRef}>
      <div className="patient-search-input-wrap">
        <span className="patient-search-icon" aria-hidden="true">🔍</span>
        <input
          type="text"
          className="patient-search-input"
          value={query}
          placeholder={placeholder}
          onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
          onFocus={() => { if (query) setOpen(true); }}
          aria-label="Search patient"
        />
        {query && (
          <button type="button" className="patient-search-clear" aria-label="Clear search" onClick={() => { setQuery(""); setOpen(false); }}>×</button>
        )}
      </div>
      
      {open && query && (
        <div className="patient-search-results" role="listbox">
          {results.length === 0 ? (
            <div className="patient-search-empty">No matching patients found.</div>
          ) : (
            results.map((r) => (
              <button
                type="button"
                key={r.id || `${r.patientId}-${r.name}`}
                className="patient-search-result"
                role="option"
                onClick={() => handleSelect(r)}
              >
                <span className="patient-search-result-name">{r.name || "Unnamed patient"}</span>
                <span className="patient-search-result-meta">
                  {r.id ? `${r.id} · ` : ""}{r.age ? `${r.age}${(r.gender || "")[0] || ""} · ` : ""}{r.complaint || "No complaint on record"}
                </span>
                {(r.mobile || r.abhaId) && (
                  <span className="patient-search-result-sub">{r.mobile ? `📱 ${r.mobile}` : ""}{r.mobile && r.abhaId ? " · " : ""}{r.abhaId ? `ABHA ${r.abhaId}` : ""}</span>
                )}
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}