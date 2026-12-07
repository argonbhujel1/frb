import React, { useEffect, useState } from "react";
import { Activity, ShieldCheck, Smartphone, ClipboardList, Plus, Search, Cable, CheckCircle2, AlertTriangle } from "lucide-react";

const API = "/api";
export default function App() {
  const [health,setHealth] = useState("Checking");
  const [jobs,setJobs] = useState([]);
  const [token,setToken] = useState(localStorage.getItem("uucc_token") || "");
  const [query,setQuery] = useState("");
  const [form,setForm] = useState({customer_name:"",device_model:"",issue_type:"Diagnostics",customer_phone:"",ownership_confirmed:false,consent_confirmed:false});
  const [message,setMessage] = useState("");
  const [busy,setBusy] = useState(false);
  async function load() {
    try { const r=await fetch(API+"/health"); setHealth(r.ok?"Online":"Unavailable"); }
    catch { setHealth("API unavailable"); }
    if (token) {
      try { const r=await fetch(API+"/jobs",{headers:{Authorization:"Bearer "+token}}); if(r.ok) setJobs(await r.json()); else if(r.status===401){setToken("");localStorage.removeItem("uucc_token");} }
      catch { setMessage("Could not load jobs. Check the API and database configuration."); }
    }
  }
  useEffect(()=>{load();},[token]);
  async function submit(e) {
    e.preventDefault(); setBusy(true); setMessage("");
    try {
      const r=await fetch(API+"/jobs",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify(form)});
      const data=await r.json(); if(!r.ok) throw new Error(data.error || "Unable to create job");
      setJobs([data,...jobs]); setForm({customer_name:"",device_model:"",issue_type:"Diagnostics",customer_phone:"",ownership_confirmed:false,consent_confirmed:false}); setMessage("Repair job created.");
    } catch(err){setMessage(err.message);} finally{setBusy(false);}
  }
  async function loginDemo(e) {
    e.preventDefault(); setMessage("Create a shop account through POST /api/auth/register, then sign in. Demo credentials are not provided.");
  }
  const shown=jobs.filter(j=>[j.job_code,j.customer_name,j.device_model,j.issue_type,j.status].join(" ").toLowerCase().includes(query.toLowerCase()));
  return <div className="app"><aside className="side"><div className="logo"><b>U</b><span><strong>UUCC</strong><small>MOBILE RECOVERY SUITE</small></span></div><p className="navcap">WORKSPACE</p><div className="navactive"><Activity size={17}/> Overview</div><div className="navitem"><Smartphone size={17}/> Device diagnostics</div><div className="navitem"><ShieldCheck size={17}/> Recovery guidance</div><div className="navitem"><ClipboardList size={17}/> Repair jobs</div><div className="sidebottom"><ShieldCheck size={17}/><b>Authorized service only</b><p>Never collect customer PINs, patterns or account passwords.</p></div></aside>
  <main><header><span>Workspace / <b>Overview</b></span><label className="health"><i/> {health}</label></header><section className="wrap"><div className="heading"><div><small>UUCC / WORKSPACE</small><h1>Mobile repair workspace</h1><p>Manage customer intake, diagnostics and authorized recovery workflows.</p></div><span className="version">EARLY ACCESS · 1.0</span></div>
  <div className="warning"><AlertTriangle size={19}/><div><b>Recovery and data safety</b><p>This platform does not bypass screen locks or FRP. Forgotten credentials can require an official account recovery or a factory reset that erases local data.</p></div></div>
  {!token ? <div className="panel auth"><div className="paneltitle"><div><h2>Shop account required</h2><p>Sign-in is required to view and create repair records.</p></div></div><form onSubmit={loginDemo}><label>Shop email<input type="email" placeholder="shop@example.com" required/></label><label>Password<input type="password" placeholder="Your password" required/></label><button className="btn" type="submit">Continue</button></form><p className="hint">Account registration endpoint: <code>POST /api/auth/register</code>. Configure the database and create your first shop account before using the dashboard.</p></div> :
  <><div className="metrics"><Metric icon={<ClipboardList/>} title="Repair jobs" value={jobs.length}/><Metric icon={<Activity/>} title="Active jobs" value={jobs.filter(x=>x.status!=="Completed").length}/><Metric icon={<CheckCircle2/>} title="Completed" value={jobs.filter(x=>x.status==="Completed").length}/><Metric icon={<Cable/>} title="Device connection" value="Companion app" /></div>
  <div className="columns"><div className="panel"><div className="paneltitle"><div><h2>New repair intake</h2><p>Record the issue without collecting unlock credentials.</p></div><Plus size={18}/></div><form onSubmit={submit}><label>Customer name<input required value={form.customer_name} onChange={e=>setForm({...form,customer_name:e.target.value})}/></label><label>Phone number (optional)<input value={form.customer_phone} onChange={e=>setForm({...form,customer_phone:e.target.value})}/></label><label>Device model<input required value={form.device_model} onChange={e=>setForm({...form,device_model:e.target.value})} placeholder="e.g. Redmi Note 10"/></label><label>Issue<select value={form.issue_type} onChange={e=>setForm({...form,issue_type:e.target.value})}><option>Diagnostics</option><option>Forgotten screen credential — official recovery</option><option>Google account recovery</option><option>Authorized factory reset</option><option>Hardware / charging</option><option>Other</option></select></label><label className="check"><input type="checkbox" checked={form.ownership_confirmed} onChange={e=>setForm({...form,ownership_confirmed:e.target.checked})}/> Customer has provided proof of ownership or authorization.</label><label className="check"><input type="checkbox" checked={form.consent_confirmed} onChange={e=>setForm({...form,consent_confirmed:e.target.checked})}/> Customer has consented to the requested diagnostics/service and understands possible data loss.</label><button className="btn" disabled={busy||!form.ownership_confirmed||!form.consent_confirmed}>{busy?"Saving…":"Create repair job"}</button></form></div>
  <div className="panel"><div className="paneltitle"><div><h2>Repair register</h2><p>Your shop's recent jobs</p></div></div><div className="search"><Search size={16}/><input placeholder="Search customer, model or job…" value={query} onChange={e=>setQuery(e.target.value)}/></div>{shown.length?shown.map(j=><div className="job" key={j.id}><div><b>{j.customer_name}</b><small>{j.device_model} · {j.job_code}</small></div><span>{j.status}</span></div>):<div className="empty">No repair jobs to display.</div>}</div></div></>}
  {message&&<p className="message">{message}</p>}<footer>UUCC · BUILD • CREATE • GROW</footer></section></main></div>;
}
function Metric({icon,title,value}){return <div className="metric"><i>{icon}</i><span>{title}</span><b>{value}</b></div>}
