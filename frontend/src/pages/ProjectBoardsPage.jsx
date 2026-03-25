import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import DataTable from "../components/DataTable";

export default function ProjectBoardsPage() {
  const [scope, setScope] = useState({ companies: [], branches: [] });
  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [summary, setSummary] = useState({});
  const [selectedProject, setSelectedProject] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const [projectForm, setProjectForm] = useState({
    project_code: "",
    project_name: "",
    company_id: "",
    branch_id: "",
    owner_name: "",
    start_date: "",
    end_date: "",
    notes: "",
  });

  const [taskForm, setTaskForm] = useState({
    project_id: "",
    title: "",
    stage: "todo",
    priority: "medium",
    assigned_to: "",
    due_date: "",
    progress_percent: "",
    notes: "",
  });

  function load() {
    Promise.all([
      apiFetch("/scope/options"),
      apiFetch("/project-boards/projects"),
      apiFetch("/project-boards/tasks"),
      apiFetch("/project-boards/summary"),
    ]).then(([sc, p, t, s]) => {
      setScope({ companies: sc.companies || [], branches: sc.branches || [] });
      setProjects(p || []);
      setTasks(t || []);
      setSummary(s || {});
    }).catch(e => setErr(e.message));
  }

  useEffect(() => { load(); }, []);

  const branches = projectForm.company_id
    ? (scope.branches || []).filter(b => String(b.company_id) === String(projectForm.company_id))
    : (scope.branches || []);

  async function createProject(e) {
    e.preventDefault();
    try {
      setErr(""); setMsg("");
      const res = await apiFetch("/project-boards/projects", {
        method: "POST",
        body: JSON.stringify({
          project_code: projectForm.project_code,
          project_name: projectForm.project_name,
          company_id: projectForm.company_id ? Number(projectForm.company_id) : null,
          branch_id: projectForm.branch_id ? Number(projectForm.branch_id) : null,
          owner_name: projectForm.owner_name || null,
          start_date: projectForm.start_date ? new Date(projectForm.start_date).toISOString() : null,
          end_date: projectForm.end_date ? new Date(projectForm.end_date).toISOString() : null,
          notes: projectForm.notes || null,
        }),
      });
      setMsg(res.message);
      setProjectForm({
        project_code: "", project_name: "", company_id: "", branch_id: "",
        owner_name: "", start_date: "", end_date: "", notes: "",
      });
      load();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function createTask(e) {
    e.preventDefault();
    try {
      setErr(""); setMsg("");
      const res = await apiFetch("/project-boards/tasks", {
        method: "POST",
        body: JSON.stringify({
          project_id: Number(taskForm.project_id),
          title: taskForm.title,
          stage: taskForm.stage,
          priority: taskForm.priority,
          assigned_to: taskForm.assigned_to || null,
          due_date: taskForm.due_date ? new Date(taskForm.due_date).toISOString() : null,
          progress_percent: Number(taskForm.progress_percent || 0),
          notes: taskForm.notes || null,
        }),
      });
      setMsg(res.message);
      setTaskForm({
        project_id: "", title: "", stage: "todo", priority: "medium",
        assigned_to: "", due_date: "", progress_percent: "", notes: "",
      });
      load();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function filterTasks() {
    try {
      const url = selectedProject ? `/project-boards/tasks?project_id=${selectedProject}` : "/project-boards/tasks";
      const res = await apiFetch(url);
      setTasks(res || []);
    } catch (e) {
      setErr(e.message);
    }
  }

  async function moveTask(id, stage, progress) {
    try {
      const res = await apiFetch(`/project-boards/tasks/${id}/update`, {
        method: "POST",
        body: JSON.stringify({
          stage,
          progress_percent: progress,
        }),
      });
      setMsg(res.message);
      load();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function setProjectStatus(id, status) {
    try {
      const res = await apiFetch(`/project-boards/projects/${id}/update`, {
        method: "POST",
        body: JSON.stringify({ status }),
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
        <div className="kpi-card"><div>Projects</div><strong>{summary.projects_count || 0}</strong></div>
        <div className="kpi-card"><div>Tasks</div><strong>{summary.tasks_count || 0}</strong></div>
        <div className="kpi-card"><div>Done</div><strong>{summary.done_count || 0}</strong></div>
        <div className="kpi-card"><div>Average Progress</div><strong>{summary.average_progress || 0}%</strong></div>
      </div>

      <div className="grid-two">
        <div className="panel">
          <h3>Projects</h3>
          <form className="form-grid" onSubmit={createProject}>
            <input placeholder="Project code" value={projectForm.project_code} onChange={e => setProjectForm({ ...projectForm, project_code: e.target.value })} />
            <input placeholder="Project name" value={projectForm.project_name} onChange={e => setProjectForm({ ...projectForm, project_name: e.target.value })} />
            <select value={projectForm.company_id} onChange={e => setProjectForm({ ...projectForm, company_id: e.target.value, branch_id: "" })}>
              <option value="">Company</option>
              {scope.companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <select value={projectForm.branch_id} onChange={e => setProjectForm({ ...projectForm, branch_id: e.target.value })}>
              <option value="">Branch</option>
              {branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
            <input placeholder="Owner name" value={projectForm.owner_name} onChange={e => setProjectForm({ ...projectForm, owner_name: e.target.value })} />
            <input type="date" value={projectForm.start_date} onChange={e => setProjectForm({ ...projectForm, start_date: e.target.value })} />
            <input type="date" value={projectForm.end_date} onChange={e => setProjectForm({ ...projectForm, end_date: e.target.value })} />
            <input placeholder="Notes" value={projectForm.notes} onChange={e => setProjectForm({ ...projectForm, notes: e.target.value })} />
            <button className="primary-btn" type="submit">Create Project</button>
          </form>
        </div>

        <div className="panel">
          <h3>Tasks</h3>
          <form className="form-grid" onSubmit={createTask}>
            <select value={taskForm.project_id} onChange={e => setTaskForm({ ...taskForm, project_id: e.target.value })}>
              <option value="">Project</option>
              {projects.map(p => <option key={p.id} value={p.id}>{p.project_code} - {p.project_name}</option>)}
            </select>
            <input placeholder="Task title" value={taskForm.title} onChange={e => setTaskForm({ ...taskForm, title: e.target.value })} />
            <select value={taskForm.stage} onChange={e => setTaskForm({ ...taskForm, stage: e.target.value })}>
              <option value="todo">To Do</option>
              <option value="in_progress">In Progress</option>
              <option value="review">Review</option>
              <option value="done">Done</option>
            </select>
            <select value={taskForm.priority} onChange={e => setTaskForm({ ...taskForm, priority: e.target.value })}>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </select>
            <input placeholder="Assigned to" value={taskForm.assigned_to} onChange={e => setTaskForm({ ...taskForm, assigned_to: e.target.value })} />
            <input type="date" value={taskForm.due_date} onChange={e => setTaskForm({ ...taskForm, due_date: e.target.value })} />
            <input placeholder="Progress %" value={taskForm.progress_percent} onChange={e => setTaskForm({ ...taskForm, progress_percent: e.target.value })} />
            <input placeholder="Notes" value={taskForm.notes} onChange={e => setTaskForm({ ...taskForm, notes: e.target.value })} />
            <button className="primary-btn" type="submit">Create Task</button>
          </form>

          <div className="header-row" style={{ marginTop: 16 }}>
            <select value={selectedProject} onChange={e => setSelectedProject(e.target.value)}>
              <option value="">All projects</option>
              {projects.map(p => <option key={p.id} value={p.id}>{p.project_code}</option>)}
            </select>
            <button className="secondary-btn" onClick={filterTasks}>Filter Tasks</button>
          </div>
        </div>
      </div>

      <div className="panel">
        <h3>Project Actions</h3>
        <div style={{ display: "grid", gap: 10, marginBottom: 12 }}>
          {projects.slice(0, 10).map(p => (
            <div key={p.id} className="search-item">
              <div className="header-row">
                <b>{p.project_code} - {p.project_name}</b>
                <span>{p.status}</span>
              </div>
              <div className="mobile-muted" style={{ marginTop: 6 }}>
                Owner: {p.owner_name || "-"}
              </div>
              <div className="header-row" style={{ marginTop: 10 }}>
                <button className="secondary-btn" onClick={() => setProjectStatus(p.id, "active")}>Active</button>
                <button className="secondary-btn" onClick={() => setProjectStatus(p.id, "on_hold")}>On Hold</button>
                <button className="primary-btn" onClick={() => setProjectStatus(p.id, "closed")}>Close</button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="panel">
        <h3>Task Board</h3>
        <div style={{ display: "grid", gap: 10, marginBottom: 12 }}>
          {tasks.slice(0, 12).map(t => (
            <div key={t.id} className="search-item">
              <div className="header-row">
                <b>{t.title}</b>
                <span>{t.stage}</span>
              </div>
              <div className="mobile-muted" style={{ marginTop: 6 }}>
                Priority: {t.priority} | Progress: {t.progress_percent}% | Assigned: {t.assigned_to || "-"}
              </div>
              <div className="header-row" style={{ marginTop: 10 }}>
                <button className="secondary-btn" onClick={() => moveTask(t.id, "todo", 0)}>Todo</button>
                <button className="secondary-btn" onClick={() => moveTask(t.id, "in_progress", 50)}>In Progress</button>
                <button className="secondary-btn" onClick={() => moveTask(t.id, "review", 80)}>Review</button>
                <button className="primary-btn" onClick={() => moveTask(t.id, "done", 100)}>Done</button>
              </div>
            </div>
          ))}
        </div>

        <DataTable
          columns={[
            { key: "project_id", label: "Project" },
            { key: "title", label: "Title" },
            { key: "stage", label: "Stage" },
            { key: "priority", label: "Priority" },
            { key: "assigned_to", label: "Assigned" },
            { key: "progress_percent", label: "Progress" },
          ]}
          rows={tasks}
        />
      </div>

      {err && <div className="error-text">{err}</div>}
      {msg && <div className="success-text">{msg}</div>}
    </>
  );
}
