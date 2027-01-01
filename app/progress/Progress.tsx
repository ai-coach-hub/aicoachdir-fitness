"use client";
import {useEffect,useState} from "react";
import {shift,monday,monthKeys,streak,workoutDays,stages,steps,type Data,type Row} from "@/lib/progress";
import s from "./progress.module.css";

const money=(n:number)=>(n/100).toLocaleString("en-US",{style:"currency",currency:"USD"});
const format=(day:string)=>new Date(day+"T12:00:00Z").toLocaleDateString("en-US",{timeZone:"UTC",month:"short",day:"numeric"});
const monthName=(key:string)=>new Date(key+"-01T12:00:00Z").toLocaleDateString("en-US",{timeZone:"UTC",month:"short",year:"numeric"});
const zone=()=>Intl.DateTimeFormat().resolvedOptions().timeZone||"UTC";
const pct=(n:number,total:number)=>total?Math.round(100*n/total):0;
async function read(){
  const res=await fetch("/api/progress",{cache:"no-store",headers:{"X-Progress-Zone":zone()}});
  if(!res.ok)throw Error();
  return await res.json() as Data;
}
function Meter({value,label}:{value:number;label:string}){
  return <progress aria-label={label} value={Math.min(value,100)} max={100}/>;
}
export default function Progress(){
  const [data,setData]=useState<Data|null>(null);
  const [sessions,setSessions]=useState<string[]|null>();
  const [prior,setPrior]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");
  const [habit,setHabit]=useState("");
  const [job,setJob]=useState("");
  useEffect(()=>{
    let active=true;
    read().then(d=>{
      if(!active)return;
      setData(d);
      fetch("/api/fitness/chat",{cache:"no-store"}).then(async res=>{
        if(!res.ok)throw Error();
        const result=await res.json();
        if(!Array.isArray(result.historyEntries))throw Error();
        if(active)setSessions(workoutDays(result.historyEntries,zone()));
      }).catch(()=>{if(active)setSessions(null)});
    }).catch(()=>{if(active)setError("Sign in with an active membership to load progress, or try again.")});
    return ()=>{active=false};
  },[]);
  async function save(payload:object,message="Progress saved."){
    if(busy)return false;
    setBusy(true);setError("");setNotice("");
    try{
      const r=await fetch("/api/progress",{method:"POST",headers:{"Content-Type":"application/json","X-Progress-Zone":zone()},body:JSON.stringify(payload)});
      if(!r.ok)throw Error();
      setData(await read());setNotice(message);
      return true;
    }catch{setError("Couldn't confirm this change. Refresh to check before trying again.");return false}
    finally{setBusy(false)}
  }
  function update(r:Row,changes:object,message?:string){
    return save({kind:r.kind,key:r.item_key,version:r.version,label:r.label,score:r.score,prep:r.prep,...changes},message);
  }
  function remove(r:Row){
    if(window.confirm("Remove "+r.label+" and its progress history?"))void update(r,{remove:true},"Removed.");
  }
  const feedback=<div aria-live="polite" className={s.status}>{error?<>{error} <button onClick={()=>location.reload()}>Refresh</button></>:busy?"Saving…":notice}</div>;
  if(!data)return <main className={s.shell}><a href="/dashboard">← Dashboard</a><h1>My Progress</h1>{error?feedback:<p>Loading your week…</p>}</main>;
  const {today,rows,goals,plan,months}=data;
  const start=shift(monday(today),prior?-7:0),end=prior?shift(start,6):today;
  const within=(day:string)=>day>=start&&day<=end;
  const keys=monthKeys(today),current=months?.find(m=>m.month===keys[0]),previous=months?.find(m=>m.month===keys[1]);
  const weekSpend=months?.reduce((sum,m)=>sum+Object.entries(m.days).reduce((n,[date,cents])=>n+(within(date)?cents:0),0),0);
  const checks=rows.filter(r=>r.kind==="check"),habits=rows.filter(r=>r.kind==="habit"),jobs=rows.filter(r=>r.kind==="application");
  const activeDays=new Set(checks.filter(c=>within(c.created_day)).map(c=>c.created_day)).size;
  const planUpdates=plan?.filter(i=>i.completed&&within(i.updated)).length||0;
  const weeklyMilestones=rows.filter(r=>r.kind==="goal"&&r.score===100&&within(r.changed_day)).length;
  const weekJobs=jobs.filter(j=>within(j.created_day)).length;
  const target=rows.find(r=>r.kind==="target"),aim=target?.score||3;
  const workouts=sessions?.filter(within).length;
  const completed=plan?.filter(i=>i.completed).length||0;
  const progressFor=(key:string)=>rows.find(r=>r.kind==="goal"&&r.item_key===key);
  const goalPct=goals?.length?Math.round(goals.reduce((sum,g)=>sum+(progressFor(g.key)?.score||0),0)/goals.length):0;
  const weekChecks=checks.filter(c=>within(c.created_day)).length;
  const days=Array.from({length:7},(_,i)=>shift(start,i));
  const budgetCovered=days.filter(within).every(day=>months?.some(m=>m.month===day.slice(0,7)));
  return <main className={s.shell}>
    <a href="/dashboard">← Member dashboard</a>
    <h1>My Progress</h1>
    <section className={s.summary}>
      <div className={s.row}><h2>{prior?"Last week":"This week"} · {format(start)} – {format(end)}</h2>
        <button onClick={()=>setPrior(!prior)}>{prior?"This week":"Last week"}</button></div>
      <div className={s.stats}>
        <a href="#fitness"><strong>{workouts??(sessions===null?"—":"…")}</strong>Workouts</a>
        <a href="#budget"><strong>{budgetCovered?money(weekSpend||0):"—"}</strong>Spent</a>
        {data.life&&<a href="#life"><strong>{weekChecks}</strong>Habit check-ins</a>}
        {data.career&&<a href="#career"><strong>{weekJobs}</strong>Roles added</a>}
      </div>
      {workouts!==undefined&&<p>{workouts>=aim?"You reached your weekly workout target.":prior?"You logged "+workouts+" of "+aim+" workouts.":(aim-workouts)+" more to reach your weekly workout target."}</p>}
      {data.life&&<p>{activeDays ? "Habit check-ins on "+activeDays+" "+(activeDays===1?"day.":"days."):"No habit check-ins recorded for this week."} {weeklyMilestones>0&&("Goals reached: "+weeklyMilestones+".")}</p>}
      {data.career&&plan&&<p>Completed career tasks updated during this period: {planUpdates}.</p>}
      <div className={s.row}>
        {data.life&&<a href={"/life#"+(prior?"last-week":"weekly")}>Life report →</a>}
        {data.career&&<a href={"/career#"+(prior?"last-week":"weekly")}>Career report →</a>}
      </div>
      {!budgetCovered&&<small>Weekly spending needs a saved budget for each month in the week.</small>}
    </section>
    {feedback}
    <fieldset disabled={busy} className={s.grid}>
      <section id="fitness">
        <h2>Fitness</h2>
        {sessions?<><div className={s.row}><b>{workouts} of {aim} workouts</b><span>{streak(sessions,today,true)} week streak</span></div>
          <Meter value={pct(workouts||0,aim)} label="Weekly workout target"/>
          <div className={s.days}>{days.map(d=><span key={d} title={format(d)}>{["M","T","W","T","F","S","S"][days.indexOf(d)]}<b>{sessions.filter(day=>day===d).length||"·"}</b></span>)}</div>
          <small>Based on completion dates. One workout keeps a weekly streak going.</small></>:<p>{sessions===null?"Workout history unavailable.":"Reading workout history…"}</p>}
        <label className={s.row}>Weekly target<select value={aim} onChange={e=>save({kind:"target",key:"week",version:target?.version||0,score:Number(e.target.value)})}>{Array.from({length:14},(_,i)=><option key={i+1}>{i+1}</option>)}</select></label>
        <a href="/fitness/chat?view=workouts">Mark a workout complete →</a>
      </section>
      <section id="budget">
        <h2>Budgeting</h2>
        <p>Recorded spending by month</p>
        {months?keys.map(key=>{
          const m=months.find(m=>m.month===key);
          return <div key={key} className={s.trend}><div className={s.row}><span>{monthName(key)}</span><b>{m?money(m.spent):"No budget"}</b></div>
          {m&&<Meter label={monthName(key)} value={pct(m.spent,Math.max(1,...months.map(v=>v.spent)))}/>}</div>;
        }):<p>Budget unavailable.</p>}
        {current&&previous&&<p>{money(Math.abs(current.spent-previous.spent))} {current.spent>previous.spent?"more":current.spent===previous.spent?"difference":"less"} so far than last month’s total.</p>}
        {current&&<><h3>Category alerts</h3><small>At 80% of available funds, including rollover.</small>
        {current.alerts.length===0?<p>No categories flagged this month.</p>:current.alerts.map((a,i)=><p className={s.alert} key={i}>{a.name} · {a.spent>a.available?money(a.spent-a.available)+" over":money(a.available-a.spent)+" left"}</p>)}</>}
        <a href="/budgeting/launch?destination=tracker">My Budget →</a>
      </section>
      {data.life&&<section id="life">
        <h2>Life</h2>
        <h3>Daily habits</h3><small>Check off each habit you practiced today.</small>
        {habits.map(r=>{
          const dates=checks.filter(c=>c.item_key.startsWith(r.item_key+":")).map(c=>c.created_day);
          const done=dates.includes(today);
          return <div className={s.item} key={r.item_key}>
          <label><input type="checkbox" checked={done} onChange={()=>save({kind:"check",key:r.item_key,remove:done},done?"Check-in undone.":"Checked in for today.")}/>{r.label}</label>
          <div className={s.row}><small>{streak(dates,today)} day streak · {dates.filter(within).length} check-ins {prior?"last":"this"} week</small><button onClick={()=>remove(r)}>Remove</button></div></div>;
        })}
        <form onSubmit={async e=>{e.preventDefault();if(habit.trim()&&await save({kind:"habit",key:crypto.randomUUID(),label:habit}))setHabit("")}}>
          <input aria-label="New daily habit" placeholder="Read for 10 minutes" maxLength={100} value={habit} onChange={e=>setHabit(e.target.value)}/><button>Add habit</button>
        </form>
        <h3>Goal milestones</h3>
        {goals?.length?<><p>{goalPct}% average progress · {goals.filter(g=>progressFor(g.key)?.score===100).length} of {goals.length} reached</p>
        <Meter label="Average goal progress" value={goalPct}/>
        {goals.map(g=>{
          const row=progressFor(g.key);
          return <label className={s.item} key={g.key}>{g.text}
            <select aria-label={"Progress for "+g.text} value={row?.score||0} onChange={e=>{
              const score=Number(e.target.value);
              void save({kind:"goal",key:g.key,version:row?.version||0,score},score===100?"Goal reached!":score+"% milestone saved.");
            }}>{[0,25,50,75,100].map(n=><option key={n} value={n}>{n}%</option>)}</select></label>;
        })}</>:<p>{goals?"Save a goal with Life Coach to track milestones.":"Goals unavailable."}</p>}
        <a href="/life?goals=1">My Goals →</a>
      </section>}
      {data.career&&<section id="career">
        <h2>Career</h2>
        {plan?<><p>{completed} of {plan.length} plan items completed</p><Meter label="Career plan" value={pct(completed,plan.length)}/></>:<p>Career plan unavailable.</p>}
        <a href="/career#plan">My Career Plan →</a>
        <h3>Applications</h3>
        <form onSubmit={async e=>{e.preventDefault();if(job.trim()&&await save({kind:"application",key:crypto.randomUUID(),label:job}))setJob("")}}>
          <input aria-label="Role and employer" maxLength={100} placeholder="Role and employer" value={job} onChange={e=>setJob(e.target.value)}/><button>Add role</button>
        </form>
        {jobs.map(r=><div className={s.item} key={r.item_key}>
          <div className={s.row}><b>{r.label}</b><select aria-label={"Stage for "+r.label} value={r.score} onChange={e=>update(r,{score:Number(e.target.value)},"Application stage saved.")}>{stages.map((stage,i)=><option key={stage} value={i}>{stage}</option>)}</select></div>
          <details><summary>Interview checklist · {steps.filter((_,i)=>r.prep&(1<<i)).length}/{steps.length}</summary>
          {steps.map((title,i)=><label key={title}><input type="checkbox" checked={!!(r.prep&(1<<i))} onChange={()=>update(r,{prep:r.prep^(1<<i)})}/>{title}</label>)}</details>
          <button onClick={()=>remove(r)}>Remove</button>
        </div>)}
      </section>}
    </fieldset>
    <p>Weekly summaries update when you open this page. Current goals, streaks and check-ins use {zone().replaceAll("_"," ")}. Tracking uses no coaching messages.</p>
  </main>;
}
