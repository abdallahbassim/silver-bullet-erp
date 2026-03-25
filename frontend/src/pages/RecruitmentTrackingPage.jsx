import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import DataTable from "../components/DataTable";

export default function RecruitmentTrackingPage() {
  const [scope, setScope] = useState({ companies: [], branches: [] });
  const [jobs, setJobs] = useState([]);
  const [applicants, setApplicants] = useState([]);
  const [summary, setSummary] = useState({});
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [jobForm, setJobForm] = useState({
    title: "",
    department: "",
    company_id: "",
    branch_id: "",
    openings_count: "1",
    description: "",
  });
  const [applicantForm, setApplicantForm] = useState({
    job_opening_id: "",
    full_name: "",
    mobile: "",
    email: "",
    cv_path: "",
    current_stage: "applied",
    rating: "",
    notes: "",
  });

  function load() {
    Promise.all([
      apiFetch("/scope/options"),
      apiFetch("/recruitment-tracking/jobs"),
      apiFetch("/recruitment-tracking/applicants"),
      apiFetch("/recruitment-tracking/summary"),
    ]).then(([sc, j, a, s]) => {
      setScope({ companies: sc.companies || [], branches: sc.branches || [] });
      setJobs(j || []);
      setApplicants(a || []);
      setSummary(s || {});
    }).catch(e => setErr(e.message));
  }

  useEffect(() => { load(); }, []);

  const branches = jobForm.company_id
    ? (scope.branches || []).filter(b => String(b.company_id) === String(jobForm.company_id))
    : (scope.branches || []);

  async function createJob(e) {
    e.preventDefault();
    try {
      setErr(""); setMsg("");
      const res = await apiFetch("/recruitment-tracking/jobs", {
        method: "POST",
        body: JSON.stringify({
          title: jobForm.title,
          department: jobForm.department || null,
          company_id: jobForm.company_id ? Number(jobForm.company_id) : null,
          branch_id: jobForm.branch_id ? Number(jobForm.branch_id) : null,
          openings_count: Number(jobForm.openings_count || 1),
          description: jobForm.description || null,
        }),
      });
      setMsg(res.message);
      setJobForm({ title: "", department: "", company_id: "", branch_id: "", openings_count: "1", description: "" });
      load();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function createApplicant(e) {
    e.preventDefault();
    try {
      setErr(""); setMsg("");
      const res = await apiFetch("/recruitment-tracking/applicants", {
        method: "POST",
        body: JSON.stringify({
          job_opening_id: Number(applicantForm.job_opening_id),
          full_name: applicantForm.full_name,
          mobile: applicantForm.mobile || null,
          email: applicantForm.email || null,
          cv_path: applicantForm.cv_path || null,
          current_stage: applicantForm.current_stage,
          rating: Number(applicantForm.rating || 0),
          notes: applicantForm.notes || null,
        }),
      });
      setMsg(res.message);
      setApplicantForm({
        job_opening_id: "", full_name: "", mobile: "", email: "", cv_path: "",
        current_stage: "applied", rating: "", notes: "",
      });
      load();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function moveStage(id, stage) {
    try {
      const res = await apiFetch(`/recruitment-tracking/applicants/${id}/update`, {
        method: "POST",
        body: JSON.stringify({ current_stage: stage }),
      });
      setMsg(res.message);
      load();
    } catch (e) {
      setErr(e.message);
    }
  }

  return (
    <>
      <div className="kpi-grid">
        <div className="kpi-card"><div>Jobs</div><strong>{summary.job_openings_count || 0}</strong></div>
        <div className="kpi-card"><div>Applicants</div><strong>{summary.applicants_count || 0}</strong></div>
        <div className="kpi-card"><div>Interview</div><strong>{summary.interview_count || 0}</strong></div>
        <div className="kpi-card"><div>Hired</div><strong>{summary.hired_count || 0}</strong></div>
      </div>

      <div className="grid-two">
        <div className="panel">
          <h3>Job Openings</h3>
          <form className="form-grid" onSubmit={createJob}>
            <input placeholder="Job title" value={jobForm.title} onChange={e => setJobForm({ ...jobForm, title: e.target.value })} />
            <input placeholder="Department" value={jobForm.department} onChange={e => setJobForm({ ...jobForm, department: e.target.value })} />
            <select value={jobForm.company_id} onChange={e => setJobForm({ ...jobForm, company_id: e.target.value, branch_id: "" })}>
              <option value="">Company</option>
              {scope.companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <select value={jobForm.branch_id} onChange={e => setJobForm({ ...jobForm, branch_id: e.target.value })}>
              <option value="">Branch</option>
              {branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
            <input placeholder="Openings count" value={jobForm.openings_count} onChange={e => setJobForm({ ...jobForm, openings_count: e.target.value })} />
            <input placeholder="Description" value={jobForm.description} onChange={e => setJobForm({ ...jobForm, description: e.target.value })} />
            <button className="primary-btn" type="submit">Create Job</button>
          </form>
        </div>

        <div className="panel">
          <h3>Applicants</h3>
          <form className="form-grid" onSubmit={createApplicant}>
            <select value={applicantForm.job_opening_id} onChange={e => setApplicantForm({ ...applicantForm, job_opening_id: e.target.value })}>
              <option value="">Job opening</option>
              {jobs.map(j => <option key={j.id} value={j.id}>{j.title}</option>)}
            </select>
            <input placeholder="Full name" value={applicantForm.full_name} onChange={e => setApplicantForm({ ...applicantForm, full_name: e.target.value })} />
            <input placeholder="Mobile" value={applicantForm.mobile} onChange={e => setApplicantForm({ ...applicantForm, mobile: e.target.value })} />
            <input placeholder="Email" value={applicantForm.email} onChange={e => setApplicantForm({ ...applicantForm, email: e.target.value })} />
            <input placeholder="CV path / file name" value={applicantForm.cv_path} onChange={e => setApplicantForm({ ...applicantForm, cv_path: e.target.value })} />
            <select value={applicantForm.current_stage} onChange={e => setApplicantForm({ ...applicantForm, current_stage: e.target.value })}>
              <option value="applied">Applied</option>
              <option value="screening">Screening</option>
              <option value="interview">Interview</option>
              <option value="offer">Offer</option>
              <option value="hired">Hired</option>
              <option value="rejected">Rejected</option>
            </select>
            <input placeholder="Rating" value={applicantForm.rating} onChange={e => setApplicantForm({ ...applicantForm, rating: e.target.value })} />
            <input placeholder="Notes" value={applicantForm.notes} onChange={e => setApplicantForm({ ...applicantForm, notes: e.target.value })} />
            <button className="primary-btn" type="submit">Create Applicant</button>
          </form>
        </div>
      </div>

      <div className="panel">
        <h3>Job List</h3>
        <DataTable
          columns={[
            { key: "title", label: "Title" },
            { key: "department", label: "Department" },
            { key: "openings_count", label: "Openings" },
            { key: "status", label: "Status" },
            { key: "description", label: "Description" },
          ]}
          rows={jobs}
        />
      </div>

      <div className="panel">
        <h3>Applicant List</h3>
        <div style={{ display: "grid", gap: 10, marginBottom: 12 }}>
          {applicants.slice(0, 10).map(a => (
            <div key={a.id} className="search-item">
              <div className="header-row">
                <b>{a.full_name}</b>
                <span>{a.current_stage}</span>
              </div>
              <div className="mobile-muted" style={{ marginTop: 6 }}>
                Job: {a.job_opening_id} | Rating: {a.rating}
              </div>
              <div className="header-row" style={{ marginTop: 10 }}>
                <button className="secondary-btn" onClick={() => moveStage(a.id, "screening")}>Screening</button>
                <button className="secondary-btn" onClick={() => moveStage(a.id, "interview")}>Interview</button>
                <button className="secondary-btn" onClick={() => moveStage(a.id, "offer")}>Offer</button>
                <button className="secondary-btn" onClick={() => moveStage(a.id, "hired")}>Hired</button>
                <button className="primary-btn" onClick={() => moveStage(a.id, "rejected")}>Reject</button>
              </div>
            </div>
          ))}
        </div>

        <DataTable
          columns={[
            { key: "job_opening_id", label: "Job" },
            { key: "full_name", label: "Name" },
            { key: "mobile", label: "Mobile" },
            { key: "email", label: "Email" },
            { key: "current_stage", label: "Stage" },
            { key: "rating", label: "Rating" },
          ]}
          rows={applicants}
        />
      </div>

      {err && <div className="error-text">{err}</div>}
      {msg && <div className="success-text">{msg}</div>}
    </>
  );
}
