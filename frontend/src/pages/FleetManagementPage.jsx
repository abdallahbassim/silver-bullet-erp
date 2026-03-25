import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import DataTable from "../components/DataTable";

export default function FleetManagementPage() {
  const [scope, setScope] = useState({ companies: [], branches: [] });
  const [vehicles, setVehicles] = useState([]);
  const [fuelLogs, setFuelLogs] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [summary, setSummary] = useState({});
  const [selectedVehicle, setSelectedVehicle] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const [vehicleForm, setVehicleForm] = useState({
    vehicle_code: "",
    plate_number: "",
    model_name: "",
    vehicle_type: "truck",
    company_id: "",
    branch_id: "",
    assigned_driver: "",
    odometer_km: "",
    insurance_expiry: "",
    license_expiry: "",
    notes: "",
  });

  const [fuelForm, setFuelForm] = useState({
    vehicle_id: "",
    log_date: "",
    liters: "",
    total_cost: "",
    odometer_km: "",
    notes: "",
  });

  function load() {
    Promise.all([
      apiFetch("/scope/options"),
      apiFetch("/fleet-management/vehicles"),
      apiFetch("/fleet-management/fuel-logs"),
      apiFetch("/fleet-management/alerts"),
      apiFetch("/fleet-management/summary"),
    ]).then(([sc, v, f, a, s]) => {
      setScope({ companies: sc.companies || [], branches: sc.branches || [] });
      setVehicles(v || []);
      setFuelLogs(f || []);
      setAlerts(a || []);
      setSummary(s || {});
    }).catch(e => setErr(e.message));
  }

  useEffect(() => { load(); }, []);

  const branches = vehicleForm.company_id
    ? (scope.branches || []).filter(b => String(b.company_id) === String(vehicleForm.company_id))
    : (scope.branches || []);

  async function createVehicle(e) {
    e.preventDefault();
    try {
      setErr(""); setMsg("");
      const res = await apiFetch("/fleet-management/vehicles", {
        method: "POST",
        body: JSON.stringify({
          vehicle_code: vehicleForm.vehicle_code,
          plate_number: vehicleForm.plate_number,
          model_name: vehicleForm.model_name || null,
          vehicle_type: vehicleForm.vehicle_type || null,
          company_id: vehicleForm.company_id ? Number(vehicleForm.company_id) : null,
          branch_id: vehicleForm.branch_id ? Number(vehicleForm.branch_id) : null,
          assigned_driver: vehicleForm.assigned_driver || null,
          odometer_km: Number(vehicleForm.odometer_km || 0),
          insurance_expiry: vehicleForm.insurance_expiry ? new Date(vehicleForm.insurance_expiry).toISOString() : null,
          license_expiry: vehicleForm.license_expiry ? new Date(vehicleForm.license_expiry).toISOString() : null,
          notes: vehicleForm.notes || null,
        }),
      });
      setMsg(res.message);
      setVehicleForm({
        vehicle_code: "", plate_number: "", model_name: "", vehicle_type: "truck",
        company_id: "", branch_id: "", assigned_driver: "", odometer_km: "",
        insurance_expiry: "", license_expiry: "", notes: "",
      });
      load();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function createFuelLog(e) {
    e.preventDefault();
    try {
      setErr(""); setMsg("");
      const res = await apiFetch("/fleet-management/fuel-logs", {
        method: "POST",
        body: JSON.stringify({
          vehicle_id: Number(fuelForm.vehicle_id),
          log_date: new Date(fuelForm.log_date).toISOString(),
          liters: Number(fuelForm.liters),
          total_cost: Number(fuelForm.total_cost || 0),
          odometer_km: Number(fuelForm.odometer_km || 0),
          notes: fuelForm.notes || null,
        }),
      });
      setMsg(res.message);
      setFuelForm({ vehicle_id: "", log_date: "", liters: "", total_cost: "", odometer_km: "", notes: "" });
      load();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function filterFuelLogs() {
    try {
      const url = selectedVehicle ? `/fleet-management/fuel-logs?vehicle_id=${selectedVehicle}` : "/fleet-management/fuel-logs";
      const res = await apiFetch(url);
      setFuelLogs(res || []);
    } catch (e) {
      setErr(e.message);
    }
  }

  async function setVehicleStatus(id, status) {
    try {
      const res = await apiFetch(`/fleet-management/vehicles/${id}/update`, {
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
        <div className="kpi-card"><div>Vehicles</div><strong>{summary.vehicles_count || 0}</strong></div>
        <div className="kpi-card"><div>Active</div><strong>{summary.active_count || 0}</strong></div>
        <div className="kpi-card"><div>Fuel Liters</div><strong>{summary.total_fuel_liters || 0}</strong></div>
        <div className="kpi-card"><div>Fuel Cost</div><strong>{summary.total_fuel_cost || 0}</strong></div>
      </div>

      <div className="grid-two">
        <div className="panel">
          <h3>Fleet Vehicles</h3>
          <form className="form-grid" onSubmit={createVehicle}>
            <input placeholder="Vehicle code" value={vehicleForm.vehicle_code} onChange={e => setVehicleForm({ ...vehicleForm, vehicle_code: e.target.value })} />
            <input placeholder="Plate number" value={vehicleForm.plate_number} onChange={e => setVehicleForm({ ...vehicleForm, plate_number: e.target.value })} />
            <input placeholder="Model name" value={vehicleForm.model_name} onChange={e => setVehicleForm({ ...vehicleForm, model_name: e.target.value })} />
            <select value={vehicleForm.vehicle_type} onChange={e => setVehicleForm({ ...vehicleForm, vehicle_type: e.target.value })}>
              <option value="truck">Truck</option>
              <option value="van">Van</option>
              <option value="car">Car</option>
              <option value="forklift">Forklift</option>
              <option value="bike">Bike</option>
              <option value="other">Other</option>
            </select>
            <select value={vehicleForm.company_id} onChange={e => setVehicleForm({ ...vehicleForm, company_id: e.target.value, branch_id: "" })}>
              <option value="">Company</option>
              {scope.companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <select value={vehicleForm.branch_id} onChange={e => setVehicleForm({ ...vehicleForm, branch_id: e.target.value })}>
              <option value="">Branch</option>
              {branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
            <input placeholder="Assigned driver" value={vehicleForm.assigned_driver} onChange={e => setVehicleForm({ ...vehicleForm, assigned_driver: e.target.value })} />
            <input placeholder="Odometer KM" value={vehicleForm.odometer_km} onChange={e => setVehicleForm({ ...vehicleForm, odometer_km: e.target.value })} />
            <input type="date" value={vehicleForm.insurance_expiry} onChange={e => setVehicleForm({ ...vehicleForm, insurance_expiry: e.target.value })} />
            <input type="date" value={vehicleForm.license_expiry} onChange={e => setVehicleForm({ ...vehicleForm, license_expiry: e.target.value })} />
            <input placeholder="Notes" value={vehicleForm.notes} onChange={e => setVehicleForm({ ...vehicleForm, notes: e.target.value })} />
            <button className="primary-btn" type="submit">Create Vehicle</button>
          </form>
        </div>

        <div className="panel">
          <h3>Fuel Logs</h3>
          <form className="form-grid" onSubmit={createFuelLog}>
            <select value={fuelForm.vehicle_id} onChange={e => setFuelForm({ ...fuelForm, vehicle_id: e.target.value })}>
              <option value="">Vehicle</option>
              {vehicles.map(v => <option key={v.id} value={v.id}>{v.vehicle_code} - {v.plate_number}</option>)}
            </select>
            <input type="date" value={fuelForm.log_date} onChange={e => setFuelForm({ ...fuelForm, log_date: e.target.value })} />
            <input placeholder="Liters" value={fuelForm.liters} onChange={e => setFuelForm({ ...fuelForm, liters: e.target.value })} />
            <input placeholder="Total cost" value={fuelForm.total_cost} onChange={e => setFuelForm({ ...fuelForm, total_cost: e.target.value })} />
            <input placeholder="Odometer KM" value={fuelForm.odometer_km} onChange={e => setFuelForm({ ...fuelForm, odometer_km: e.target.value })} />
            <input placeholder="Notes" value={fuelForm.notes} onChange={e => setFuelForm({ ...fuelForm, notes: e.target.value })} />
            <button className="primary-btn" type="submit">Create Fuel Log</button>
          </form>

          <div className="header-row" style={{ marginTop: 16 }}>
            <select value={selectedVehicle} onChange={e => setSelectedVehicle(e.target.value)}>
              <option value="">All vehicles</option>
              {vehicles.map(v => <option key={v.id} value={v.id}>{v.vehicle_code}</option>)}
            </select>
            <button className="secondary-btn" onClick={filterFuelLogs}>Filter Fuel Logs</button>
          </div>
        </div>
      </div>

      <div className="panel">
        <h3>Expiry Alerts</h3>
        <DataTable
          columns={[
            { key: "vehicle_code", label: "Vehicle" },
            { key: "alert_type", label: "Alert Type" },
            { key: "due_date", label: "Due Date" },
          ]}
          rows={alerts}
        />
      </div>

      <div className="panel">
        <h3>Vehicle List</h3>
        <div style={{ display: "grid", gap: 10, marginBottom: 12 }}>
          {vehicles.slice(0, 10).map(v => (
            <div key={v.id} className="search-item">
              <div className="header-row">
                <b>{v.vehicle_code} - {v.plate_number}</b>
                <span>{v.status}</span>
              </div>
              <div className="mobile-muted" style={{ marginTop: 6 }}>
                Driver: {v.assigned_driver || "-"} | KM: {v.odometer_km}
              </div>
              <div className="header-row" style={{ marginTop: 10 }}>
                <button className="secondary-btn" onClick={() => setVehicleStatus(v.id, "active")}>Active</button>
                <button className="secondary-btn" onClick={() => setVehicleStatus(v.id, "maintenance")}>Maintenance</button>
                <button className="primary-btn" onClick={() => setVehicleStatus(v.id, "inactive")}>Inactive</button>
              </div>
            </div>
          ))}
        </div>
        <DataTable
          columns={[
            { key: "vehicle_code", label: "Code" },
            { key: "plate_number", label: "Plate" },
            { key: "vehicle_type", label: "Type" },
            { key: "assigned_driver", label: "Driver" },
            { key: "odometer_km", label: "KM" },
            { key: "status", label: "Status" },
          ]}
          rows={vehicles}
        />
      </div>

      <div className="panel">
        <h3>Fuel Log List</h3>
        <DataTable
          columns={[
            { key: "vehicle_id", label: "Vehicle" },
            { key: "log_date", label: "Date" },
            { key: "liters", label: "Liters" },
            { key: "total_cost", label: "Cost" },
            { key: "odometer_km", label: "KM" },
          ]}
          rows={fuelLogs}
        />
      </div>

      {err && <div className="error-text">{err}</div>}
      {msg && <div className="success-text">{msg}</div>}
    </>
  );
}
