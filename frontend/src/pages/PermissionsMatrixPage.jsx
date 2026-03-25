import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import DataTable from "../components/DataTable";

const DEFAULT_MODULES = [
  "dashboard","sales","purchases","stock","customers","suppliers","finance","hr","reports","service_orders","equipment_tracking"
];

export default function PermissionsMatrixPage() {
  const [scope, setScope] = useState({ companies: [], branches: [] });
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [summary, setSummary] = useState({});
  const [permissions, setPermissions] = useState([
    { module_key: "dashboard", can_view: true, can_create: false, can_update: false, can_delete: false, notes: "" }
  ]);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const [roleForm, setRoleForm] = useState({
    role_code: "",
    role_name: "",
    description: "",
    company_id: "",
    branch_id: "",
  });

  const [assignmentForm, setAssignmentForm] = useState({
    user_id: "",
    role_id: "",
    company_id: "",
    branch_id: "",
  });

  function load() {
    Promise.all([
      apiFetch("/scope/options"),
      apiFetch("/users"),
      apiFetch("/permissions-matrix/roles"),
      apiFetch("/permissions-matrix/assignments"),
      apiFetch("/permissions-matrix/summary"),
    ]).then(([sc, u, r, a, s]) => {
      setScope({ companies: sc.companies || [], branches: sc.branches || [] });
      setUsers(u || []);
      setRoles(r || []);
      setAssignments(a || []);
      setSummary(s || {});
    }).catch(e => setErr(e.message));
  }

  useEffect(() => { load(); }, []);

  const roleBranches = roleForm.company_id
    ? (scope.branches || []).filter(b => String(b.company_id) === String(roleForm.company_id))
    : (scope.branches || []);

  const assignmentBranches = assignmentForm.company_id
    ? (scope.branches || []).filter(b => String(b.company_id) === String(assignmentForm.company_id))
    : (scope.branches || []);

  function addPermissionTemplate(module_key) {
    setPermissions([
      ...permissions,
      { module_key, can_view: true, can_create: false, can_update: false, can_delete: false, notes: "" }
    ]);
  }

  function updatePermission(index, key, value) {
    const copy = [...permissions];
    copy[index] = { ...copy[index], [key]: value };
    setPermissions(copy);
  }

  async function createRole(e) {
    e.preventDefault();
    try {
      setErr(""); setMsg("");
      const res = await apiFetch("/permissions-matrix/roles", {
        method: "POST",
        body: JSON.stringify({
          role_code: roleForm.role_code,
          role_name: roleForm.role_name,
          description: roleForm.description || null,
          company_id: roleForm.company_id ? Number(roleForm.company_id) : null,
          branch_id: roleForm.branch_id ? Number(roleForm.branch_id) : null,
          permissions,
        }),
      });
      setMsg(res.message);
      setRoleForm({ role_code: "", role_name: "", description: "", company_id: "", branch_id: "" });
      setPermissions([{ module_key: "dashboard", can_view: true, can_create: false, can_update: false, can_delete: false, notes: "" }]);
      load();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function createAssignment(e) {
    e.preventDefault();
    try {
      setErr(""); setMsg("");
      const res = await apiFetch("/permissions-matrix/assignments", {
        method: "POST",
        body: JSON.stringify({
          user_id: Number(assignmentForm.user_id),
          role_id: Number(assignmentForm.role_id),
          company_id: assignmentForm.company_id ? Number(assignmentForm.company_id) : null,
          branch_id: assignmentForm.branch_id ? Number(assignmentForm.branch_id) : null,
        }),
      });
      setMsg(res.message);
      setAssignmentForm({ user_id: "", role_id: "", company_id: "", branch_id: "" });
      load();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function deactivateAssignment(id) {
    try {
      const res = await apiFetch(`/permissions-matrix/assignments/${id}/update`, {
        method: "POST",
        body: JSON.stringify({ is_active: false }),
      });
      setMsg(res.message);
      load();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function deactivateRole(id) {
    try {
      const res = await apiFetch(`/permissions-matrix/roles/${id}/update`, {
        method: "POST",
        body: JSON.stringify({ is_active: false }),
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
        <div className="kpi-card"><div>Roles</div><strong>{summary.roles_count || 0}</strong></div>
        <div className="kpi-card"><div>Active Roles</div><strong>{summary.active_roles_count || 0}</strong></div>
        <div className="kpi-card"><div>Permissions</div><strong>{summary.permissions_count || 0}</strong></div>
        <div className="kpi-card"><div>Assignments</div><strong>{summary.assignments_count || 0}</strong></div>
      </div>

      <div className="grid-two">
        <div className="panel">
          <h3>Role Profiles</h3>
          <form className="form-grid" onSubmit={createRole}>
            <input placeholder="Role code" value={roleForm.role_code} onChange={e => setRoleForm({ ...roleForm, role_code: e.target.value })} />
            <input placeholder="Role name" value={roleForm.role_name} onChange={e => setRoleForm({ ...roleForm, role_name: e.target.value })} />
            <input placeholder="Description" value={roleForm.description} onChange={e => setRoleForm({ ...roleForm, description: e.target.value })} />
            <select value={roleForm.company_id} onChange={e => setRoleForm({ ...roleForm, company_id: e.target.value, branch_id: "" })}>
              <option value="">Company</option>
              {scope.companies.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}
            </select>
            <select value={roleForm.branch_id} onChange={e => setRoleForm({ ...roleForm, branch_id: e.target.value })}>
              <option value="">Branch</option>
              {roleBranches.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}
            </select>

            <div className="panel" style={{ gridColumn: "1 / -1" }}>
              <h4 style={{ marginBottom: 8 }}>Permissions</h4>
              <div className="header-row" style={{ marginBottom: 8, flexWrap: "wrap" }}>
                {DEFAULT_MODULES.map((m) => (
                  <button key={m} type="button" className="secondary-btn" onClick={() => addPermissionTemplate(m)}>{m}</button>
                ))}
              </div>
              <div style={{ display: "grid", gap: 8 }}>
                {permissions.map((p, i) => (
                  <div key={i} className="search-item">
                    <div className="header-row" style={{ gap: 8, flexWrap: "wrap" }}>
                      <input
                        style={{ minWidth: 160 }}
                        placeholder="module_key"
                        value={p.module_key}
                        onChange={e => updatePermission(i, "module_key", e.target.value)}
                      />
                      <label><input type="checkbox" checked={p.can_view} onChange={e => updatePermission(i, "can_view", e.target.checked)} /> view</label>
                      <label><input type="checkbox" checked={p.can_create} onChange={e => updatePermission(i, "can_create", e.target.checked)} /> create</label>
                      <label><input type="checkbox" checked={p.can_update} onChange={e => updatePermission(i, "can_update", e.target.checked)} /> update</label>
                      <label><input type="checkbox" checked={p.can_delete} onChange={e => updatePermission(i, "can_delete", e.target.checked)} /> delete</label>
                    </div>
                    <input
                      style={{ marginTop: 8 }}
                      placeholder="notes"
                      value={p.notes || ""}
                      onChange={e => updatePermission(i, "notes", e.target.value)}
                    />
                  </div>
                ))}
              </div>
            </div>

            <button className="primary-btn" type="submit">Create Role</button>
          </form>
        </div>

        <div className="panel">
          <h3>User Role Assignments</h3>
          <form className="form-grid" onSubmit={createAssignment}>
            <select value={assignmentForm.user_id} onChange={e => setAssignmentForm({ ...assignmentForm, user_id: e.target.value })}>
              <option value="">User</option>
              {users.map(x => <option key={x.id} value={x.id}>{x.username || x.name || ("User " + x.id)}</option>)}
            </select>
            <select value={assignmentForm.role_id} onChange={e => setAssignmentForm({ ...assignmentForm, role_id: e.target.value })}>
              <option value="">Role</option>
              {roles.map(x => <option key={x.id} value={x.id}>{x.role_code} - {x.role_name}</option>)}
            </select>
            <select value={assignmentForm.company_id} onChange={e => setAssignmentForm({ ...assignmentForm, company_id: e.target.value, branch_id: "" })}>
              <option value="">Company</option>
              {scope.companies.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}
            </select>
            <select value={assignmentForm.branch_id} onChange={e => setAssignmentForm({ ...assignmentForm, branch_id: e.target.value })}>
              <option value="">Branch</option>
              {assignmentBranches.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}
            </select>
            <button className="primary-btn" type="submit">Assign Role</button>
          </form>
        </div>
      </div>

      <div className="panel">
        <h3>Roles</h3>
        <div style={{ display: "grid", gap: 10, marginBottom: 12 }}>
          {roles.slice(0, 10).map(r => (
            <div key={r.id} className="search-item">
              <div className="header-row">
                <b>{r.role_code} - {r.role_name}</b>
                <span>{r.is_active ? "active" : "inactive"}</span>
              </div>
              <div className="mobile-muted" style={{ marginTop: 6 }}>
                Permissions: {(r.permissions || []).length}
              </div>
              <div className="header-row" style={{ marginTop: 10 }}>
                <button className="primary-btn" onClick={() => deactivateRole(r.id)}>Deactivate</button>
              </div>
            </div>
          ))}
        </div>
        <DataTable
          columns={[
            { key: "role_code", label: "Code" },
            { key: "role_name", label: "Role" },
            { key: "description", label: "Description" },
            { key: "is_active", label: "Active" },
          ]}
          rows={roles}
        />
      </div>

      <div className="panel">
        <h3>Assignments</h3>
        <div style={{ display: "grid", gap: 10, marginBottom: 12 }}>
          {assignments.slice(0, 10).map(a => (
            <div key={a.id} className="search-item">
              <div className="header-row">
                <b>User {a.user_id} → Role {a.role_id}</b>
                <span>{a.is_active ? "active" : "inactive"}</span>
              </div>
              <div className="header-row" style={{ marginTop: 10 }}>
                <button className="primary-btn" onClick={() => deactivateAssignment(a.id)}>Deactivate</button>
              </div>
            </div>
          ))}
        </div>
        <DataTable
          columns={[
            { key: "user_id", label: "User" },
            { key: "role_id", label: "Role" },
            { key: "company_id", label: "Company" },
            { key: "branch_id", label: "Branch" },
            { key: "is_active", label: "Active" },
          ]}
          rows={assignments}
        />
      </div>

      {err && <div className="error-text">{err}</div>}
      {msg && <div className="success-text">{msg}</div>}
    </>
  );
}
