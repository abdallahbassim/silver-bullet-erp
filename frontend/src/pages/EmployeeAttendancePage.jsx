import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import DataTable from "../components/DataTable";

export default function EmployeeAttendancePage() {
  const [scope, setScope] = useState({ companies: [], branches: [] });
  const [employees, setEmployees] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [summary, setSummary] = useState({});
  const [selectedEmployee, setSelectedEmployee] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const [empForm, setEmpForm] = useState({
    employee_code: "",
    full_name: "",
    company_id: "",
    branch_id: "",
    department: "",
    job_title: "",
    mobile: "",
    email: "",
    hire_date: "",
    basic_salary: "",
    notes: "",
  });

  const [attForm, setAttForm] = useState({
    employee_id: "",
    attendance_date: "",
    check_in: "",
    check_out: "",
    status: "present",
    notes: "",
  });

  function load() {
    Promise.all([
      apiFetch("/scope/options"),
      apiFetch("/employee-attendance/employees"),
      apiFetch("/employee-attendance/attendance"),
      apiFetch("/employee-attendance/summary"),
    ]).then(([sc, e, a, s]) => {
      setScope({ companies: sc.companies || [], branches: sc.branches || [] });
      setEmployees(e || []);
      setAttendance(a || []);
      setSummary(s || {});
    }).catch(e => setErr(e.message));
  }

  useEffect(() => { load(); }, []);

  const branches = empForm.company_id
    ? (scope.branches || []).filter(b => String(b.company_id) === String(empForm.company_id))
    : (scope.branches || []);

  async function createEmployee(e) {
    e.preventDefault();
    try {
      setErr(""); setMsg("");
      const res = await apiFetch("/employee-attendance/employees", {
        method: "POST",
        body: JSON.stringify({
          employee_code: empForm.employee_code,
          full_name: empForm.full_name,
          company_id: empForm.company_id ? Number(empForm.company_id) : null,
          branch_id: empForm.branch_id ? Number(empForm.branch_id) : null,
          department: empForm.department || null,
          job_title: empForm.job_title || null,
          mobile: empForm.mobile || null,
          email: empForm.email || null,
          hire_date: empForm.hire_date ? new Date(empForm.hire_date).toISOString() : null,
          basic_salary: Number(empForm.basic_salary || 0),
          notes: empForm.notes || null,
        }),
      });
      setMsg(res.message);
      setEmpForm({
        employee_code: "", full_name: "", company_id: "", branch_id: "", department: "",
        job_title: "", mobile: "", email: "", hire_date: "", basic_salary: "", notes: "",
      });
      load();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function createAttendance(e) {
    e.preventDefault();
    try {
      setErr(""); setMsg("");
      const res = await apiFetch("/employee-attendance/attendance", {
        method: "POST",
        body: JSON.stringify({
          employee_id: Number(attForm.employee_id),
          attendance_date: new Date(attForm.attendance_date).toISOString(),
          check_in: attForm.check_in || null,
          check_out: attForm.check_out || null,
          status: attForm.status,
          notes: attForm.notes || null,
        }),
      });
      setMsg(res.message);
      setAttForm({ employee_id: "", attendance_date: "", check_in: "", check_out: "", status: "present", notes: "" });
      load();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function viewEmployeeAttendance() {
    if (!selectedEmployee) return;
    try {
      const res = await apiFetch(`/employee-attendance/attendance?employee_id=${selectedEmployee}`);
      setAttendance(res || []);
    } catch (e) {
      setErr(e.message);
    }
  }

  return (
    <>
      <div className="kpi-grid">
        <div className="kpi-card"><div>Employees</div><strong>{summary.employees_count || 0}</strong></div>
        <div className="kpi-card"><div>Active</div><strong>{summary.active_employees || 0}</strong></div>
        <div className="kpi-card"><div>Present</div><strong>{summary.present_count || 0}</strong></div>
        <div className="kpi-card"><div>Absent</div><strong>{summary.absent_count || 0}</strong></div>
      </div>

      <div className="grid-two">
        <div className="panel">
          <h3>Employee Master Data</h3>
          <form className="form-grid" onSubmit={createEmployee}>
            <input placeholder="Employee code" value={empForm.employee_code} onChange={e => setEmpForm({ ...empForm, employee_code: e.target.value })} />
            <input placeholder="Full name" value={empForm.full_name} onChange={e => setEmpForm({ ...empForm, full_name: e.target.value })} />
            <select value={empForm.company_id} onChange={e => setEmpForm({ ...empForm, company_id: e.target.value, branch_id: "" })}>
              <option value="">Company</option>
              {scope.companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <select value={empForm.branch_id} onChange={e => setEmpForm({ ...empForm, branch_id: e.target.value })}>
              <option value="">Branch</option>
              {branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
            <input placeholder="Department" value={empForm.department} onChange={e => setEmpForm({ ...empForm, department: e.target.value })} />
            <input placeholder="Job title" value={empForm.job_title} onChange={e => setEmpForm({ ...empForm, job_title: e.target.value })} />
            <input placeholder="Mobile" value={empForm.mobile} onChange={e => setEmpForm({ ...empForm, mobile: e.target.value })} />
            <input placeholder="Email" value={empForm.email} onChange={e => setEmpForm({ ...empForm, email: e.target.value })} />
            <input type="date" value={empForm.hire_date} onChange={e => setEmpForm({ ...empForm, hire_date: e.target.value })} />
            <input placeholder="Basic salary" value={empForm.basic_salary} onChange={e => setEmpForm({ ...empForm, basic_salary: e.target.value })} />
            <input placeholder="Notes" value={empForm.notes} onChange={e => setEmpForm({ ...empForm, notes: e.target.value })} />
            <button className="primary-btn" type="submit">Create Employee</button>
          </form>
        </div>

        <div className="panel">
          <h3>Attendance Entry</h3>
          <form className="form-grid" onSubmit={createAttendance}>
            <select value={attForm.employee_id} onChange={e => setAttForm({ ...attForm, employee_id: e.target.value })}>
              <option value="">Employee</option>
              {employees.map(emp => <option key={emp.id} value={emp.id}>{emp.employee_code} - {emp.full_name}</option>)}
            </select>
            <input type="date" value={attForm.attendance_date} onChange={e => setAttForm({ ...attForm, attendance_date: e.target.value })} />
            <input placeholder="Check in" value={attForm.check_in} onChange={e => setAttForm({ ...attForm, check_in: e.target.value })} />
            <input placeholder="Check out" value={attForm.check_out} onChange={e => setAttForm({ ...attForm, check_out: e.target.value })} />
            <select value={attForm.status} onChange={e => setAttForm({ ...attForm, status: e.target.value })}>
              <option value="present">Present</option>
              <option value="absent">Absent</option>
              <option value="leave">Leave</option>
              <option value="late">Late</option>
            </select>
            <input placeholder="Notes" value={attForm.notes} onChange={e => setAttForm({ ...attForm, notes: e.target.value })} />
            <button className="primary-btn" type="submit">Save Attendance</button>
          </form>

          <div className="header-row" style={{ marginTop: 16 }}>
            <select value={selectedEmployee} onChange={e => setSelectedEmployee(e.target.value)}>
              <option value="">Select employee</option>
              {employees.map(emp => <option key={emp.id} value={emp.id}>{emp.full_name}</option>)}
            </select>
            <button className="secondary-btn" onClick={viewEmployeeAttendance}>View Attendance</button>
          </div>
        </div>
      </div>

      <div className="panel">
        <h3>Employee List</h3>
        <DataTable
          columns={[
            { key: "employee_code", label: "Code" },
            { key: "full_name", label: "Name" },
            { key: "department", label: "Department" },
            { key: "job_title", label: "Job Title" },
            { key: "basic_salary", label: "Basic Salary" },
            { key: "status", label: "Status" },
          ]}
          rows={employees}
        />
      </div>

      <div className="panel">
        <h3>Attendance List</h3>
        <DataTable
          columns={[
            { key: "employee_id", label: "Employee" },
            { key: "attendance_date", label: "Date" },
            { key: "check_in", label: "Check In" },
            { key: "check_out", label: "Check Out" },
            { key: "status", label: "Status" },
            { key: "notes", label: "Notes" },
          ]}
          rows={attendance}
        />
      </div>

      {err && <div className="error-text">{err}</div>}
      {msg && <div className="success-text">{msg}</div>}
    </>
  );
}
