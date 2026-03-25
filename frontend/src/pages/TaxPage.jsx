import React,{useEffect,useState} from "react";
import {apiFetch} from "../api";

export default function TaxPage(){
 const [rates,setRates]=useState([]);
 const [report,setReport]=useState({});

 useEffect(()=>{
  apiFetch("/tax/rates").then(setRates);
  apiFetch("/tax/report").then(setReport);
 },[]);

 return <div>
  <h2>Tax System</h2>
  <h3>Rates</h3>
  {rates.map(r=><div key={r.id}>{r.name} - {r.rate}%</div>)}
  <h3>Report</h3>
  <div>Total Transactions: {report.transactions}</div>
  <div>Total Tax: {report.total_tax}</div>
 </div>
}
