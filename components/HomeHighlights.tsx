"use client";
import {useEffect,useState} from "react";
import {names,keys,type Card,type Coach} from "@/lib/daily";
import {destinations,prefix,visits,type Visit} from "@/lib/returnPaths";
import s from "./DailyPlan.module.css";

export default function HomeHighlights({memberId,cards,today}:{memberId:string,cards:Card[],today:string}){
 const root=prefix(memberId);
 const [recent,setRecent]=useState<Visit[]>([]);
 const [hidden,setHidden]=useState<Coach[]>([]);
 const [off,setOff]=useState(false),[weekly,setWeekly]=useState(false);
 const [warning,setWarning]=useState(false);
 useEffect(()=>{
  const sync=()=>{
   try{
    setRecent(visits(localStorage.getItem(root+"recent")));
    setHidden(keys.filter(k=>localStorage.getItem(root+"hide."+k)==="yes"));
    setOff(localStorage.getItem(root+"off")==="yes");
    setWeekly(localStorage.getItem(root+"weekly")==="yes");
   }catch{setWarning(true)}
  };
  sync();window.addEventListener("pageshow",sync);window.addEventListener("storage",sync);
  return ()=>{window.removeEventListener("pageshow",sync);window.removeEventListener("storage",sync)};
 },[root]);
 function flag(key:string,on:boolean){
  try{if(on)localStorage.setItem(root+key,"yes");else localStorage.removeItem(root+key)}
  catch{setWarning(true)}
 }
 function hide(coach:Coach,on:boolean){
  flag("hide."+coach,on);setHidden(h=>on?[...h,coach]:h.filter(k=>k!==coach));
 }
 const shown=recent.filter(v=>cards.some(c=>c.coach===destinations[v.key][0]&&!hidden.includes(c.coach)));
 const wins=cards.flatMap(c=>{
  const done=c.log.filter(x=>x.slot>=(c.weekStart||today)&&x.slot<=today&&x.details.done);
  const one=done.find(x=>x.details.step)?.details.step;
  const parts=[c.win,done.length?done.length+(done.length===1?" priority completed":" priorities completed"):""].filter(Boolean);
  return parts.length?[{coach:c.coach,parts,one}]:[];
 });
 return <>
 {!off&&shown.length>0&&<div className={s.resume}>
  <h2>Pick up where you left off</h2>
  <div className={s.entries}>{shown.map(({key})=>{
   const [coach,label,href]=destinations[key];
   return <div key={coach} className={s.entry}>
    <a href={href}><small>{names[coach]}</small>{label} →</a>
    <button className={s.hide} onClick={()=>hide(coach,true)} aria-label={"Dismiss "+names[coach]+" shortcut"}>Hide</button>
   </div>
  })}</div>
 </div>}
 {weekly&&<section className={s.review}>
  <h3>This week’s wins</h3>
  {wins.map(w=><div key={w.coach} className={s.result}><strong>{names[w.coach]}</strong> · {w.parts.join(" · ")}{w.one&&<small>{w.one}</small>}</div>)}
  {!wins.length&&<p>Completed priorities and recorded activities will appear here.</p>}
  <small>Since Monday · visible coaches only. Based on saved activity, including up to 15 recent workout sessions and this month’s budget.</small>
 </section>}
 <details className={s.settings}>
  <summary>Customize Home</summary>
  <small>These settings apply to this account on this device.</small>
  <label><input type="checkbox" checked={weekly} onChange={()=>{flag("weekly",!weekly);setWeekly(!weekly)}}/> Show this week’s wins</label>
  <label><input type="checkbox" checked={!off} onChange={()=>{
    flag("off",!off);setOff(!off);if(!off){flag("recent",false);setRecent([])}
  }}/> Remember recent coach and tool shortcuts for 30 days</label>
  <small>Turning this off clears shortcuts. They reopen a section without saving chat text or form entries here.</small>
  {!off&&hidden.map(k=><button key={k} onClick={()=>hide(k,false)}>Restore {names[k]} shortcut</button>)}
  {warning&&<small role="status">This browser may not keep your Home settings.</small>}
 </details>
 </>;
}
