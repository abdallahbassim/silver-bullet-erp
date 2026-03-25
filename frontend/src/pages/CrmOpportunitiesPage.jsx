import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import DataTable from "../components/DataTable";

export default function CrmOpportunitiesPage() {
  const [scope, setScope] = useState({ companies: [], branches: [] });
  const [customers, setCustomers] = useState([]);
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState({});
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const [form, setForm] = useState({
    opportunity_code: "",
    title: "",
    customer_id: "",
    company_id: "",
    branch_id: "",
    stage: "lead",
    expected_value: "",
    probability_percent: "",
    expected_close_date: "",
    owner_name: "",
    source: "",
    notes: "",
  });

  function load() {
    Promise.all([
      apiFetch("/scope/options"),
      apiFetch("/customers"),
      apiFetch("/crm-opportunities/"),
      apiFetch("/crm-opportunities/summary"),
    ]).then(([sc, c, r, s]) => {
      setScope({ companies: sc.companies || [], branches: sc.branches || [] });
      setCustomers(c || []);
      setRows(r || []);
      setSummary(s || {});
    }).catch(e => setErr(e.message));
  }

  useEffect(() => { load(); }, []);

  const branches = form.company_id
    ? (scope.branches || []).filter(b => String(b.company_id) === String(form.company_id))
    : (scope.branches || []);

  async function createOpportunity(e) {
    e.preventDefault();
    try {
      setErr(""); setMsg("");
      const res = await apiFetch("/crm-opportunities/", {
        method: "POST",
        body: JSON.stringify({
          opportunity_code: form.opportunity_code,
          title: form.title,
          customer_id: form.customer_id ? Number(form.customer_id) : null,
          company_id: form.company_id ? Number(form.company_id) : null,
          branch_id: form.branch_id ? Number(form.branch_id) : null,
          stage: form.stage,
          expected_value: Number(form.expected_value || 0),
          probability_percent: Number(form.probability_percent || 0),
          expected_close_date: form.expected_close_date ? new Date(form.expected_close_date).toISOString() : null,
          owner_name: form.owner_name || null,
          source: form.source || null,
          notes: form.notes || null,
        }),
      });
      setMsg(res.message);
      setForm({
        opportunity_code: "", title: "", customer_id: "", company_id: "", branch_id: "",
        stage: "lead", expected_value: "", probability_percent: "", expected_close_date: "",
        owner_name: "", source: "", notes: "",
      });
      load();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function moveStage(id, stage, probability) {
    try {
      const res = await apiFetch(`/crm-opportunities/${id}/update`, {
        method: "POST",
        body: JSON.stringify({ stage, probability_percent: probability }),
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
        <div className="kpi-card"><div>Opportunities</div><strong>{summary.opportunities_count || 0}</strong></div>
        <div className="kpi-card"><div>Pipeline</div><strong>{summary.pipeline_total || 0}</strong></div>
        <div className="kpi-card"><div>Weighted Pipeline</div><strong>{summary.weighted_pipeline_total || 0}</strong></div>
        <div className="kpi-card"><div>Won</div><strong>{summary.won_count || 0}</strong></div>
      </div>

      <div className="grid-two">
        <div className="panel">
          <h3>CRM Opportunities</h3>
          <form className="form-grid" onSubmit={createOpportunity}>
            <input placeholder="Opportunity code" value={form.opportunity_code} onChange={e => setForm({ ...form, opportunity_code: e.target.value })} />
            <input placeholder="Title" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
            <select value={form.customer_id} onChange={e => setForm({ ...form, customer_id: e.target.value })}>
              <option value="">Customer</option>
              {customers.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}
            </select>
            <select value={form.company_id} onChange={e => setForm({ ...form, company_id: e.target.value, branch_id: "" })}>
              <option value="">Company</option>
              {scope.companies.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}
            </select>
            <select value={form.branch_id} onChange={e => setForm({ ...form, branch_id: e.target.value })}>
              <option value="">Branch</option>
              {branches.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}
            </select>
            <select value={form.stage} onChange={e => setForm({ ...form, stage: e.target.value })}>
              <option value="lead">Lead</option>
              <option value="qualified">Qualified</option>
              <option value="proposal">Proposal</option>
              <option value="negotiation">Negotiation</option>
              <option value="won">Won</option>
              <option value="lost">Lost</option>
            </select>
            <input placeholder="Expected value" value={form.expected_value} onChange={e => setForm({ ...form, expected_value: e.target.value })} />
            <input placeholder="Probability %" value={form.probability_percent} onChange={e => setForm({ ...form, probability_percent: e.target.value })} />
            <input type="date" value={form.expected_close_date} onChange={e => setForm({ ...form, expected_close_date: e.target.value })} />
            <input placeholder="Owner name" value={form.owner_name} onChange={e => setForm({ ...form, owner_name: e.target.value })} />
            <input placeholder="Source" value={form.source} onChange={e => setForm({ ...form, source: e.target.value })} />
            <input placeholder="Notes" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} />
            <button className="primary-btn" type="submit">Create Opportunity</button>
          </form>
        </div>

        <div className="panel">
          <h3>Pipeline Actions</h3>
          <div style={{ display: "grid", gap: 10 }}>
            {rows.slice(0, 10).map(r => (
              <div key={r.id} className="search-item">
                <div className="header-row">
                  <b>{r.opportunity_code} - {r.title}</b>
                  <span>{r.stage}</span>
                </div>
                <div className="mobile-muted" style={{ marginTop: 6 }}>
                  Value: {r.expected_value} | Probability: {r.probability_percent}% | Weighted: {r.weighted_value}
                </div>
                <div className="header-row" style={{ marginTop: 10 }}>
                  <button className="secondary-btn" onClick={() => moveStage(r.id, "qualified", 25)}>Qualified</button>
                  <button className="secondary-btn" onClick={() => moveStage(r.id, "proposal", 50)}>Proposal</button>
                  <button className="secondary-btn" onClick={() => moveStage(r.id, "negotiation", 75)}>Negotiation</button>
                  <button className="secondary-btn" onClick={() => moveStage(r.id, "won", 100)}>Won</button>
                  <button className="primary-btn" onClick={() => moveStage(r.id, "lost", 0)}>Lost</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="panel">
        <h3>Opportunity List</h3>
        <DataTable
          columns={[
            { key: "opportunity_code", label: "Code" },
            { key: "title", label: "Title" },
            { key: "stage", label: "Stage" },
            { key: "expected_value", label: "Expected Value" },
            { key: "probability_percent", label: "Probability %" },
            { key: "weighted_value", label: "Weighted Value" },
            { key: "owner_name", label: "Owner" },
          ]}
          rows={rows}
        />
      </div>

      {err && <div className="error-text">{err}</div>}
      {msg && <div className="success-text">{msg}</div>}
    </>
  );
}
