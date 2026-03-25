import React,{useEffect,useState} from "react";
import {apiFetch} from "../api";

export default function InsightsPage(){
 const [top,setTop]=useState([]);
 const [low,setLow]=useState([]);
 const [slow,setSlow]=useState([]);

 useEffect(()=>{
  apiFetch("/insights/top-products").then(setTop);
  apiFetch("/insights/low-stock").then(setLow);
  apiFetch("/insights/slow-moving").then(setSlow);
 },[]);

 return <div>
  <h2>AI Insights</h2>

  <h3>Top Products</h3>
  {top.map(t=><div key={t[0]}>Product {t[0]}: {t[1]}</div>)}

  <h3>Low Stock</h3>
  {low.map(l=><div key={l.id}>{l.name}</div>)}

  <h3>Slow Moving</h3>
  {slow.map((s,i)=><div key={i}>{s}</div>)}
 </div>
}
