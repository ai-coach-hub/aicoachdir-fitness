"use client";
import {useRef,useState} from "react";
import s from "./start.module.css";

const choices=[
  {key:"fitness",name:"Fitness",prompt:"Build a workout routine",example:"Walk for 20 minutes after dinner",path:"/fitness/chat?view=workouts",action:"Review my workouts"},
  {key:"budget",name:"Budgeting",prompt:"Plan my spending",example:"Review groceries each Friday",path:"/budgeting/launch?destination=tracker",action:"Open my budget"},
  {key:"life",name:"Life",prompt:"Build a habit",example:"Read before bed",path:"/life?goals=1",action:"Review my goals"},
  {key:"career",name:"Career",prompt:"Prepare for my next role",example:"Practice two interview questions",path:"/career#plan",action:"Open my career plan"}
];
export type Plan={focus:string;goal:string;pace:number};
export default function StartPlan({initial,fresh,life,career,memberId}:{memberId:string;initial:Plan|null;fresh:boolean;life:boolean;career:boolean}){
  const available=choices.filter(c=>c.key==="career"?career:c.key==="life"?life:true);
  const [plan,setPlan]=useState(initial);
  const [editing,setEditing]=useState(!initial&&fresh);
  const [focus,setFocus]=useState(initial?.focus||"");
  const [goal,setGoal]=useState(initial?.goal||"");
  const [pace,setPace]=useState(initial?.pace||3);
  const saving=useRef(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState(false);
  const selected=available.find(c=>c.key===focus);
  const current=available.find(c=>c.key===plan?.focus);
  function edit(){
    setFocus(current?.key||"");setGoal(plan?.goal||"");setPace(plan?.pace||3);
    setEditing(true);setError(false);
  }
  async function save(skip=false){
    if(saving.current||busy||(!skip&&!selected))return;
    saving.current=true;
    const next=skip?{focus:"skip",goal:"",pace:3}:{focus,goal:goal.trim(),pace};
    setBusy(true);setError(false);
    try{
      const res=await fetch("/api/onboarding",{method:"POST",headers:{"content-type":"application/json","X-Daily-Member":memberId},signal:AbortSignal.timeout?.(20000),body:JSON.stringify(next)});
      if(res.status!==204)throw Error();
      setPlan(next);setEditing(false);
    }catch{setError(true)}finally{saving.current=false;setBusy(false)}
  }
  if(!editing&&(!plan||!current))return <button className={s.open} onClick={edit}>Set up my coaching plan →</button>;
  return <section className={s.card}>
    {editing?<form onSubmit={e=>{e.preventDefault();void save()}}>
      <h2>Where would you like to start?</h2>
      <p>Choose one starting point. Use the example or add your own goal.</p>
      <div className={s.choices}>{available.map(c=><button type="button" disabled={busy} key={c.key}
        aria-pressed={focus===c.key} onClick={()=>{if(c.key!==focus){setGoal("");setFocus(c.key)}}}><b>{c.name}</b>{c.prompt}</button>)}</div>
      {selected&&<>
        <button type="button" disabled={busy} onClick={()=>setGoal(selected.example)}>Use example · {selected.example}</button>
        <label>My first goal (optional)
          <input disabled={busy} value={goal} placeholder={selected.example} maxLength={180} onChange={e=>setGoal(e.target.value)}/>
        </label>
        <label>How often will you work on it?
          <select disabled={busy} value={pace} onChange={e=>setPace(Number(e.target.value))}>
            {[1,2,3,4,5,6,7].map(n=><option key={n} value={n}>{n===1?"Once a week":n===7?"Every day":n+" days a week"}</option>)}
          </select>
        </label>
        <p>This saves a dashboard goal. It won’t send a chat message or turn on reminders.</p>
      </>}
      <div className={s.actions}>
        {selected&&!busy&&<a href={selected.path}>Open {selected.name} tools without saving →</a>}
        <button disabled={busy||!selected} type="submit">{busy?"Saving…":"Save my plan"}</button>
        <button disabled={busy} type="button" onClick={()=>plan?setEditing(false):void save(true)}>{plan?"Cancel":"Skip for now"}</button>
        {current&&<button type="button" disabled={busy} onClick={()=>{if(window.confirm("Clear this dashboard goal and weekly plan?"))void save(true)}}>Clear plan</button>}
      </div>
      {error&&<p role="alert">Couldn’t save your plan. Please try again.</p>}
    </form>:plan&&current&&<>
      <small>{current.name} · {plan.pace===1?"Once a week":plan.pace===7?"Every day":plan.pace+" days a week"}</small>
      <h2>{plan.goal||current.prompt}</h2>
      <div className={s.actions}><a href={current.path}>{current.action} →</a>
        <button onClick={edit}>Edit plan</button></div>
    </>}
  </section>
}
