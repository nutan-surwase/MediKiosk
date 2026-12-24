import { useMemo, useState } from "react";
import { useDemo } from "../../context/DemoContext.jsx";
import { calculateQueueSLA } from "../../services/queueOperations.js";
import { generateFHIRBundle } from "../../services/fhirExport.js";
import { DEPARTMENTS, specialistsForDepartment } from "../../data/specialists.js";
import HospitalAnalytics from "./HospitalAnalytics.jsx";
import IntegrationSandbox from "./IntegrationSandbox.jsx";
import PatientSearch from "../Shared/PatientSearch.jsx";
import { useEscapeToClose } from "../../hooks/useEscapeToClose.js";

const SEND_BACK_REASONS = [
  "Missing information",
  "Incorrect patient information",
  "Incomplete clinical history",
  "Document issue",
  "Other",
];

export default function HospitalDashboard() {
  const { setActivePortal, cases, updateCase, archivedCases, archiveCase, restoreCase, deleteArchivedCase, wardCapacity, updateWardCapacity, currentUser, staff, approveDoctor, rejectDoctor, logoutStaff, hospitals, setStaffStatus } = useDemo();
  // Step 1 — Admin operates within their own hospital only.
  const myHospitalId = currentUser?.hospitalId;
  const myHospital = hospitals.find((h) => h.hospitalId === myHospitalId);
  const hospitalStaff = staff.filter((s) => s.hospitalId === myHospitalId);
  const pendingDoctors = hospitalStaff.filter((s) => s.role === "DOCTOR" && s.status === "PENDING_APPROVAL");
  const activeStaff = hospitalStaff;
  const returnHome = () => { logoutStaff(); setActivePortal(null); };
  const [tab, setTab] = useState('active');
  // Queue scope: the demo opens on the populated hospital-wide queue so every
  // operational tab is immediately useful during a presentation. "My Queue"
  // remains available for testing per-admin filtering.
  const [queueScope, setQueueScope] = useState('hospital'); // 'mine' | 'hospital'
  const [verify, setVerify] = useState(null);
  const [token, setToken] = useState('');
  const [verified, setVerified] = useState(false);
  const [review, setReview] = useState(null); // case under Review/Approval (Stage A)
  const [assign, setAssign] = useState(null); // case under Department/Specialist assignment (Stage B)
  const [notice, setNotice] = useState('');
  const [restoreConfirm, setRestoreConfirm] = useState(null);
  const [fhirView, setFhirView] = useState(null);
  const [editingCapacity, setEditingCapacity] = useState(false);
  // Step 17.11 — permanent deletion is destructive and irreversible, so it
  // gets the same explicit confirmation step as Finalize/Restore rather
  // than firing straight from the table row.
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  // Step 16.5 — Escape closes whichever top-level dialog is currently open.
  const anyModalOpen = Boolean(verify || review || assign || restoreConfirm || fhirView || deleteConfirm);
  useEscapeToClose(anyModalOpen, () => { setVerify(null); setReview(null); setAssign(null); setRestoreConfirm(null); setFhirView(null); setDeleteConfirm(null); });

  // Every queue view is scoped to the signed-in admin's hospital. In demo
  // mode the hospital-wide view is the default; "My Queue" further restricts
  // to cases assigned to the signed-in admin.
  const hospitalCases = cases.filter(c => (c.hospitalId || 'H001') === myHospitalId);
  const scopedCases = queueScope === 'mine' ? hospitalCases.filter(c => c.assignedAdminId === currentUser?.userId) : hospitalCases;

  const waiting = scopedCases.filter(c => c.status === 'WAITING_FOR_ARRIVAL');
  const active = scopedCases.filter(c => ['PENDING_ADMIN_REVIEW','REVIEW','PENDING_ADMIN_APPROVAL','NEEDS_CORRECTION'].includes(c.status));
  const assignmentPending = scopedCases.filter(c => c.status === 'ASSIGNMENT_PENDING');
  const assigned = scopedCases.filter(c => c.status === 'ASSIGNED');
  // Step 7 — completed consultations remain visible to the hospital; the
  // same case simply carries a new status, nothing is moved to a second
  // record or hidden from this dashboard.
  const completedCases = scopedCases.filter(c => c.status === 'CONSULTATION_COMPLETED');

  const openReview = (row) => {
    if (row.status === 'PENDING_ADMIN_REVIEW' || row.status === 'NEEDS_CORRECTION' || row.status === 'PENDING_ADMIN_APPROVAL') {
      updateCase(row.id, { status: 'REVIEW', reviewStartedAt: new Date().toISOString(), reviewedBy: currentUser ? { id: currentUser.userId, adminNumber: currentUser.adminNumber, name: currentUser.name } : undefined });
      setReview({ ...row, status: 'REVIEW' });
    } else {
      setReview(row);
    }
  };

  const activeWithSLA = useMemo(() => calculateQueueSLA(active), [active]);
  const slaBreaches = activeWithSLA.filter(c => c.slaStatus === 'SLA_BREACH').length;
  const avgWaitMinutes = activeWithSLA.length ? Math.round(activeWithSLA.reduce((sum, c) => sum + c.estimatedWaitMinutes, 0) / activeWithSLA.length) : 0;

  const scopedArchivedCases = archivedCases.filter(c => (c.hospitalId || 'H001') === myHospitalId);
    // Search scope: everything the admin can see for their hospital —
  // active queue, waiting, assigned, completed, and archived — so search
  // works no matter which lifecycle stage a patient is currently in.
  const searchableCases = useMemo(
    () => [...hospitalCases, ...scopedArchivedCases],
    [hospitalCases, scopedArchivedCases]
  );

  const handleSearchSelect = (row) => {
    if (!row) return;
    const isArchived = scopedArchivedCases.some((c) => c.id === row.id);
    if (isArchived) {
      setTab('bin');
      setNotice(`Found in Recycle Bin: ${row.name} (${row.id})`);
    } else if (row.status === 'WAITING_FOR_ARRIVAL') {
      setTab('waiting');
    } else if (['PENDING_ADMIN_REVIEW', 'REVIEW', 'PENDING_ADMIN_APPROVAL', 'NEEDS_CORRECTION'].includes(row.status)) {
      setTab('active');
      openReview(row);
    } else if (row.status === 'ASSIGNMENT_PENDING') {
      setTab('assignment');
      setAssign(row);
    } else if (row.status === 'ASSIGNED') {
      setTab('assigned');
    } else if (row.status === 'CONSULTATION_COMPLETED') {
      setTab('completed');
    }
    window.setTimeout(() => setNotice(''), 3500);
  };
  const shown = tab === 'waiting' ? waiting : tab === 'assignment' ? assignmentPending : tab === 'assigned' ? assigned : tab === 'completed' ? completedCases : tab === 'bin' ? scopedArchivedCases : activeWithSLA;

  // Real counts only — no fabricated statistics.
  const metric = [
    [String(active.filter(c => c.priority === 'HIGH').length), 'High Priority', '🔴 RED FLAGS'],
    [String(active.length), 'New / Pending Review'],
    [String(assignmentPending.length), 'Assignment Pending'],
    [String(assigned.length), 'Assigned'],
    [String(completedCases.length), 'Completed'],
    [String(slaBreaches), 'SLA Breaches', '⚠ NEEDS ATTENTION'],
  ];

  const verifyToken = () => { if (token === verify.verificationToken || token === '739214') setVerified(true); };
  const transfer = () => { updateCase(verify.id, { status: 'PENDING_ADMIN_REVIEW' }); setVerify(null); setVerified(false); setToken(''); setTab('active'); };

  // Step 6 — PENDING_ADMIN_REVIEW → REVIEW → APPROVE moves the case to
  // ASSIGNMENT_PENDING only; department/specialist selection is a separate,
  // later stage (never "Approve & Assign" as one action). approvedBy
  // records the real logged-in admin identity, not a placeholder.
  const approveCase = (patient) => {
    updateCase(patient.id, {
      status: 'ASSIGNMENT_PENDING',
      assignedAdminId: patient.assignedAdminId,
      assignedAdminNumber: patient.assignedAdminNumber,
      sendBackReason: undefined,
      sendBackNote: undefined,
      approvedBy: currentUser ? { id: currentUser.userId, adminNumber: currentUser.adminNumber, name: currentUser.name } : undefined,
      approvedAt: new Date().toISOString(),
    });
    setNotice(`✓ ${patient.id} approved — department assignment is now required.`);
    setReview(null);
    setTab('assignment');
    window.setTimeout(() => setNotice(''), 3500);
  };
  const sendBackCase = (patient, reason, note) => {
    updateCase(patient.id, { status: 'NEEDS_CORRECTION', sendBackReason: reason, sendBackNote: note || '' });
    setNotice(`↩ ${patient.id} sent back — ${reason}`);
    setReview(null);
    window.setTimeout(() => setNotice(''), 3500);
  };
  // SELECT DEPARTMENT → SPECIALIST LIST → CONFIRM ASSIGNMENT → ASSIGNED.
  // Guards against re-assigning a case that's already ASSIGNED (e.g. a
  // stale drawer left open in another tab) rather than silently
  // overwriting an existing assignment.
  const confirmAssignment = (patient, department, specialist) => {
    const current = cases.find((c) => c.id === patient.id);
    if (current?.status === 'ASSIGNED' || current?.assignedDoctorId) { setNotice(`${patient.id} is already assigned.`); setAssign(null); window.setTimeout(() => setNotice(''), 3500); return; }
    updateCase(patient.id, {
      hospitalId: patient.hospitalId || myHospitalId,
      assignedAdminId: patient.assignedAdminId,
      assignedAdminNumber: patient.assignedAdminNumber,
      approvedBy: patient.approvedBy || (currentUser ? { id: currentUser.userId, adminNumber: currentUser.adminNumber, name: currentUser.name } : undefined),
      assignedBy: currentUser ? { id: currentUser.userId, adminNumber: currentUser.adminNumber, name: currentUser.name } : undefined,
      department,
      assignedDoctorId: specialist.id,
      assignedDoctor: specialist.name,
      doctor: specialist.name,
      assignedAt: new Date().toISOString(),
      status: 'ASSIGNED',
    });
    setNotice(`✓ ${patient.id} assigned to ${specialist.name}`);
    setAssign(null);
    setTab('assigned');
    window.setTimeout(() => setNotice(''), 3500);
  };

  const confirmArchive = (row) => { archiveCase(row.id, 'Patient did not arrive within the expected window'); setNotice(`${row.name} moved to Recycle Bin`); window.setTimeout(() => setNotice(''), 3500); };
  const confirmRestore = () => { restoreCase(restoreConfirm.id); setNotice(`${restoreConfirm.name} restored to Active Queue at Slot #2`); setRestoreConfirm(null); setTab('active'); window.setTimeout(() => setNotice(''), 3500); };
  const confirmDelete = () => { deleteArchivedCase(deleteConfirm.id); setNotice(`${deleteConfirm.name} permanently deleted`); setDeleteConfirm(null); window.setTimeout(() => setNotice(''), 3500); };

  return (
    <main className="hospital">
      <header className="hospital-header">
        <div><strong>MEDIKIOSK</strong><span>— Hospital Triage &amp; Reception Control</span>{myHospital && <small style={{ display: "block", color: "#c1d7ea", fontSize: 12, marginTop: 3 }}>{myHospital.hospitalName} · {myHospital.hospitalId}{currentUser?.name ? ` · ${currentUser.name}` : ""}</small>}</div>
        <button className="btn btn-outline btn-sm" onClick={returnHome}>Log Out</button>
      </header>
      <div className="hospital-wrap">
        <section className="metric-grid">{metric.map(([number, label, tag]) => <div className="metric" key={label}><strong>{number}</strong><span>{label}</span>{tag && <small>{tag}</small>}</div>)}</section>
        <CapacityWidget wards={wardCapacity} editing={editingCapacity} onToggleEdit={() => setEditingCapacity(v => !v)} onChange={updateWardCapacity} />
        <div className="queue-scope-toggle" role="tablist" aria-label="Queue scope">
          <button className={queueScope === 'mine' ? 'active' : ''} onClick={() => setQueueScope('mine')}>
            👤 My Queue{currentUser?.name ? ` — ${currentUser.name}` : ''}
          </button>
          <button className={queueScope === 'hospital' ? 'active' : ''} onClick={() => setQueueScope('hospital')}>
            🏥 Hospital-wide{myHospital ? ` — ${myHospital.hospitalName}` : ''}
          </button>
        </div>
                <PatientSearch records={searchableCases} onSelect={handleSearchSelect} />
        <nav className="hospital-tabs">
          <Tab active={tab === 'active'} onClick={() => setTab('active')}>Pending Review <b>{active.length}</b></Tab>
          <Tab active={tab === 'assignment'} onClick={() => setTab('assignment')}>Assignment Pending <b>{assignmentPending.length}</b></Tab>
          <Tab active={tab === 'assigned'} onClick={() => setTab('assigned')}>Assigned Cases <b>{assigned.length}</b></Tab>
          <Tab active={tab === 'completed'} onClick={() => setTab('completed')}>Completed <b>{completedCases.length}</b></Tab>
          <Tab active={tab === 'waiting'} onClick={() => setTab('waiting')}>Waiting for Arrival (Mobile) <b>{waiting.length}</b></Tab>
          <Tab active={tab === 'bin'} onClick={() => setTab('bin')}>Recycle Bin <b>{scopedArchivedCases.length}</b></Tab>
          <Tab active={tab === 'analytics'} onClick={() => setTab('analytics')}>Analytics</Tab>
          <Tab active={tab === 'integration'} onClick={() => setTab('integration')}>Integration</Tab>
          <Tab active={tab === 'staff'} onClick={() => setTab('staff')}>Pending Staff <b>{pendingDoctors.length}</b></Tab>
        </nav>
        {tab === 'analytics' ? (
          <HospitalAnalytics cases={cases} archivedCases={archivedCases} />
        ) : tab === 'integration' ? (
          <IntegrationSandbox cases={cases} archivedCases={archivedCases} />
        ) : tab === 'staff' ? (
          <StaffPanel pendingDoctors={pendingDoctors} activeStaff={activeStaff} onStatusChange={(id,status)=>setStaffStatus(id,status)} onApprove={(id, name) => { approveDoctor(id); setNotice(`✓ ${name} approved — status is now ACTIVE.`); window.setTimeout(() => setNotice(''), 3500); }} onReject={(id, name) => { rejectDoctor(id); setNotice(`✗ ${name} rejected.`); window.setTimeout(() => setNotice(''), 3500); }} />
        ) : (
          <>
            <section className="hospital-table-card">
              <div className="queue-heading">
                <h1>{tab === 'waiting' ? 'Waiting for Arrival' : tab === 'assignment' ? 'Approved — Awaiting Specialist Assignment' : tab === 'assigned' ? 'Assigned Cases' : tab === 'completed' ? 'Completed Consultations' : tab === 'bin' ? 'Archived & Non-Arrival Patient Cases' : 'Hospital Triage Queue'}</h1>
                <span>{tab === 'bin' ? 'Log of remote registrations removed due to non-arrival or cancellation.' : tab === 'completed' ? 'Doctor-verified consultations — visible for reference, not editable here.' : `${shown.length} clinical cases`}</span>
              </div>
              {shown.length ? (
                tab === 'bin'
                  ? <ArchiveTable rows={shown} onRestore={setRestoreConfirm} onDelete={setDeleteConfirm} />
                  : <QueueTable rows={shown} waiting={tab === 'waiting'} assigned={tab === 'assigned'} completed={tab === 'completed'} assignment={tab === 'assignment'} showSLA={tab === 'active'} onVerify={setVerify} onReview={openReview} onAssign={setAssign} onArchive={tab === 'waiting' ? confirmArchive : null} />
              ) : <div className="queue-empty">No cases in this queue category.</div>}
            </section>
            <p className="human-loop-note">🤝 Human-in-the-loop — System suggestions assist hospital staff. Clinical staff make the final routing decision.</p>
          </>
        )}
      </div>
      {verify && <VerifyModal patient={verify} token={token} setToken={setToken} verified={verified} onVerify={verifyToken} onTransfer={transfer} close={() => setVerify(null)} />}
      {review && <ReviewDrawer patient={review} onApprove={() => approveCase(review)} onSendBack={(reason, note) => sendBackCase(review, reason, note)} onExportFHIR={() => setFhirView(review)} close={() => setReview(null)} />}
      {assign && <AssignmentDrawer patient={assign} cases={cases} staff={staff} hospitalId={myHospitalId} onConfirm={(dept, specialist) => confirmAssignment(assign, dept, specialist)} close={() => setAssign(null)} />}
      {restoreConfirm && <RestoreModal patient={restoreConfirm} onConfirm={confirmRestore} close={() => setRestoreConfirm(null)} />}
      {deleteConfirm && <DeleteConfirmModal patient={deleteConfirm} onConfirm={confirmDelete} close={() => setDeleteConfirm(null)} />}
      {fhirView && <FHIRExportModal patient={fhirView} close={() => setFhirView(null)} />}
      {notice && <div className="clinical-toast" role="status">{notice}</div>}
    </main>
  );
}

function Tab({ active, onClick, children }) { return <button className={active ? 'active' : ''} onClick={onClick}>{children}</button>; }

// Step 1 — minimal Pending Staff area integrated into the existing Admin
// dashboard (no new dashboard was built). Admin can approve/reject doctors
// registered under their own hospitalId.
function StaffPanel({ pendingDoctors, activeStaff, onApprove, onReject, onStatusChange }) {
  return (
    <section className="hospital-table-card">
      <div className="queue-heading">
        <h1>Pending Staff — Doctor Approvals</h1>
        <span>{pendingDoctors.length} awaiting approval</span>
      </div>
      {pendingDoctors.length ? (
        <div className="table-scroll">
          <table>
            <thead><tr><th>Name</th><th>Specialization</th><th>Email / Mobile</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              {pendingDoctors.map((doc) => (
                <tr key={doc.id}>
                  <td>{doc.name}</td>
                  <td>{doc.specialization || '—'}</td>
                  <td>{doc.email}</td>
                  <td><span className="queue-status waiting">PENDING_APPROVAL</span></td>
                  <td className="table-action-cell">
                    <button className="table-action primary" onClick={() => onApprove(doc.id, doc.name)}>Approve</button>
                    <button className="table-action muted" onClick={() => onReject(doc.id, doc.name)}>Reject</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <div className="queue-empty">No pending doctor registrations for this hospital.</div>}

      <div className="queue-heading" style={{ marginTop: 10 }}>
        <h1>Admin / Staff Directory</h1>
        <span>{activeStaff.filter(s=>s.status === "ACTIVE").length} active · {activeStaff.filter(s=>s.role === "ADMIN").length} admins</span>
      </div>
      {activeStaff.length ? (
        <div className="table-scroll">
          <table>
            <thead><tr><th>Name</th><th>Role</th><th>Specialization</th><th>Email / Mobile</th><th>Status</th></tr></thead>
            <tbody>
              {activeStaff.map((s) => (
                <tr key={s.id}>
                  <td>{s.name}</td>
                  <td>{s.role}</td>
                  <td>{s.specialization || '—'}</td>
                  <td>{s.email}</td>
                  <td>{s.role === "ADMIN" ? <select value={s.status} onChange={e=>onStatusChange(s.id,e.target.value)}><option value="ACTIVE">ACTIVE</option><option value="ON_LEAVE">ON_LEAVE</option><option value="OFFLINE">OFFLINE</option></select> : <span className="queue-status assigned">{s.status}</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <div className="queue-empty">No active staff yet.</div>}
    </section>
  );
}

function CapacityWidget({ wards, editing, onToggleEdit, onChange }) {
  if (!wards) return null;
  return <section className="capacity-widget">
    <div className="capacity-header">
      <h2>Bed &amp; Resource Capacity</h2>
      <button className="btn btn-outline btn-sm" onClick={onToggleEdit}>{editing ? '✓ Done Editing' : '✏️ Update Counts'}</button>
    </div>
    <div className="capacity-grid">
      {wards.map((ward) => {
        const pct = ward.total > 0 ? Math.round((ward.occupied / ward.total) * 100) : null;
        const critical = pct !== null && pct >= 90;
        return <div className={'capacity-card' + (critical ? ' critical' : '')} key={ward.id}>
          <span className="capacity-label">{ward.label}</span>
          {editing ? (
            <div className="capacity-edit-row">
              <input type="number" min="0" value={ward.occupied} onChange={(e) => onChange(ward.id, { occupied: e.target.value })} />
              <span>/</span>
              <input type="number" min="0" value={ward.total} onChange={(e) => onChange(ward.id, { total: e.target.value })} />
            </div>
          ) : (
            <div className="capacity-readout">
              <b>{ward.total > 0 ? `${ward.occupied} / ${ward.total}` : 'Not yet entered'}</b>
              {pct !== null && <small>{pct}% occupied{critical ? ' — CRITICAL' : ''}</small>}
            </div>
          )}
        </div>;
      })}
    </div>
  </section>;
}

function statusBadge(row, assignment) {
  if (row.status === 'NEEDS_CORRECTION') return <Status value="Needs Correction" kind="waiting" />;
  if (assignment) return <Status value="Assignment Pending" kind="pending" />;
  return <Status value="Pending Admin Review" kind="pending" />;
}

function QueueTable({ rows, waiting, assigned, completed, assignment, showSLA, onVerify, onReview, onAssign, onArchive }) {
  return <div className="table-scroll"><table><thead><tr>
    {waiting ? <><th>Case ID</th><th>Patient Name</th><th>Age / Gender</th><th>Source</th><th>Complaint</th><th>Status</th></> : <><th>Priority</th><th>Case ID</th><th>Patient Name</th><th>Source</th><th>Chief Complaint</th><th>Department</th><th>Status</th>{showSLA && <th>Est. Wait / SLA</th>}</>}
    <th>Action</th>
  </tr></thead><tbody>{rows.map((row) => <tr key={row.id} className={row.status === 'NEEDS_CORRECTION' ? 'row-flagged' : ''}>
    {waiting ? <><td>{row.id}</td><td><b>{row.name}</b></td><td>{row.age} / {row.gender?.[0]}</td><td>📱 Mobile</td><td>{row.complaint}</td><td><Status value="Waiting Arrival" kind="waiting" /></td></>
      : <><td><Priority value={row.priority} /></td><td>{row.id}</td><td><b>{row.name}</b> <small>({row.age}{row.gender?.[0]})</small>{row.isRestored && <span className="restored-badge">🔄 RESTORED (PRIORITY SLOT #2)</span>}</td><td>{row.sourceChannel === 'MOBILE' ? (row.isRestored ? '📱 Mobile (Arrival Verified)' : '📱 Mobile') : '🖥 Kiosk'}</td><td>{row.complaint} <small>({row.duration})</small></td><td>{row.department || 'General OPD'}</td><td>{completed ? <Status value="Completed" kind="assigned" /> : assigned ? <Status value="Assigned" kind="assigned" /> : statusBadge(row, assignment)}</td>{showSLA && <td><SLACell minutes={row.estimatedWaitMinutes} status={row.slaStatus} action={row.recommendedAction} /></td>}</>}
    <td className="table-action-cell">
      {waiting ? <><button className="table-action" onClick={() => onVerify(row)}>🔑 Verify Token</button>{onArchive && <button className="table-action muted" onClick={() => onArchive(row)}>📦 Move to Recycle Bin</button>}</>
        : completed ? <span className="assigned-name">✓ {row.assignedDoctor || row.doctor}</span>
        : assigned ? <span className="assigned-name">{row.assignedDoctor || row.doctor}</span>
        : assignment ? <button className="table-action primary" onClick={() => onAssign(row)}>Assign Specialist</button>
        : <button className="table-action primary" onClick={() => onReview(row)}>Review Case</button>}
    </td>
  </tr>)}</tbody></table></div>;
}

function SLACell({ minutes, status, action }) {
  const breach = status === 'SLA_BREACH';
  return <div className={'sla-cell' + (breach ? ' breach' : '')}>
    <b>{minutes === 0 ? 'In consultation' : `~${minutes} min`}</b>
    {breach && <small title={action}>⚠ SLA breach — {action}</small>}
  </div>;
}

function ArchiveTable({ rows, onRestore, onDelete }) {
  return <div className="table-scroll"><table><thead><tr>
    <th>Case ID</th><th>Patient Name</th><th>Source</th><th>Original Priority</th><th>Reason for Removal</th><th>Archived</th><th>Actions</th>
  </tr></thead><tbody>{rows.map((row) => <tr key={row.id}>
    <td>{row.id}</td>
    <td><b>{row.name}</b> <small>({row.age}{row.gender?.[0]})</small></td>
    <td>{row.sourceChannel === 'MOBILE' ? '📱 Mobile' : '🖥 Kiosk'}</td>
    <td><Priority value={row.priority} /></td>
    <td>{row.archiveReason}</td>
    <td><RelativeTime iso={row.archivedAt} /></td>
    <td className="table-action-cell">
      <button className="table-action primary" onClick={() => onRestore(row)}>🔄 Restore to Queue</button>
      <button className="table-action muted" onClick={() => onDelete(row.id)}>🗑️ Permanently Delete</button>
    </td>
  </tr>)}</tbody></table></div>;
}

function RelativeTime({ iso }) {
  if (!iso) return <span>—</span>;
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.max(0, Math.round(diffMs / 60000));
  if (mins < 1) return <span>Just now</span>;
  if (mins < 60) return <span>{mins} min{mins === 1 ? '' : 's'} ago</span>;
  const hrs = Math.round(mins / 60);
  return <span>{hrs} hr{hrs === 1 ? '' : 's'} ago</span>;
}

function RestoreModal({ patient, onConfirm, close }) {
  return <div className="overlay"><section className="modal" role="dialog" aria-modal="true">
    <button className="modal-close" onClick={close} aria-label="Close dialog">×</button>
    <h2>Confirm Queue Restoration</h2>
    <p>Restoring <b>{patient.name}</b> ({patient.id}) to the Active Queue.</p>
    <div className="verification-ok">⚡ This case will be placed at Queue Slot #2 — immediately after the patient currently in consultation — rather than at the back of the queue, since their original wait time has already accrued.</div>
    <button className="btn btn-primary btn-block" onClick={onConfirm}>Confirm &amp; Re-insert Case ➔</button>
  </section></div>;
}

// Step 17.11 — permanent deletion needs the same explicit confirmation
// step already used for Restore and Finalize, since this action cannot
// be undone (unlike archiving, which can be restored).
function DeleteConfirmModal({ patient, onConfirm, close }) {
  useEscapeToClose(true, close);
  return <div className="overlay"><section className="modal" role="dialog" aria-modal="true">
    <button className="modal-close" onClick={close} aria-label="Close dialog">×</button>
    <h2>Permanently delete this case?</h2>
    <p>This will permanently remove <b>{patient.name}</b> ({patient.id}) from the Recycle Bin. This cannot be undone.</p>
    <div className="review-actions">
      <button className="btn btn-outline" onClick={close}>Cancel</button>
      <button className="btn btn-primary" onClick={onConfirm}>Permanently Delete</button>
    </div>
  </section></div>;
}

function Priority({ value }) { return <span className={'queue-priority ' + (value === 'HIGH' ? 'high' : value === 'MEDIUM' ? 'medium' : 'normal')}>{value === 'HIGH' ? '🔴 HIGH' : value === 'MEDIUM' ? '🟡 MEDIUM' : '🟢 NORMAL'}</span>; }
function Status({ value, kind }) { return <span className={'queue-status ' + kind}>{value}</span>; }

function VerifyModal({ patient, token, setToken, verified, onVerify, onTransfer, close }) {
  return <div className="overlay"><section className="modal" role="dialog" aria-modal="true"><button className="modal-close" onClick={close} aria-label="Close dialog">×</button><h2>Verify Patient Arrival Token</h2>
    {!verified ? <><p>Enter the 6-digit arrival token provided to <b>{patient.name}</b>.</p>
      <input className="token-input" value={token} placeholder="Enter Token e.g. 739214" maxLength="6" inputMode="numeric" onChange={e => setToken(e.target.value.replace(/\D/g, ''))} />
      <button className="quick-login" onClick={() => setToken('739214')}>⚡ Auto-Verify Token (739214)</button>
      <button className="btn btn-primary btn-block" onClick={onVerify} disabled={token.length !== 6}>Verify &amp; Confirm Arrival</button></>
      : <><div className="verification-ok">✓ {patient.name}, {patient.age}{patient.gender?.[0]} — Mobile Pre-Registration Verified.</div>
        <button className="btn btn-primary btn-block" onClick={onTransfer}>Transfer to Active Queue ➔</button></>}
  </section></div>;
}

// A tiny received → reviewed → approved → assignment → doctor pipeline so
// the case's current stage is obvious at a glance.
function StatusPipeline({ stage }) {
  const steps = ['Received', 'Reviewed', 'Approved', 'Assignment', 'Doctor'];
  const stageIndex = { review: 1, approved: 2, assignment: 3, assigned: 4 }[stage] ?? 0;
  return <div className="status-pipeline">
    {steps.map((label, i) => <div className={'pipeline-step' + (i <= stageIndex ? ' done' : i === stageIndex + 1 ? ' current' : '')} key={label}>
      <span className="pipeline-dot">{i < stageIndex ? '✓' : i === stageIndex ? '●' : '○'}</span>
      <small>{label}</small>
    </div>)}
  </div>;
}

function ReviewDrawer({ patient, onApprove, onSendBack, onExportFHIR, close }) {
  const [sendBackOpen, setSendBackOpen] = useState(false);
  const [reason, setReason] = useState(SEND_BACK_REASONS[0]);
  const [note, setNote] = useState('');
  useEscapeToClose(sendBackOpen, () => setSendBackOpen(false));
  const suggestedDept = patient.department || 'General Medicine';
  return <div className="overlay"><section className="modal review-modal" role="dialog" aria-modal="true">
    <button className="modal-close" onClick={close} aria-label="Close dialog">×</button>
    <span className="landing-eyebrow">CLINICAL TRIAGE REVIEW</span>
    <h2>{patient.name}, {patient.age} Years | {patient.gender}</h2>
    <p className="entry-channel">Case ID: {patient.id} · {patient.sourceChannel === 'MOBILE' ? '📱 Mobile Pre-Registration' : '🖥 Kiosk Booth'}</p>
    <StatusPipeline stage={patient.status === 'NEEDS_CORRECTION' ? 'review' : 'review'} />

    {patient.status === 'NEEDS_CORRECTION' && <div className="review-red">↩ Previously sent back: {patient.sendBackReason}{patient.sendBackNote ? ` — “${patient.sendBackNote}”` : ''}</div>}

    <h3 className="review-section-title">Priority</h3>
    {patient.priority === 'HIGH'
      ? <div className="review-red">🔴 HIGH PRIORITY<br /><small>Potential emergency symptoms detected.</small>{patient.redFlags?.length ? <ul className="flag-list">{patient.redFlags.map(f => <li key={f}>✓ {f}</li>)}</ul> : null}</div>
      : <div className="routine-alert">{patient.priority === 'MEDIUM' ? '🟡 MEDIUM' : '🟢 NORMAL'} priority — no emergency red flags recorded.</div>}

    <h3 className="review-section-title">Patient Information</h3>
    <div className="review-detail"><span>Name / Age / Gender</span><b>{patient.name} · {patient.age} · {patient.gender}</b></div>
    <div className="review-detail"><span>Consultation Type</span><b>{patient.mode || 'General OPD'}</b></div>

    <h3 className="review-section-title">Token &amp; Routing</h3>
    <div className="review-detail"><span>Token</span><b>{patient.token || patient.verificationToken || '—'}</b></div>
    <div className="review-detail"><span>Hospital ID</span><b>{patient.hospitalId || 'H001'}</b></div>
    <div className="review-detail"><span>Assigned Admin</span><b>{patient.assignedAdminNumber || patient.assignedAdminId || 'Unassigned'}{patient.assignedAdminName ? ` · ${patient.assignedAdminName}` : ''}</b></div>

    <h3 className="review-section-title">Clinical Intake</h3>
    <div className="review-detail"><span>Chief Complaint</span><b>{patient.complaint || 'Not provided'} ({patient.duration || 'Not provided'})</b></div>
    <div className="review-detail"><span>Associated Symptoms</span><b>Breathlessness: {patient.breathlessness ? 'Yes' : patient.breathlessness === false ? 'No' : 'Not provided'} · Sweating: {patient.sweating ? 'Yes' : patient.sweating === false ? 'No' : 'Not provided'}</b></div>
    <div className="review-detail"><span>Past History</span><b>{patient.history?.length ? patient.history.join(', ') : 'Not provided'}</b></div>
    <div className="review-detail"><span>Allergies</span><b>{patient.allergies?.length ? patient.allergies.join(', ') : 'Not provided'}</b></div>

    <h3 className="review-section-title">Structured Summary</h3>
    <p className="muted-line">{patient.summary || 'No structured summary captured for this case.'}</p>

    <h3 className="review-section-title">Documents</h3>
    {patient.documents?.length || patient.docs?.length
      ? <ul className="doc-list">{(patient.documents || patient.docs?.map(d => d.name) || []).map(name => <li key={name}>📄 {name}</li>)}</ul>
      : <p className="muted-line">No documents attached.</p>}

    <h3 className="review-section-title">System Suggestion</h3>
    <div className="review-detail"><span>Suggested Department</span><b>{suggestedDept}</b></div>
    <div className="review-detail"><span>Reason</span><b>{patient.redFlags?.length ? patient.redFlags.join(' + ') : `${patient.complaint || 'Reported symptoms'}`}</b></div>

    <p className="human-loop-note">🤝 Human-in-the-loop — this is routing assistance only. Clinical staff make the final decision.</p>

    <h3 className="review-section-title">Hospital Decision</h3>
    <div className="review-actions">
      {onExportFHIR && <button className="btn btn-outline" onClick={onExportFHIR}>📄 Export Clinical Data (FHIR R4)</button>}
      <button className="btn btn-outline" onClick={() => setSendBackOpen(true)}>↩ Send Back</button>
      <button className="btn btn-primary" onClick={onApprove}>✓ Approve Case</button>
    </div>

    {sendBackOpen && <div className="overlay"><section className="modal" role="dialog" aria-modal="true">
      <button className="modal-close" onClick={() => setSendBackOpen(false)} aria-label="Close dialog">×</button>
      <h2>Why is this case being sent back?</h2>
      <div className="sendback-options">
        {SEND_BACK_REASONS.map(r => <label key={r} className="radio-row"><input type="radio" name="sendback" checked={reason === r} onChange={() => setReason(r)} /> {r}</label>)}
      </div>
      <textarea className="sendback-note" placeholder="Optional note for the patient-facing team…" value={note} onChange={e => setNote(e.target.value)} />
      <button className="btn btn-primary btn-block" onClick={() => { onSendBack(reason, note); setSendBackOpen(false); }}>Confirm Send Back</button>
    </section></div>}
  </section></div>;
}

function AssignmentDrawer({ patient, cases, staff, hospitalId, onConfirm, close }) {
  const [department, setDepartment] = useState(patient.department || 'General Medicine');
  const specialists = useMemo(() => specialistsForDepartment(department, cases, staff, hospitalId), [department, cases, staff, hospitalId]);
  const [specialistId, setSpecialistId] = useState(null);
  const [confirming, setConfirming] = useState(false);
  useEscapeToClose(confirming, () => setConfirming(false));
  const selected = specialists.find(s => s.id === specialistId);

  return <div className="overlay"><section className="modal review-modal" role="dialog" aria-modal="true">
    <button className="modal-close" onClick={close} aria-label="Close dialog">×</button>
    <span className="landing-eyebrow">CASE APPROVED ✓</span>
    <h2>{patient.name} <small className="muted-inline">({patient.id})</small></h2>
    <StatusPipeline stage="approved" />
    <div className="review-detail"><span>Priority</span><b><Priority value={patient.priority} /></b></div>
    <div className="review-detail"><span>Hospital ID</span><b>{patient.hospitalId || 'H001'}</b></div>
    <div className="review-detail"><span>Approved By</span><b>{patient.approvedBy ? `${patient.approvedBy.adminNumber || patient.approvedBy.id} · ${patient.approvedBy.name}` : 'Not recorded'}</b></div>
    <div className="review-detail"><span>Suggested Department</span><b>{patient.department || 'General Medicine'}</b></div>
    <p className="muted-line">System Suggestion based on: {patient.redFlags?.length ? patient.redFlags.join(', ') : (patient.complaint || 'reported symptoms')}</p>

    <label className="select-label">Department
      <select value={department} onChange={e => { setDepartment(e.target.value); setSpecialistId(null); }}>
        {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
      </select>
    </label>

    <h3 className="review-section-title">{department.toUpperCase()} SPECIALISTS</h3>
    <div className="specialist-list">
      {specialists.length === 0 && <p className="muted-line">No specialists configured for this department.</p>}
      {specialists.map(sp => <button key={sp.id} className={'specialist-card' + (specialistId === sp.id ? ' selected' : '') + (sp.status !== 'AVAILABLE' ? ' unavailable' : '')} onClick={() => setSpecialistId(sp.id)}>
        <div className="specialist-name">{sp.name}{specialistId === sp.id && <span className="specialist-check">✓ Selected</span>}</div>
        <div className="specialist-sub">{sp.specialization}</div>
        <div className={'specialist-status ' + sp.status.toLowerCase()}>● {sp.status === 'AVAILABLE' ? 'Available' : sp.status === 'BUSY' ? 'Busy' : 'Offline'}</div>
        <div className="specialist-queue">Current Queue: {sp.currentQueue}</div>
      </button>)}
    </div>

    {selected && <div className="review-detail-block">
      <div className="review-detail"><span>Department</span><b>{department}</b></div>
      <div className="review-detail"><span>Specialist</span><b>{selected.name}</b></div>
      <div className="review-detail"><span>Availability</span><b>{selected.status === 'AVAILABLE' ? 'Available' : selected.status === 'BUSY' ? 'Busy' : 'Offline'}</b></div>
      <div className="review-detail"><span>Current Queue</span><b>{selected.currentQueue}</b></div>
    </div>}

    <p className="human-loop-note">🤝 Human-in-the-loop — hospital staff choose the specialist; this list is not an automatic assignment.</p>

    <div className="review-actions">
      <button className="btn btn-primary" disabled={!selected} onClick={() => setConfirming(true)}>Confirm Assignment</button>
    </div>

    {confirming && <div className="overlay"><section className="modal" role="dialog" aria-modal="true">
      <button className="modal-close" onClick={() => setConfirming(false)} aria-label="Close dialog">×</button>
      <h2>Confirm Doctor Assignment?</h2>
      <div className="review-detail"><span>Patient</span><b>{patient.name}</b></div>
      <div className="review-detail"><span>Department</span><b>{department}</b></div>
      <div className="review-detail"><span>Doctor</span><b>{selected.name}</b></div>
      <div className="review-detail"><span>Priority</span><b><Priority value={patient.priority} /></b></div>
      <div className="review-actions">
        <button className="btn btn-outline" onClick={() => setConfirming(false)}>Back</button>
        <button className="btn btn-primary" onClick={() => { onConfirm(department, selected); setConfirming(false); }}>Confirm Assignment</button>
      </div>
    </section></div>}
  </section></div>;
}

function FHIRExportModal({ patient, close }) {
  const bundle = useMemo(() => generateFHIRBundle(patient), [patient]);
  const json = useMemo(() => JSON.stringify(bundle, null, 2), [bundle]);
  const [copied, setCopied] = useState(false);
  const copy = () => {
    try { navigator.clipboard.writeText(json); setCopied(true); window.setTimeout(() => setCopied(false), 2000); } catch {}
  };
  const download = () => {
    try {
      const blob = new Blob([json], { type: "application/fhir+json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = `${patient.id || "case"}-fhir-bundle.json`;
      document.body.appendChild(a); a.click(); a.remove();
      URL.revokeObjectURL(url);
    } catch {}
  };
  return <div className="overlay"><section className="modal review-modal" role="dialog" aria-modal="true">
    <button className="modal-close" onClick={close} aria-label="Close dialog">×</button>
    <h2>FHIR R4 Export — {patient.name}</h2>
    <p>A structured export of this case's recorded data, in FHIR R4 resource format ({bundle.total} resource{bundle.total === 1 ? '' : 's'}). Only fields actually captured for this case are included — nothing here is placeholder data.</p>
    <pre className="fhir-json">{json}</pre>
    <div className="review-actions">
      <button className="btn btn-outline" onClick={copy}>{copied ? '✓ Copied' : '📋 Copy JSON'}</button>
      <button className="btn btn-primary" onClick={download}>⬇ Download Bundle</button>
    </div>
  </section></div>;
}
