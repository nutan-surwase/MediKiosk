import { useMemo, useState } from "react";
import {
  computeCoreMetrics, computePipeline, computePriorityDistribution,
  computeDepartmentLoad, computeAdminWorkload, computeDoctorWorkload, computeCareType,
  computeDocumentAnalytics, computeContinuityOfCare, filterByDate,
} from "../../services/analyticsEngine.js";

// Step 13 — read-only. This component never calls updateCase, archiveCase,
// or any other mutator from DemoContext; it only reads `cases` and
// `archivedCases` that HospitalDashboard already holds.
export default function HospitalAnalytics({ cases, archivedCases }) {
  const [range, setRange] = useState("all");
  const filtered = useMemo(() => filterByDate(cases, range), [cases, range]);

  const core = useMemo(() => computeCoreMetrics(filtered), [filtered]);
  const pipeline = useMemo(() => computePipeline(filtered), [filtered]);
  const priority = useMemo(() => computePriorityDistribution(filtered), [filtered]);
  const departments = useMemo(() => computeDepartmentLoad(filtered), [filtered]);
  const admins = useMemo(() => computeAdminWorkload(filtered), [filtered]);
  const doctors = useMemo(() => computeDoctorWorkload(filtered), [filtered]);
  const careType = useMemo(() => computeCareType(filtered), [filtered]);
  const docs = useMemo(() => computeDocumentAnalytics(filtered), [filtered]);
  const continuity = useMemo(() => computeContinuityOfCare(filtered, archivedCases), [filtered, archivedCases]);

  const tiles = [
    [core.totalCases, "Total Cases"],
    [core.pendingTriage, "Pending Triage"],
    [core.pendingApproval, "Pending Approval"],
    [core.approved, "Approved"],
    [core.assignmentPending, "Assignment Pending"],
    [core.assigned, "Assigned"],
    [core.inConsultation, "In Consultation"],
    [core.completed, "Completed"],
    [core.highPriority, "High Priority"],
    [core.normalMedium, "Normal / Medium"],
    [core.ayurvedaCases, "Ayurveda Cases"],
    [core.generalOPDCases, "General OPD Cases"],
    [core.casesWithDocuments, "Cases With Documents"],
  ];

  const pipelineSteps = [
    ["Received", pipeline.received],
    ["Reviewed", pipeline.reviewed],
    ["Approved", pipeline.approved],
    ["Assigned", pipeline.assigned],
    ["Consultation", pipeline.consultation],
    ["Completed", pipeline.completed],
  ];

  return (
    <section className="analytics-panel">
      <div className="analytics-toolbar">
        <div>
          <h1>Hospital Operations Analytics</h1>
          <span>Read-only view calculated from cases already in the system. No fabricated figures.</span>
        </div>
        <div className="analytics-filter">
          <button className={range === "today" ? "active" : ""} onClick={() => setRange("today")}>Today</button>
          <button className={range === "week" ? "active" : ""} onClick={() => setRange("week")}>This Week</button>
          <button className={range === "all" ? "active" : ""} onClick={() => setRange("all")}>All Demo Data</button>
        </div>
      </div>

      <section className="analytics-tile-grid">
        {tiles.map(([value, label]) => (
          <div className="analytics-tile" key={label}>
            <strong>{value}</strong>
            <span>{label}</span>
          </div>
        ))}
      </section>

      <section className="analytics-block">
        <h2>Case Pipeline</h2>
        <div className="pipeline-funnel">
          {pipelineSteps.map(([label, value], i) => (
            <div className="pipeline-funnel-step" key={label}>
              <div className="pipeline-funnel-card"><strong>{value}</strong><span>{label}</span></div>
              {i < pipelineSteps.length - 1 && <span className="pipeline-funnel-arrow">→</span>}
            </div>
          ))}
        </div>
      </section>

      <div className="analytics-two-col">
        <section className="analytics-block">
          <h2>Priority Distribution</h2>
          <div className="priority-dist-list">
            <div className="priority-dist-row"><span>🔴 High</span><b>{priority.high}</b></div>
            <div className="priority-dist-row"><span>🟡 Medium</span><b>{priority.medium}</b></div>
            <div className="priority-dist-row"><span>🟢 Normal</span><b>{priority.normal}</b></div>
          </div>
        </section>

        <section className="analytics-block">
          <h2>Care Type</h2>
          <div className="priority-dist-list">
            <div className="priority-dist-row"><span>General OPD</span><b>{careType.generalOPD}</b></div>
            <div className="priority-dist-row"><span>Ayurveda OPD</span><b>{careType.ayurvedaOPD}</b></div>
          </div>
        </section>
      </div>

      <div className="analytics-two-col">
        <section className="analytics-block">
          <h2>Department Load</h2>
          {departments.length ? (
            <div className="priority-dist-list">
              {departments.map(([dept, count]) => (
                <div className="priority-dist-row" key={dept}><span>{dept}</span><b>{count}</b></div>
              ))}
            </div>
          ) : <p className="muted-line">No cases recorded yet.</p>}
        </section>

        <section className="analytics-block">
          <h2>Admin Workload</h2>
          {admins.length ? <div className="priority-dist-list">{admins.map(([name, count]) => <div className="priority-dist-row" key={name}><span>{name}</span><b>{count} cases</b></div>)}</div> : <p className="muted-line">No admin assignments recorded.</p>}
        </section>

        <section className="analytics-block">
          <h2>Doctor Workload</h2>
          {doctors.length ? (
            <div className="priority-dist-list">
              {doctors.map(([name, count]) => (
                <div className="priority-dist-row" key={name}><span>{name}</span><b>{count} assigned</b></div>
              ))}
            </div>
          ) : <p className="muted-line">No doctor currently has assigned cases.</p>}
        </section>
      </div>

      <section className="analytics-block">
        <h2>Document Analytics</h2>
        <div className="analytics-tile-grid analytics-tile-grid-docs">
          <div className="analytics-tile"><strong>{docs.total}</strong><span>Total Documents</span></div>
          <div className="analytics-tile"><strong>{docs.Prescription}</strong><span>Prescriptions</span></div>
          <div className="analytics-tile"><strong>{docs["Lab Report"]}</strong><span>Lab Reports</span></div>
          <div className="analytics-tile"><strong>{docs["Discharge Summary"]}</strong><span>Discharge Summaries</span></div>
          <div className="analytics-tile"><strong>{docs.Other}</strong><span>Other</span></div>
        </div>
      </section>

      <section className="analytics-block">
        <h2>Continuity of Care</h2>
        <div className="priority-dist-list">
          <div className="priority-dist-row"><span>Completed Visits</span><b>{continuity.completedVisits ?? "Not enough demo data"}</b></div>
          <div className="priority-dist-row"><span>Patients With Previous Visits</span><b>{continuity.patientsWithPreviousVisits ?? "Not enough demo data"}</b></div>
          <div className="priority-dist-row"><span>Follow-up Cases</span><b>{continuity.followUpCases ?? "Not enough demo data"}</b></div>
        </div>
      </section>

      <section className="analytics-block analytics-insight">
        <h2>Operations Insight</h2>
        <ul>
          <li>✓ Cases are structured before doctor consultation</li>
          <li>✓ High-priority cases are surfaced for review</li>
          <li>✓ Specialist assignment is visible</li>
          <li>✓ Completed visits remain available as history</li>
        </ul>
      </section>
    </section>
  );
}
