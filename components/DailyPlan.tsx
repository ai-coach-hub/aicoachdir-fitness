"use client";
import {useEffect,useState,useRef} from "react";
import {names,keys,periods,suggestion,smallStep,supportOptions,events,connected,choices,styleOptions,barriers,recovery,energy,moods,type Card,type Check,type Coach} from "@/lib/daily";
import HomeHighlights from "./HomeHighlights";
import s from "./DailyPlan.module.css";

const zone=()=>Intl.DateTimeFormat().resolvedOptions().timeZone||"UTC";
async function api(memberId:string,body?:object){
 const request=()=>fetch("/api/daily",{method:body?"POST":"GET",cache:"no-store",signal:typeof AbortSignal.timeout==='function'?AbortSignal.timeout(20000):undefined,headers:{"Content-Type":"application/json","X-Progress-Zone":zone(),"X-Daily-Member":memberId},body:JSON.stringify(body)});
 let res=await request();
 if(!body&&res.status===401){
  await new Promise(resolve=>setTimeout(resolve,600));
  res=await request();
 }
 if(!res.ok)throw Error(res.status===409?"The day or saved details changed. Refresh to see the latest version.":"Unable to confirm the update. Check your connection and refresh.");
 return await res.json();
}
const option=(title:string,name:string,list:string[],initial?:string)=><label>{title}<select name={name} defaultValue={initial||list[0]}>{list.map(a=><option key={a} value={a}>{a||"Skip"}</option>)}</select></label>;
const prompts:Record<Coach,string>={fitness:"Equipment, schedule or movement limits",budget:"Pay cycle or spending priorities",life:"Routine, timing or preferred support",career:"Target role, strengths or constraints"};
export default function DailyPlan({memberId}:{memberId:string}){
 const [data,setData]=useState<{today:string,cards:Card[],now:number}>(),[issue,setIssue]=useState(""),[busy,setBusy]=useState(""),[message,setMessage]=useState("");
 const [notice,setNotice]=useState("");
 const [period,setPeriod]=useState(1);
 const lock=useRef(false);
 const dirty=useRef(false);
 async function load(){
  const result=await api(memberId);
  setData(result);setIssue("");
 }
 useEffect(()=>{
  let live=true;
  api(memberId).then(d=>{if(!live)return;setData(d);
   requestAnimationFrame(()=>{if(keys.some(k=>location.hash==="#daily-"+k)){
    const node=document.getElementById(location.hash.slice(1));
    if(node?.closest("details"))node.closest("details")!.open=true;
    node?.querySelector("details[data-more]")?.setAttribute("open","");
    node?.querySelector("details[data-profile]")?.setAttribute("open","");
    node?.scrollIntoView({block:"start"});
   }});
  }).catch(()=>{if(live)setIssue("Today’s plan is unavailable. Your other tools are still available.")});
  return ()=>{live=false};
 },[memberId]);
 useEffect(()=>{
  if(!data)return;
  let live=true;
  const check=(resume?:Event)=>{
   if(!live||lock.current||document.visibilityState!=="visible")return;
   const now=new Date();
   const local=[now.getFullYear(),String(now.getMonth()+1).padStart(2,"0"),String(now.getDate()).padStart(2,"0")].join("-");
   const expired=data.cards.some(c=>{const t=c.profile?.details.link?.expires;return t&&t>data.now&&t<=Date.now()});
   if(local!==data.today||expired||(resume&&!dirty.current&&Date.now()-data.now>300000)){
    if(dirty.current){setMessage("");setIssue("The day or shared updates changed. Refresh before saving.");return}
    api(memberId).then(d=>{if(live&&!lock.current&&!dirty.current)setData(d)}).catch(()=>{if(live)setIssue("Refresh to get the latest priorities.")});
   }
  };
  const timer=setInterval(()=>check(),60000);
  document.addEventListener("visibilitychange",check);
  return ()=>{live=false;clearInterval(timer);document.removeEventListener("visibilitychange",check)};
 },[data,memberId]);
 async function save(coach:Coach,slot:string,version:number,details:object,remove=false){
  if(lock.current)return;
  lock.current=true;setBusy(coach);setNotice("");setMessage("");setIssue("");
  try{
   await api(memberId,{coach,slot,version,details,remove});
   try{await load()}catch{throw Error("Saved. Refresh to see your changes before making another edit.")}
   dirty.current=false;setMessage(coach);
   if(slot==="visibility")setNotice(names[coach]+(("hidden" in details&&details.hidden)?" hidden from today’s priorities until you restore it.":" restored."));}
  catch(e){setIssue(e instanceof Error&&e.name==="TimeoutError"?"The connection timed out. Refresh to check whether it saved.":e instanceof Error?e.message:"Could not save.");setMessage(coach)}
  finally{lock.current=false;setBusy("")}
 }
 const feedback=<div role="alert">{issue} <button type="button" onClick={()=>location.reload()}>Refresh</button></div>;
 if(!data)return <section className={s.wrap}>{issue?feedback:<small>Preparing today’s priorities…</small>}</section>;
 const {today,cards}=data;
 const hidden=cards.filter(c=>c.hidden),visible=cards.filter(c=>!c.hidden);
 const toggle=(card:Card)=>void save(card.coach,"visibility",card.visibilityVersion,{hidden:!card.hidden});
 return <section className={s.wrap} aria-label="Daily priorities" onChange={()=>{dirty.current=true}}>
  <HomeHighlights memberId={memberId} cards={visible} today={today}/>
  <div className={s.row}><h2>Today’s priorities</h2><small>{new Date(today+"T12:00:00Z").toLocaleDateString("en-US",{weekday:"long",month:"long",day:"numeric",timeZone:"UTC"})}</small></div>
  {visible.length>0&&<small>Pick what fits. Done, skip or tomorrow quiets that coach’s reminder for today. Hiding only changes this page.</small>}
  {visible.length>0&&<details className={s.review}>
   <summary>Progress review · {visible.every(c=>c.reviews)?visible.reduce((n,c)=>n+(c.reviews?.[1]?.done||0),0)+" completed this week":"Choose a period"}</summary>
   <div className={s.range}>{periods.map((name,i)=><button key={name} aria-pressed={period===i} onClick={()=>setPeriod(i)}>{name}</button>)}</div>
   <small>Through today, starting {visible[0]?.reviews?.[period]?.start||today}. Counts chosen priorities only. Skips and moves to tomorrow stay out of the totals.</small>
   {visible.map(c=>{
    const r=c.reviews?.[period];
    const wins=c.log.filter(x=>r&&x.slot>=r.start&&x.details.done&&x.details.step);
    return <div className={s.result} key={c.coach}>
     <div className={s.row}><strong>{names[c.coach]}</strong><span>{!r?"Review unavailable":r.planned?r.done+" of "+r.planned+" completed":"No priorities chosen"}</span></div>
     {r&&r.planned>0&&<progress value={r.done} max={r.planned} aria-label={names[c.coach]+" completed priorities"}/>}
     {!!r?.previousPlanned&&<small>Previous {period===0?"day":periods[period].toLowerCase()} · {r.previous} of {r.previousPlanned} completed</small>}
     {wins[0]&&<small>Recent win · {wins[0].details.step}</small>}
     <a href={"#daily-"+c.coach}>Review {names[c.coach]} step</a>
    </div>
   })}
   <small>{["What made today work?","Which step is worth repeating next week?","Which routine fits your actual schedule?","Does your goal still fit the next three months?","Which change do you want to carry forward?"][period]}</small>
   <a href="/progress">View activity and results</a>
  </details>}
  {issue&&!message&&feedback}
  {notice&&<small role="status">{notice}</small>}
  {hidden.length>0&&<details className={s.hiddenList}>
   <summary>Hidden priorities ({hidden.length})</summary>
   {hidden.map(card=><div key={card.coach} className={s.row} id={"daily-"+card.coach}>
    <span>{names[card.coach]}</span>
    {card.profile?.details.link&&card.profile.details.link.expires>data.now&&<button disabled={!!busy} onClick={()=>void save(card.coach,"link",card.visibilityVersion,{},true)}>Stop sharing {card.profile.details.link.event}</button>}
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
   const quiet=p?.support==="On my own";
   const proposed=suggestion(card,today),step=(v?.step||proposed).slice(0,180);
   const ideas=connected(cards,coach,Math.max(data.now,Date.now()));
   const link=p?.link;
   const paused=skipped||v?.tomorrow||v?.done;
   const mini=smallStep(card,today).slice(0,180);
   const activeLink=link&&link.expires>data.now?link:null;
   return <article className={s.tile} id={"daily-"+coach} key={coach} aria-busy={busy===coach}>
    <div className={s.row}><h3>{names[coach]}</h3><button type="button" className={s.hide} aria-label={"Hide "+names[coach]+" priority"} disabled={!!busy} onClick={()=>toggle(card)}>Hide</button></div>
    <a href={href}>{action} →</a>
    <small>{stat}</small>
    {p&&<small>Goal · {p.goal||p.focus}</small>}
    {!paused&&card.upcoming&&<small>Coming up · {card.upcoming}</small>}
    <p><strong>{v?.tomorrow?"Tomorrow · ":v?.done?"✓ ":""}{skipped?"Paused for today":step||"Choose your own step in check-in."}</strong></p>
    {!paused&&!quiet&&p?.support==="Clear commitments"&&<small>Choose when you’ll do it. Check back to mark it done or adjust.</small>}
    {!paused&&step&&step!==title&&!v?.step&&!quiet&&<small>Another option · {title}</small>}
    {!skipped&&!v?.tomorrow&&<div className={s.row}>
     {!v?.step&&!v?.done&&step&&<button data-accept disabled={!!busy} onClick={()=>void update({step})}>Use this step</button>}
     {(step||v?.done)&&<button disabled={!!busy} onClick={()=>void update({done:!v?.done,step})}>{v?.done?"Undo completion":"Mark done"}</button>}
     {!v?.done&&!quiet&&step!==mini&&<button disabled={!!busy} onClick={()=>void update({step:mini})}>Smaller step</button>}
     {!v?.done&&step&&<button disabled={!!busy} onClick={()=>void update({step,tomorrow:true})}>Tomorrow</button>}
     {!v?.done&&<button disabled={!!busy} onClick={()=>void update({step:"Skip today"})}>Skip today</button>}
    </div>}
    {v?.tomorrow&&<button disabled={!!busy} onClick={()=>void update({tomorrow:false})}>Move back to today</button>}
    {skipped&&<button disabled={!!busy} onClick={()=>void update({step:""})}>Show suggestion</button>}
    {!paused&&!quiet&&!(coach==="fitness"&&v?.recovery&&v.recovery!=="Ready")&&ideas.map(x=><div key={x.source}><small>{names[x.source]} · {x.event} · {x.idea}</small>{step!==x.idea&&<button disabled={!!busy} onClick={()=>void update({step:x.idea})}>Use this idea</button>}</div>)}
    {!paused&&!quiet&&notes.map(n=><small key={n}>{n}</small>)}
    <details data-more><summary>Check-in & settings</summary>
    <details><summary>{coach==="life"?"Morning & evening check-in":coach==="fitness"?"Check recovery & edit step":"Check in & edit step"}</summary>
     <form key={today+(r?.version||0)} onSubmit={e=>{
      e.preventDefault();const f=new FormData(e.currentTarget);
      const value=(key:string)=>String(f.get(key)||"").trim();
      void update({step:value("step"),tomorrow:false,done:v?.done&&value("step")===v.step||false,barrier:value("barrier"),energy:value("energy"),mood:value("mood"),evening:value("evening"),recovery:value("recovery")});
     }}>
      {coach==="fitness"&&option("How do you feel?","recovery",["",...recovery],v?.recovery)}
      {coach==="life"&&<>{option("Mood","mood",["",...moods],v?.mood)}{option("Energy","energy",["",...energy],v?.energy)}</>}
      <label>{coach==="life"?"Morning intention":"My step"}<input name="step" maxLength={180} placeholder="Leave blank for suggestions" defaultValue={skipped?"":v?.step}/></label>
      {option("What got in the way?","barrier",barriers,v?.barrier)}
      {coach==="life"&&<label>Evening · one step for tomorrow<input name="evening" maxLength={160} defaultValue={v?.evening}/></label>}
      <div className={s.row}><button type="submit" disabled={!!busy}>Save check-in</button>
       {r&&<button type="button" disabled={!!busy} onClick={()=>{if(confirm("Clear this coach’s priority and check-in for today?"))void save(coach,today,r.version,{},true)}}>Clear today</button>}</div>
     </form>
     {log.slice(0,7).map(x=><small key={x.slot}>{x.slot} · {[x.details.tomorrow?"Moved to tomorrow":x.details.done?"Done":"Checked in",x.details.step,x.details.recovery,x.details.mood,x.details.energy,x.details.barrier==="None"?"":x.details.barrier,x.details.evening].filter(Boolean).join(" · ")}</small>)}
    </details>
    <details data-profile><summary>{p?"Edit ":"Set "}{names[coach]} preferences</summary>
     <form key={profile?.version||0} onSubmit={e=>{
      e.preventDefault();const f=new FormData(e.currentTarget);
      void save(coach,"profile",card.visibilityVersion,{focus:f.get("focus"),style:f.get("style"),support:f.get("support"),pace:Number(f.get("pace")),goal:String(f.get("goal")).trim(),limits:String(f.get("limits")).trim(),share:f.has("share")});
     }}>
      {option("Focus","focus",choices[coach],p?.focus)}
      <label>Specific goal<input name="goal" maxLength={120} defaultValue={p?.goal}/></label>
      <label>{prompts[coach]}<input name="limits" maxLength={150} defaultValue={p?.limits}/></label>
      {option("Accountability","support",supportOptions,p?.support)}
      <small>On my own hides suggested steps. Your reminders have separate settings.</small>
      {option("Coaching style","style",styleOptions,p?.style)}
      {option("Priority days per week","pace",["1","2","3","4","5","6","7"],String(p?.pace||3))}
      <label><input type="checkbox" name="share" defaultChecked={p?.share}/> Use these preferences{coach!=="budget"?" and recent check-in signals":""} in future {names[coach]} AI requests.</label>
      <small>Only this coach receives them when you send a message. Keep private identifiers out. Clearing stops future inclusion and leaves prior conversations unchanged.</small>
      <div className={s.row}><button disabled={!!busy} type="submit">Save preferences</button>
       {p&&<button disabled={!!busy} type="button" onClick={()=>{if(confirm("Clear saved "+names[coach]+" preferences and stop any updates shared from this coach?"))void save(coach,"profile",profile!.version,{},true)}}>Clear preferences</button>}</div>
     </form>
    </details>
    <details>
     <summary>Coordinate coaches{activeLink?" · Sharing":""}</summary>
     {!p?<small>Save your {names[coach]} preferences above to share a temporary update. You can leave the AI preferences box unchecked.</small>:<>
     {activeLink&&<><small>{activeLink.event} → {activeLink.to.map(k=>names[k]).join(", ")} until {new Date(activeLink.expires).toLocaleString()}.</small>
      <button disabled={!!busy} onClick={()=>void save(coach,"link",card.visibilityVersion,{},true)}>Stop sharing</button></>}
     <form key={"share"+card.visibilityVersion} onSubmit={e=>{
      e.preventDefault();const f=new FormData(e.currentTarget);
      if(!f.getAll("to").length){setIssue("Select at least one other coach.");setMessage(coach);return}
      void save(coach,"link",card.visibilityVersion,{event:f.get("event"),to:f.getAll("to")});
     }}>
      {option("Update to share","event",events,activeLink?.event)}
      {cards.filter(c=>c.coach!==coach).map(c=><label key={c.coach}><input type="checkbox" name="to" value={c.coach} defaultChecked={activeLink?.to.includes(c.coach)}/> {names[c.coach]}</label>)}
      <small>Only this label goes to selected coaches’ priorities and future AI requests for seven days, even if their cards are hidden. No chats, balances or other details. Stopping prevents future inclusion. Earlier conversations stay unchanged.</small>
      <button type="submit" disabled={!!busy}>{activeLink?"Replace and restart sharing":"Share for seven days"}</button>
     </form>
    </>}
    </details>
    </details>
    {message===coach&&issue?feedback:<small role="status">{busy===coach?"Saving…":message===coach?"Saved":""}</small>}
   </article>
  })}</div>
 </section>
}
