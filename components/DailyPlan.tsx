"use client";
import {useEffect,useState,useRef} from "react";
import {names,keys,choices,styleOptions,barriers,recovery,energy,moods,type Card,type Check,type Coach} from "@/lib/daily";
import s from "./DailyPlan.module.css";

const zone=()=>Intl.DateTimeFormat().resolvedOptions().timeZone||"UTC";
async function api(body?:object){
 const res=await fetch("/api/daily",{method:body?"POST":"GET",cache:"no-store",headers:{"Content-Type":"application/json","X-Progress-Zone":zone()},body:JSON.stringify(body)});
 if(!res.ok)throw Error(res.status===409?"The day or saved details changed. Refresh to see the latest version.":"Unable to confirm the update. Check your connection and refresh.");
 return await res.json();
}
const option=(title:string,name:string,list:string[],initial?:string)=><label>{title}<select name={name} defaultValue={initial||list[0]}>{list.map(a=><option key={a} value={a}>{a||"Skip"}</option>)}</select></label>;
const prompts:Record<Coach,string>={fitness:"Equipment, schedule or movement limits",budget:"Pay cycle or spending priorities",life:"Routine, timing or preferred support",career:"Target role, strengths or constraints"};
export default function DailyPlan(){
 const [data,setData]=useState<{today:string,cards:Card[]}>(),[issue,setIssue]=useState(""),[busy,setBusy]=useState(""),[message,setMessage]=useState("");
 const [notice,setNotice]=useState("");
 const lock=useRef(false);
 async function load(){
  const result=await api();
  setData(result);setIssue("");
 }
 useEffect(()=>{
  let live=true;
  api().then(d=>{if(!live)return;setData(d);
   requestAnimationFrame(()=>{if(keys.some(k=>location.hash==="#daily-"+k)){
    const node=document.getElementById(location.hash.slice(1));
    if(node?.closest("details"))node.closest("details")!.open=true;
    node?.querySelector("details[data-profile]")?.setAttribute("open","");
    node?.scrollIntoView({block:"start"});
   }});
  }).catch(()=>{if(live)setIssue("Today’s plan is unavailable. Your other tools are still available.")});
  return ()=>{live=false};
 },[]);
 async function save(coach:Coach,slot:string,version:number,details:object,remove=false){
  if(lock.current)return;
  lock.current=true;setBusy(coach);setNotice("");setMessage("");setIssue("");
  try{await api({coach,slot,version,details,remove});await load();setMessage(coach);
   if(slot==="visibility")setNotice(names[coach]+(("hidden" in details&&details.hidden)?" hidden from today’s priorities until you restore it.":" restored."));}
  catch(e){setIssue(e instanceof Error?e.message:"Could not save.");setMessage(coach)}
  finally{lock.current=false;setBusy("")}
 }
 const feedback=<div role="alert">{issue} <button type="button" onClick={()=>location.reload()}>Refresh</button></div>;
 if(!data)return <section className={s.wrap}>{issue?feedback:<small>Preparing today’s priorities…</small>}</section>;
 const {today,cards}=data;
 const hidden=cards.filter(c=>c.hidden),visible=cards.filter(c=>!c.hidden);
 const toggle=(card:Card)=>void save(card.coach,"visibility",card.visibilityVersion,{hidden:!card.hidden});
 return <section className={s.wrap} aria-label="Daily priorities">
  <div className={s.row}><h2>Today’s priorities</h2><small>{new Date(today+"T12:00:00Z").toLocaleDateString("en-US",{weekday:"long",month:"long",day:"numeric",timeZone:"UTC"})}</small></div>
  {visible.length>0&&<small>Skip for today or hide a card until you restore it. Neither changes your coaching access or reminders.</small>}
  {notice&&<small role="status">{notice}</small>}
  {hidden.length>0&&<details className={s.hiddenList}>
   <summary>Hidden priorities ({hidden.length})</summary>
   {hidden.map(card=><div key={card.coach} className={s.row} id={"daily-"+card.coach}>
    <span>{names[card.coach]}</span>
    <button type="button" disabled={!!busy} onClick={()=>toggle(card)}>{busy===card.coach?"Restoring…":"Restore "+names[card.coach]}</button>
   </div>)}
   <small>Restore a card to see its suggestions and edit preferences.</small>
  </details>}
  {issue&&hidden.some(c=>c.coach===message)&&feedback}
  <div className={s.grid}>{visible.map(card=>{
   const {coach,profile,log,stat,title,action,href,notes}=card;
   const p=profile?.details,r=log.find(x=>x.slot===today),v=r?.details;
   const blank:Check={done:false,step:"",barrier:"None",energy:"",mood:"",recovery:"",evening:""};
   const update=(patch:Partial<Check>)=>save(coach,today,r?.version||0,{...blank,...v,...patch});
   const skipped=v?.step==="Skip today";
   return <article className={s.tile} id={"daily-"+coach} key={coach} aria-busy={busy===coach}>
    <div className={s.row}><h3>{names[coach]}</h3><button type="button" className={s.hide} aria-label={"Hide "+names[coach]+" priority"} disabled={!!busy} onClick={()=>toggle(card)}>Hide</button></div>
    <a href={href}>{action} →</a>
    <small>{stat}</small>
    {p&&<small>Goal · {p.goal||p.focus}</small>}
    <p><strong>{v?.done?"✓ ":""}{v?.step||title}</strong></p>
    {!skipped&&<div className={s.row}>
     {!v?.step&&!v?.done&&<button data-accept disabled={!!busy} onClick={()=>void update({step:title.slice(0,180)})}>Use this step</button>}
     <button disabled={!!busy} onClick={()=>void update({done:!v?.done,step:v?.step||title.slice(0,180)})}>{v?.done?"Undo completion":"Mark done"}</button>
     {!v?.step&&!v?.done&&<button disabled={!!busy} onClick={()=>void update({step:"Skip today"})}>Skip today</button>}
    </div>}
    {skipped&&<button disabled={!!busy} onClick={()=>void update({step:""})}>Show suggestion</button>}
    {v?.step&&v.step!==title&&!skipped&&!v.done&&<small>Current suggestion · {title}</small>}
    {notes.map(n=><small key={n}>{n}</small>)}
    <details><summary>{coach==="life"?"Morning & evening check-in":coach==="fitness"?"Check recovery & edit step":"Check in & edit step"}</summary>
     <form key={today+(r?.version||0)} onSubmit={e=>{
      e.preventDefault();const f=new FormData(e.currentTarget);
      const value=(key:string)=>String(f.get(key)||"").trim();
      void update({step:value("step"),barrier:value("barrier"),energy:value("energy"),mood:value("mood"),evening:value("evening"),recovery:value("recovery")});
     }}>
      {coach==="fitness"&&option("How do you feel?","recovery",["",...recovery],v?.recovery)}
      {coach==="life"&&<>{option("Mood","mood",["",...moods],v?.mood)}{option("Energy","energy",["",...energy],v?.energy)}</>}
      <label>{coach==="life"?"Morning intention":"My step"}<input name="step" maxLength={180} placeholder="Leave blank for suggestions" defaultValue={skipped?"":v?.step}/></label>
      {option("What got in the way?","barrier",barriers,v?.barrier)}
      {coach==="life"&&<label>Evening · one step for tomorrow<input name="evening" maxLength={160} defaultValue={v?.evening}/></label>}
      <div className={s.row}><button type="submit" disabled={!!busy}>Save check-in</button>
       {r&&<button type="button" disabled={!!busy} onClick={()=>{if(confirm("Clear this coach’s priority and check-in for today?"))void save(coach,today,r.version,{},true)}}>Clear today</button>}</div>
     </form>
     {log.slice(0,7).map(x=><small key={x.slot}>{x.slot} · {[x.details.done?"Done":"Checked in",x.details.step,x.details.recovery,x.details.mood,x.details.energy,x.details.barrier==="None"?"":x.details.barrier,x.details.evening].filter(Boolean).join(" · ")}</small>)}
    </details>
    <details data-profile><summary>{p?"Edit ":"Set "}{names[coach]} preferences</summary>
     <form key={profile?.version||0} onSubmit={e=>{
      e.preventDefault();const f=new FormData(e.currentTarget);
      void save(coach,"profile",card.visibilityVersion,{focus:f.get("focus"),style:f.get("style"),pace:Number(f.get("pace")),goal:String(f.get("goal")).trim(),limits:String(f.get("limits")).trim(),share:f.has("share")});
     }}>
      {option("Focus","focus",choices[coach],p?.focus)}
      <label>Specific goal<input name="goal" maxLength={120} defaultValue={p?.goal}/></label>
      <label>{prompts[coach]}<input name="limits" maxLength={150} defaultValue={p?.limits}/></label>
      {option("Coaching style","style",styleOptions,p?.style)}
      {option("Priority days per week","pace",["1","2","3","4","5","6","7"],String(p?.pace||3))}
      <label><input type="checkbox" name="share" defaultChecked={p?.share}/> Use these preferences{coach!=="budget"?" and recent check-in signals":""} in future {names[coach]} AI requests.</label>
      <small>Only this coach receives them when you send a message. Keep private identifiers out. Clearing stops future inclusion and leaves prior conversations unchanged.</small>
      <div className={s.row}><button disabled={!!busy} type="submit">Save preferences</button>
       {p&&<button disabled={!!busy} type="button" onClick={()=>{if(confirm("Clear saved "+names[coach]+" preferences?"))void save(coach,"profile",profile!.version,{},true)}}>Clear preferences</button>}</div>
     </form>
    </details>
    {message===coach&&issue?feedback:<small role="status">{busy===coach?"Saving…":message===coach?"Saved":""}</small>}
   </article>
  })}</div>
 </section>
}
