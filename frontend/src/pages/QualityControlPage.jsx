import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import DataTable from "../components/DataTable";

export default function QualityControlPage() {
  const [products, setProducts] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [inspections, setInspections] = useState([]);
  const [ncs, setNcs] = useState([]);
  const [summary, setSummary] = useState({});
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const [inspectionForm, setInspectionForm] = useState({
    inspection_code: "",
    inspection_type: "incoming",
    product_id: "",
    warehouse_id: "",
    supplier_id: "",
    customer_id: "",
    quantity_checked: "",
    quantity_passed: "",
    quantity_failed: "",
    inspector_name: "",
    notes: "",
  });

  const [ncForm, setNcForm] = useState({
    inspection_id: "",
    issue_title: "",
    severity: "medium",
    action_required: "",
    notes: "",
  });

  function load() {
    Promise.all([
      apiFetch("/products"),
      apiFetch("/warehouses"),
      apiFetch("/suppliers"),
      apiFetch("/customers"),
      apiFetch("/quality-control/inspections"),
      apiFetch("/quality-control/non-conformances"),
      apiFetch("/quality-control/summary"),
    ]).then(([p, w, s, c, i, n, sm]) => {
      setProducts(p || []);
      setWarehouses(w || []);
      setSuppliers(s || []);
      setCustomers(c || []);
      setInspections(i || []);
      setNcs(n || []);
      setSummary(sm || {});
    }).catch(e => setErr(e.message));
  }

  useEffect(() => { load(); }, []);

  async function createInspection(e) {
    e.preventDefault();
    try {
      setErr(""); setMsg("");
      const res = await apiFetch("/quality-control/inspections", {
        method: "POST",
        body: JSON.stringify({
          inspection_code: inspectionForm.inspection_code,
          inspection_type: inspectionForm.inspection_type,
          product_id: inspectionForm.product_id ? Number(inspectionForm.product_id) : null,
          warehouse_id: inspectionForm.warehouse_id ? Number(inspectionForm.warehouse_id) : null,
          supplier_id: inspectionForm.supplier_id ? Number(inspectionForm.supplier_id) : null,
          customer_id: inspectionForm.customer_id ? Number(inspectionForm.customer_id) : null,
          quantity_checked: Number(inspectionForm.quantity_checked || 0),
          quantity_passed: Number(inspectionForm.quantity_passed || 0),
          quantity_failed: Number(inspectionForm.quantity_failed || 0),
          inspector_name: inspectionForm.inspector_name || null,
          notes: inspectionForm.notes || null,
        }),
      });
      setMsg(res.message);
      setInspectionForm({
        inspection_code: "", inspection_type: "incoming", product_id: "", warehouse_id: "",
        supplier_id: "", customer_id: "", quantity_checked: "", quantity_passed: "",
        quantity_failed: "", inspector_name: "", notes: "",
      });
      load();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function createNc(e) {
    e.preventDefault();
    try {
      setErr(""); setMsg("");
      const res = await apiFetch("/quality-control/non-conformances", {
        method: "POST",
        body: JSON.stringify({
          inspection_id: Number(ncForm.inspection_id),
          issue_title: ncForm.issue_title,
          severity: ncForm.severity,
          action_required: ncForm.action_required || null,
          notes: ncForm.notes || null,
        }),
      });
      setMsg(res.message);
      setNcForm({ inspection_id: "", issue_title: "", severity: "medium", action_required: "", notes: "" });
      load();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function closeNc(id) {
    try {
      const res = await apiFetch(`/quality-control/non-conformances/${id}/update`, {
        method: "POST",
        body: JSON.stringify({ status: "closed" }),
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
        <div className="kpi-card"><div>Inspections</div><strong>{summary.inspections_count || 0}</strong></div>
        <div className="kpi-card"><div>Passed</div><strong>{summary.passed_count || 0}</strong></div>
        <div className="kpi-card"><div>Failed</div><strong>{summary.failed_count || 0}</strong></div>
        <div className="kpi-card"><div>Open NC</div><strong>{summary.open_nc_count || 0}</strong></div>
      </div>

      <div className="grid-two">
        <div className="panel">
          <h3>Quality Inspections</h3>
          <form className="form-grid" onSubmit={createInspection}>
            <input placeholder="Inspection code" value={inspectionForm.inspection_code} onChange={e => setInspectionForm({ ...inspectionForm, inspection_code: e.target.value })} />
            <select value={inspectionForm.inspection_type} onChange={e => setInspectionForm({ ...inspectionForm, inspection_type: e.target.value })}>
              <option value="incoming">Incoming</option>
              <option value="outgoing">Outgoing</option>
              <option value="internal">Internal</option>
              <option value="return">Return</option>
            </select>
            <select value={inspectionForm.product_id} onChange={e => setInspectionForm({ ...inspectionForm, product_id: e.target.value })}>
              <option value="">Product</option>
              {products.map(x => <option key={x.id} value={x.id}>{x.part_number || x.name}</option>)}
            </select>
            <select value={inspectionForm.warehouse_id} onChange={e => setInspectionForm({ ...inspectionForm, warehouse_id: e.target.value })}>
              <option value="">Warehouse</option>
              {warehouses.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}
            </select>
            <select value={inspectionForm.supplier_id} onChange={e => setInspectionForm({ ...inspectionForm, supplier_id: e.target.value })}>
              <option value="">Supplier</option>
              {suppliers.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}
            </select>
            <select value={inspectionForm.customer_id} onChange={e => setInspectionForm({ ...inspectionForm, customer_id: e.target.value })}>
              <option value="">Customer</option>
              {customers.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}
            </select>
            <input placeholder="Qty checked" value={inspectionForm.quantity_checked} onChange={e => setInspectionForm({ ...inspectionForm, quantity_checked: e.target.value })} />
            <input placeholder="Qty passed" value={inspectionForm.quantity_passed} onChange={e => setInspectionForm({ ...inspectionForm, quantity_passed: e.target.value })} />
            <input placeholder="Qty failed" value={inspectionForm.quantity_failed} onChange={e => setInspectionForm({ ...inspectionForm, quantity_failed: e.target.value })} />
            <input placeholder="Inspector name" value={inspectionForm.inspector_name} onChange={e => setInspectionForm({ ...inspectionForm, inspector_name: e.target.value })} />
            <input placeholder="Notes" value={inspectionForm.notes} onChange={e => setInspectionForm({ ...inspectionForm, notes: e.target.value })} />
            <button className="primary-btn" type="submit">Create Inspection</button>
          </form>
        </div>

        <div className="panel">
          <h3>Non-Conformances</h3>
          <form className="form-grid" onSubmit={createNc}>
            <select value={ncForm.inspection_id} onChange={e => setNcForm({ ...ncForm, inspection_id: e.target.value })}>
              <option value="">Inspection</option>
              {inspections.map(x => <option key={x.id} value={x.id}>{x.inspection_code}</option>)}
            </select>
            <input placeholder="Issue title" value={ncForm.issue_title} onChange={e => setNcForm({ ...ncForm, issue_title: e.target.value })} />
            <select value={ncForm.severity} onChange={e => setNcForm({ ...ncForm, severity: e.target.value })}>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="critical">Critical</option>
            </select>
            <input placeholder="Action required" value={ncForm.action_required} onChange={e => setNcForm({ ...ncForm, action_required: e.target.value })} />
            <input placeholder="Notes" value={ncForm.notes} onChange={e => setNcForm({ ...ncForm, notes: e.target.value })} />
            <button className="primary-btn" type="submit">Create NC</button>
          </form>
        </div>
      </div>

      <div className="panel">
        <h3>Inspection List</h3>
        <DataTable
          columns={[
            { key: "inspection_code", label: "Code" },
            { key: "inspection_type", label: "Type" },
            { key: "quantity_checked", label: "Checked" },
            { key: "quantity_passed", label: "Passed" },
            { key: "quantity_failed", label: "Failed" },
            { key: "result_status", label: "Result" },
            { key: "inspector_name", label: "Inspector" },
          ]}
          rows={inspections}
        />
      </div>

      <div className="panel">
        <h3>Non-Conformance List</h3>
        <div style={{ display: "grid", gap: 10, marginBottom: 12 }}>
          {ncs.slice(0, 10).map(x => (
            <div key={x.id} className="search-item">
              <div className="header-row">
                <b>{x.issue_title}</b>
                <span>{x.severity}</span>
              </div>
              <div className="mobile-muted" style={{ marginTop: 6 }}>{x.action_required || "-"}</div>
              <div className="header-row" style={{ marginTop: 10 }}>
                <span>{x.status}</span>
                {x.status !== "closed" && <button className="primary-btn" onClick={() => closeNc(x.id)}>Close</button>}
              </div>
            </div>
          ))}
        </div>
        <DataTable
          columns={[
            { key: "inspection_id", label: "Inspection" },
            { key: "issue_title", label: "Issue" },
            { key: "severity", label: "Severity" },
            { key: "action_required", label: "Action" },
            { key: "status", label: "Status" },
          ]}
          rows={ncs}
        />
      </div>

      {err && <div className="error-text">{err}</div>}
      {msg && <div className="success-text">{msg}</div>}
    </>
  );
}
