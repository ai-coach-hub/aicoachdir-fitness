"use client";

import { useEffect, useState } from "react";
import type { freeTools } from "@/lib/freeTools";
import s from "./tools.module.css";

const workout = ["Exercises", "Sets per exercise", "Seconds per set", "Rest between sets (sec)", "Between exercises (sec)", "Warm-up (min)", "Cooldown (min)"];
const budget = ["Monthly take-home pay", "Housing & utilities", "Groceries & dining", "Transportation", "Insurance & health", "Debt payments", "Savings", "Other expenses"];
const usd = new Intl.NumberFormat("en-US", {style:"currency",currency:"USD"});
function duration(n: number) {
  return [Math.floor(n/3600) + " hr", Math.floor(n/60)%60 + " min", n%60 + " sec"]
    .filter(x => !x.startsWith("0 ")).join(" ") || "0 sec";
}
function Calculator({money}: {money:boolean}) {
  const labels = money ? budget : workout;
  const initial = money ? budget.map(() => "") : ["5","3","40","60","90","5","5"];
  const [inputs,set] = useState(initial);
  const values = inputs.map((v,i) => {
    if (money) {
      if (!v && i > 0) return 0;
      if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{0,2})?$|^\.\d{1,2}$/.test(v)) return NaN;
      const n = Number(v.replace(/,/g,""));
      return n < 1e9 ? Math.round(n*100) : NaN;
    }
    return /^\d+$/.test(v) && +v >= (i<3 ? 1 : 0) && +v <= (i<2 ? 100 : 3600) ? +v : NaN;
  });
  const bad = values.findIndex(Number.isNaN);
  const [count,sets,seconds,rest,change,warm,cool] = values;
  const active = count*sets*seconds;
  const breaks = count*(sets-1)*rest + (count-1)*change;
  const allocated = values.slice(1).reduce((a,b) => a+b,0);
  const left = values[0]-allocated;
  return <>
    <p>{money ? "Enter monthly amounts in US dollars. Blank expenses count as zero. Figures stay on this page and clear when you reload." : "Use the same number of sets for each exercise. Between exercises, the transition replaces the rest after the last set."}</p>
    <div className={s.grid}>{labels.map((label,i) =>
      <label key={label}>{label}
        <input type="text" inputMode={money?"decimal":"numeric"} autoComplete="off"
          value={inputs[i]} placeholder={money?"0.00":""}
          aria-invalid={Number.isNaN(values[i]) && !!inputs[i]}
          onChange={e=>set(inputs.map((v,j)=>i===j?e.target.value.trim():v))}/>
      </label>)}</div>
    <div className={s.result} role="status" aria-atomic="true">
      {bad>=0 ? (money && !inputs[0] ? "Enter your take-home pay to see the balance." :
        labels[bad] + (money ? " needs a nonnegative amount under $1 billion with up to two decimal places." :
        " needs a whole number from " + (bad<3?1:0) + " to " + (bad<2?100:3600) + "."))
      : money ? <>
        <strong>{left<0?"Over budget":left===0?"Balanced":"Left to allocate"} · {usd.format(Math.abs(left)/100)}</strong>
        <p>Expenses {usd.format((allocated-values[6])/100)} · Savings {usd.format(values[6]/100)} · Total planned {usd.format(allocated/100)}</p>
      </> : <>
        <strong>{duration(active+breaks+60*(warm+cool))} total</strong>
        <p>Work {duration(active)} · Rest and transitions {duration(breaks)} · Warm-up and cooldown {duration(60*(warm+cool))}</p>
      </>}
    </div>
    <button className="secondary-button" onClick={()=>set(initial)}>{money?"Clear amounts":"Restore example"}</button>
  </>;
}

const key = "aicoach.public.habit.v1";
type RecordData = {name:string; dates:string[]};
const empty: RecordData = {name:"",dates:[]};
function dayKey(d:Date) {
  return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");
}
function Habit() {
  const [record,setRecord] = useState(empty);
  const [today,setToday] = useState<Date>();
  const [weeks,setWeeks] = useState(0);
  const [save,setSave] = useState(false);
  const [error,setError] = useState("");
  useEffect(()=>{
    const update=()=>setToday(new Date());
    update();
    const timer=setInterval(update,60000);
    window.addEventListener("focus",update);
    try {
      const raw=localStorage.getItem(key);
      if(raw){
        const data=JSON.parse(raw);
        if(typeof data?.name==="string" && Array.isArray(data.dates) && data.dates.every((d:unknown)=>typeof d==="string")){
          setRecord(data);
          setSave(true);
        }
      }
    } catch {setError("Browser storage unavailable. You can still track this visit.")}
    return ()=>{clearInterval(timer);window.removeEventListener("focus",update)};
  },[]);
  function change(next:RecordData,persist=save){
    setRecord(next);
    try {
      if(persist) localStorage.setItem(key,JSON.stringify(next));
      else if(save) localStorage.removeItem(key);
      setSave(persist);
      setError("");
    } catch {setError("Could not update browser storage. Any earlier copy may remain.")}
  }
  if(!today) return <p>Loading your week…</p>;
  const days=Array.from({length:7},(_,i)=>new Date(today.getFullYear(),today.getMonth(),today.getDate()-weeks*7-6+i,12));
  const done=days.filter(d=>record.dates.includes(dayKey(d))).length;
  return <>
    <label>My daily habit<input value={record.name} autoComplete="off" maxLength={100} placeholder="Read for ten minutes"
      onChange={e=>change({...record,name:e.target.value})}/></label>
    <p>Editing the name keeps your history. Clear the tracker to start a different habit.</p>
    <div className={s.actions}>
      <button className="secondary-button" onClick={()=>setWeeks(weeks+1)}>Earlier week</button>
      <button className="secondary-button" disabled={!weeks} onClick={()=>setWeeks(weeks-1)}>Later week</button>
    </div>
    <div className={s.result} role="status"><strong>{done} of 7 days</strong></div>
    {days.map(d=>{
      const id=dayKey(d), checked=record.dates.includes(id);
      return <label className={s.day} key={id}>
        <input type="checkbox" checked={checked} onChange={()=>change({...record,dates:checked?record.dates.filter(x=>x!==id):[...record.dates,id]})}/>
        {d.toLocaleDateString("en-US",{weekday:"short",month:"short",day:"numeric",year:"numeric"})}{id===dayKey(today)?" · Today":""}
      </label>;
    })}
    <label className={s.day}><input type="checkbox" checked={save} onChange={e=>change(record,e.target.checked)}/>Remember on this browser</label>
    <p>Anyone using this browser can see a saved habit. Leave this off on shared devices. Turning it off removes the saved copy.</p>
    {error && <p role="alert">{error}</p>}
    <button className="secondary-button" onClick={()=>{
      if(window.confirm("Clear your habit and all recorded days from this browser?")){change(empty,false);setWeeks(0)}
    }}>Clear tracker</button>
  </>;
}

const questions = [
  ["Getting started","What drew you to this position?","Which responsibility would you like to take on first?"],
  ["Getting started","Walk me through the experience that prepared you for this role.","What did you learn that surprised you?"],
  ["Getting started","What would you like to learn in your first month?","Who would you ask for help and why?"],
  ["Getting started","What strength would your last team say you bring?","When did that strength change an outcome?"],
  ["Teamwork","Tell me about a disagreement with a teammate.","What did you change after hearing their perspective?"],
  ["Teamwork","Describe a time you helped someone learn a new skill.","How did you check their understanding?"],
  ["Teamwork","When did you have to deliver difficult feedback?","What happened the next time you worked together?"],
  ["Teamwork","Tell me about a project where responsibilities were unclear.","How did you decide who owned each decision?"],
  ["Leadership","How have you earned trust on a new team?","What was the first sign that it worked?"],
  ["Leadership","Describe a time you had to change direction halfway through a project.","How did you explain the change to the people affected?"],
  ["Leadership","Tell me about a task you delegated.","How did you balance giving support with allowing independence?"],
  ["Leadership","How did you handle a decision your team disliked?","What would you do differently today?"],
  ["Problem solving","Tell me about a deadline you nearly missed.","What did you decide to postpone?"],
  ["Problem solving","Describe a mistake you caught after delivering work.","How did you prevent a repeat?"],
  ["Problem solving","When did you make a decision with incomplete information?","What evidence would have changed your mind?"],
  ["Problem solving","How have you improved a process with limited resources?","How did you measure the difference?"],
];
const topics=["All topics",...new Set(questions.map(q=>q[0]))];
function Interview(){
  const [topic,setTopic]=useState(topics[0]);
  const [current,setCurrent]=useState<string[]>();
  const [used,setUsed]=useState<string[][]>([]);
  const [show,setShow]=useState(false);
  function draw(category:string,reset=false){
    const pool=questions.filter(q=>category===topics[0]||q[0]===category);
    const past=reset?[]:used;
    const remaining=pool.filter(q=>!past.includes(q));
    const choices=remaining.length?remaining:pool.filter(q=>q!==current);
    const next=choices[Math.floor(Math.random()*choices.length)];
    setCurrent(next);
    setUsed(remaining.length?[...past,next]:[next]);
    setShow(false);
  }
  return <>
    <label>Interview topic<select value={topic} onChange={e=>{setTopic(e.target.value);draw(e.target.value,true)}}>
      {topics.map(t=><option key={t}>{t}</option>)}
    </select></label>
    <div className={s.result} aria-live="polite">
      {current && <><p className="eyebrow">{current[0]}</p><strong>{current[1]}</strong>
        {show && <p>Follow-up · {current[2]}</p>}</>}
    </div>
    <div className={s.actions}>
      <button className={"primary-button "+s.next} onClick={()=>draw(topic)}>{current?"Next question":"Get a question"}</button>
      {current && <button className="secondary-button" aria-expanded={show} onClick={()=>setShow(!show)}>{show?"Hide follow-up":"Show follow-up"}</button>}
    </div>
    <p>Practice out loud. Give a concrete example, describe what you did and explain the result. Nothing is recorded.</p>
  </>;
}

export default function Tools({slug}:{slug:typeof freeTools[number]["slug"]}){
  switch(slug){
    case "workout-duration-calculator": return <Calculator money={false}/>;
    case "monthly-budget-calculator": return <Calculator money/>;
    case "habit-tracker": return <Habit/>;
    case "interview-question-generator": return <Interview/>;
  }
}
