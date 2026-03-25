import React,{useEffect,useState} from "react";
import {apiFetch} from "../api";

export default function FinancialsPage(){
 const [income,setIncome]=useState({});
 const [balance,setBalance]=useState({});

 useEffect(()=>{
  apiFetch("/financials/income-statement").then(setIncome);
  apiFetch("/financials/balance-sheet").then(setBalance);
 },[]);

 return <div>
  <h2>Financial Statements</h2>

  <h3>Income Statement</h3>
  <div>Revenue: {income.revenue}</div>
  <div>Expense: {income.expense}</div>
  <div>Profit: {income.profit}</div>

  <h3>Balance Sheet</h3>
  <div>Assets: {balance.assets}</div>
  <div>Liabilities: {balance.liabilities}</div>
  <div>Equity: {balance.equity}</div>
 </div>
}
