import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import DataTable from "../components/DataTable";
import { useTranslation } from "react-i18next";

export default function OperationsPage() {
  const { t } = useTranslation();
  const [employees, setEmployees] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [leaveRows, setLeaveRows] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [attendanceForm, setAttendanceForm] = useState({
    employee_id: "", attendance_date: "", check_in: "", check_out: "", status: "present", overtime_hours: "", note: ""
  });
  const [leaveForm, setLeaveForm] = useState({
    employee_id: "", leave_type: "annual", start_date: "", end_date: "", reason: ""
  });
  const [taskForm, setTaskForm] = useState({
    title: "", description: "", assigned_employee_id: "", priority: "medium", status: "open", due_date: ""
  });

  function loadAll() {
    Promise.all([
      apiFetch("/hr/employees"),
      apiFetch("/operations/attendance"),
      apiFetch("/operations/leave-requests"),
      apiFetch("/operations/tasks"),
    ])
      .then(([emp, att, leaveData, taskData]) => {
        setEmployees(emp);
        setAttendance(att);
        setLeaveRows(leaveData);
        setTasks(taskData);
      })
      .catch((err) => setError(err.message));
  }

  useEffect(() => { loadAll(); }, []);

  async function submitAttendance(e) {
    e.preventDefault();
    try {
      setError(""); setMessage("");
      await apiFetch("/operations/attendance", {
        method: "POST",
        body: JSON.stringify({
          employee_id: Number(attendanceForm.employee_id),
          attendance_date: attendanceForm.attendance_date || null,
          check_in: attendanceForm.check_in || null,
          check_out: attendanceForm.check_out || null,
          status: attendanceForm.status,
          overtime_hours: Number(attendanceForm.overtime_hours || 0),
          note: attendanceForm.note || null,
        }),
      });
      setMessage(t("saved"));
      setAttendanceForm({ employee_id: "", attendance_date: "", check_in: "", check_out: "", status: "present", overtime_hours: "", note: "" });
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function submitLeave(e) {
    e.preventDefault();
    try {
      setError(""); setMessage("");
      await apiFetch("/operations/leave-requests", {
        method: "POST",
        body: JSON.stringify({
          employee_id: Number(leaveForm.employee_id),
          leave_type: leaveForm.leave_type,
          start_date: leaveForm.start_date,
          end_date: leaveForm.end_date,
          reason: leaveForm.reason || null,
        }),
      });
      setMessage(t("saved"));
      setLeaveForm({ employee_id: "", leave_type: "annual", start_date: "", end_date: "", reason: "" });
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function changeLeaveStatus(id, status) {
    try {
      setError(""); setMessage("");
      await apiFetch(`/operations/leave-requests/${id}/status`, {
        method: "POST",
        body: JSON.stringify({ status }),
      });
      setMessage(t("saved"));
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function submitTask(e) {
    e.preventDefault();
    try {
      setError(""); setMessage("");
      await apiFetch("/operations/tasks", {
        method: "POST",
        body: JSON.stringify({
          title: taskForm.title,
          description: taskForm.description || null,
          assigned_employee_id: taskForm.assigned_employee_id ? Number(taskForm.assigned_employee_id) : null,
          priority: taskForm.priority,
          status: taskForm.status,
          due_date: taskForm.due_date || null,
        }),
      });
      setMessage(t("saved"));
      setTaskForm({ title: "", description: "", assigned_employee_id: "", priority: "medium", status: "open", due_date: "" });
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function updateTaskStatus(id, status) {
    try {
      setError(""); setMessage("");
      await apiFetch(`/operations/tasks/${id}`, {
        method: "POST",
        body: JSON.stringify({ status }),
      });
      setMessage(t("saved"));
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <div className="grid-two">
        <div className="panel">
          <h3>{t("attendance")}</h3>
          <form className="form-grid" onSubmit={submitAttendance}>
            <select value={attendanceForm.employee_id} onChange={(e) => setAttendanceForm({ ...attendanceForm, employee_id: e.target.value })}>
              <option value="">{t("employee")}</option>
              {employees.map((e) => <option key={e.id} value={e.id}>{e.full_name}</option>)}
            </select>
            <input type="datetime-local" value={attendanceForm.attendance_date} onChange={(e) => setAttendanceForm({ ...attendanceForm, attendance_date: e.target.value })} />
            <input placeholder={t("checkIn")} value={attendanceForm.check_in} onChange={(e) => setAttendanceForm({ ...attendanceForm, check_in: e.target.value })} />
            <input placeholder={t("checkOut")} value={attendanceForm.check_out} onChange={(e) => setAttendanceForm({ ...attendanceForm, check_out: e.target.value })} />
            <select value={attendanceForm.status} onChange={(e) => setAttendanceForm({ ...attendanceForm, status: e.target.value })}>
              <option value="present">{t("present")}</option>
              <option value="absent">{t("absent")}</option>
              <option value="late">{t("late")}</option>
            </select>
            <input placeholder={t("overtimeHours")} value={attendanceForm.overtime_hours} onChange={(e) => setAttendanceForm({ ...attendanceForm, overtime_hours: e.target.value })} />
            <input placeholder={t("note")} value={attendanceForm.note} onChange={(e) => setAttendanceForm({ ...attendanceForm, note: e.target.value })} />
            <button className="primary-btn" type="submit">{t("save")}</button>
          </form>
        </div>

        <div className="panel">
          <h3>{t("leaveRequests")}</h3>
          <form className="form-grid" onSubmit={submitLeave}>
            <select value={leaveForm.employee_id} onChange={(e) => setLeaveForm({ ...leaveForm, employee_id: e.target.value })}>
              <option value="">{t("employee")}</option>
              {employees.map((e) => <option key={e.id} value={e.id}>{e.full_name}</option>)}
            </select>
            <select value={leaveForm.leave_type} onChange={(e) => setLeaveForm({ ...leaveForm, leave_type: e.target.value })}>
              <option value="annual">{t("annualLeave")}</option>
              <option value="sick">{t("sickLeave")}</option>
              <option value="unpaid">{t("unpaidLeave")}</option>
            </select>
            <input type="date" value={leaveForm.start_date} onChange={(e) => setLeaveForm({ ...leaveForm, start_date: e.target.value })} />
            <input type="date" value={leaveForm.end_date} onChange={(e) => setLeaveForm({ ...leaveForm, end_date: e.target.value })} />
            <input placeholder={t("reason")} value={leaveForm.reason} onChange={(e) => setLeaveForm({ ...leaveForm, reason: e.target.value })} />
            <button className="primary-btn" type="submit">{t("save")}</button>
          </form>
        </div>
      </div>

      <div className="panel">
        <h3>{t("tasks")}</h3>
        <form className="form-grid" onSubmit={submitTask}>
          <input placeholder={t("title")} value={taskForm.title} onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })} />
          <input placeholder={t("description")} value={taskForm.description} onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })} />
          <select value={taskForm.assigned_employee_id} onChange={(e) => setTaskForm({ ...taskForm, assigned_employee_id: e.target.value })}>
            <option value="">{t("assignedEmployeeOptional")}</option>
            {employees.map((e) => <option key={e.id} value={e.id}>{e.full_name}</option>)}
          </select>
          <select value={taskForm.priority} onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value })}>
            <option value="low">{t("low")}</option>
            <option value="medium">{t("medium")}</option>
            <option value="high">{t("high")}</option>
          </select>
          <select value={taskForm.status} onChange={(e) => setTaskForm({ ...taskForm, status: e.target.value })}>
            <option value="open">{t("openStatus")}</option>
            <option value="in_progress">{t("inProgress")}</option>
            <option value="done">{t("done")}</option>
          </select>
          <input type="date" value={taskForm.due_date} onChange={(e) => setTaskForm({ ...taskForm, due_date: e.target.value })} />
          <button className="primary-btn" type="submit">{t("save")}</button>
        </form>
      </div>

      {error && <div className="error-text">{error}</div>}
      {message && <div className="success-text">{message}</div>}

      <div className="grid-two">
        <div className="panel">
          <h3>{t("attendanceLog")}</h3>
          <DataTable
            columns={[
              { key: "employee_id", label: t("employee") },
              { key: "attendance_date", label: t("date") },
              { key: "status", label: t("status") },
              { key: "overtime_hours", label: t("overtimeHours") },
            ]}
            rows={attendance}
          />
        </div>

        <div className="panel">
          <h3>{t("leaveRequests")}</h3>
          <DataTable
            columns={[
              { key: "employee_id", label: t("employee") },
              { key: "leave_type", label: t("type") },
              { key: "start_date", label: t("startDate") },
              { key: "end_date", label: t("endDate") },
              { key: "status", label: t("status") },
            ]}
            rows={leaveRows}
          />
          <div className="header-row" style={{ marginTop: 12, flexWrap: "wrap" }}>
            {leaveRows.slice(0, 5).map((row) => (
              <div key={row.id} className="search-item">
                <div>#{row.id} - {row.status}</div>
                <div className="header-row" style={{ marginTop: 8 }}>
                  <button className="secondary-btn" onClick={() => changeLeaveStatus(row.id, "approved")}>{t("approve")}</button>
                  <button className="secondary-btn" onClick={() => changeLeaveStatus(row.id, "rejected")}>{t("reject")}</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="panel">
        <h3>{t("tasksBoard")}</h3>
        <DataTable
          columns={[
            { key: "title", label: t("title") },
            { key: "assigned_employee_id", label: t("employee") },
            { key: "priority", label: t("priority") },
            { key: "status", label: t("status") },
            { key: "due_date", label: t("dueDate") },
          ]}
          rows={tasks}
        />
        <div className="header-row" style={{ marginTop: 12, flexWrap: "wrap" }}>
          {tasks.slice(0, 6).map((row) => (
            <div key={row.id} className="search-item">
              <div><b>{row.title}</b></div>
              <div style={{ color: "#6b7280", fontSize: 12 }}>{row.status}</div>
              <div className="header-row" style={{ marginTop: 8 }}>
                <button className="secondary-btn" onClick={() => updateTaskStatus(row.id, "in_progress")}>{t("inProgress")}</button>
                <button className="secondary-btn" onClick={() => updateTaskStatus(row.id, "done")}>{t("done")}</button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
