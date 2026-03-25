import React, {useEffect,useState} from "react";
import {apiFetch} from "../api";
import DataTable from "../components/DataTable";

export default function CRMPage(){
  const [rows,setRows]=useState([]);
  const [form,setForm]=useState({lead_code:"",name:"",phone:"",source:"",notes:""});

  function load(){ apiFetch("/crm/leads").then(setRows); }
  useEffect(()=>{load();},[]);

  async function create(e){
    e.preventDefault();
    await apiFetch("/crm/leads",{method:"POST",body:JSON.stringify(form)});
    setForm({lead_code:"",name:"",phone:"",source:"",notes:""});
    load();
  }

  async function setStatus(id,status){
    await apiFetch(`/crm/leads/${id}/status?status=${status}`,{method:"POST"});
    load();
  }

  return <>
    <div className="panel">
      <h3>Create Lead</h3>
      <form className="form-grid" onSubmit={create}>
        <input placeholder="Code" value={form.lead_code} onChange={e=>setForm({...form,lead_code:e.target.value})}/>
        <input placeholder="Name" value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/>
        <input placeholder="Phone" value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})}/>
        <input placeholder="Source" value={form.source} onChange={e=>setForm({...form,source:e.target.value})}/>
        <input placeholder="Notes" value={form.notes} onChange={e=>setForm({...form,notes:e.target.value})}/>
        <button className="primary-btn">Create</button>
      </form>
    </div>

    <div className="panel">
      <h3>Leads</h3>
      <DataTable columns={[
        {key:"lead_code",label:"Code"},
        {key:"name",label:"Name"},
        {key:"phone",label:"Phone"},
        {key:"status",label:"Status"}
      ]} rows={rows}/>
      {rows.map(r=>(
        <div key={r.id}>
          <button onClick={()=>setStatus(r.id,"contacted")}>Contacted</button>
          <button onClick={()=>setStatus(r.id,"won")}>Won</button>
          <button onClick={()=>setStatus(r.id,"lost")}>Lost</button>
        </div>
      ))}
    </div>
  </>
}
