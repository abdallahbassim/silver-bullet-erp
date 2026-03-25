import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";

export default function WarrantyPage() {
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState({ sale_id:"", product_id:"", customer_id:"" });

  function load() {
    apiFetch("/warranty/").then(setRows);
  }

  useEffect(()=>{load();},[]);

  async function create(e){
    e.preventDefault();
    await apiFetch("/warranty/", {
      method:"POST",
      body: JSON.stringify({
        sale_id:Number(form.sale_id),
        product_id:Number(form.product_id),
        customer_id:Number(form.customer_id)
      })
    });
    setForm({ sale_id:"", product_id:"", customer_id:"" });
    load();
  }

  async function claim(id){
    await apiFetch(`/warranty/${id}/claim`, { method:"POST"});
    load();
  }

  return (
    <div>
      <h2>Warranty</h2>

      <form onSubmit={create}>
        <input placeholder="Sale ID" value={form.sale_id} onChange={e=>setForm({...form,sale_id:e.target.value})}/>
        <input placeholder="Product ID" value={form.product_id} onChange={e=>setForm({...form,product_id:e.target.value})}/>
        <input placeholder="Customer ID" value={form.customer_id} onChange={e=>setForm({...form,customer_id:e.target.value})}/>
        <button>Create</button>
      </form>

      {rows.map(r=>(
        <div key={r.id}>
          #{r.id} - {r.status}
          <button onClick={()=>claim(r.id)}>Claim</button>
        </div>
      ))}
    </div>
  );
}
