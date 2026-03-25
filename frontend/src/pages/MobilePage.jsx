
import React,{useState} from "react";
import {apiFetch} from "../api";

export default function MobilePage(){
 const [q,setQ]=useState("");
 const [data,setData]=useState([]);
 const [scan,setScan]=useState(null);

 async function search(){
  const r=await apiFetch(`/mobile/products/search?q=${q}`);
  setData(r);
 }

 async function scanCode(){
  const code=prompt("Scan code");
  const r=await apiFetch("/mobile/scan",{method:"POST",body:JSON.stringify({code})});
  setScan(r);
 }

 return <div style={{padding:20}}>
  <h2>Mobile ERP</h2>

  <input value={q} onChange={e=>setQ(e.target.value)} placeholder="Search"/>
  <button onClick={search}>Search</button>

  {data.map(x=><div key={x.id}>{x.name} - {x.price}</div>)}

  <hr/>
  <button onClick={scanCode}>Scan</button>

  {scan && (scan.found ? <div>{scan.product.name}</div> : <div>Not found</div>)}
 </div>
}
