"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {coaches,ids,type Coach,type Rule} from "@/lib/reminderRules";
import styles from "./settings.module.css";
const weekdays=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
const defaults=()=>ids.map(coach=>({coach,time:coaches[coach].time,days:coach==="weekly"?[0]:[1,2,3,4,5],enabled:false}));
async function request(action:string,subscription:PushSubscription,rules?:Rule[],zone?:string){
  const res=await fetch("/api/reminders",{method:"POST",headers:{"Content-Type":"application/json"},
    body:JSON.stringify({action,subscription,rules,zone})});
  const data=await res.json();
  if(!res.ok)throw new Error(data.error||"Unable to save. Please try again.");
  return data;
}
const scope="/reminders/";
async function existing(){
  const sw=await navigator.serviceWorker.getRegistration(scope);
  return sw?.pushManager.getSubscription();
}
async function register(key:string){
  if(Notification.permission!=="granted" && await Notification.requestPermission()!=="granted")
    throw new Error("Allow notifications in your device settings, then try again.");
  const reg=await navigator.serviceWorker.register("/reminder-worker.js",{scope});
  for(let i=0;!reg.active&&i<50;i++)await new Promise(r=>setTimeout(r,100));
  if(!reg.active)throw new Error("Device setup is taking longer than usual. Please save again.");
  const bytes=Uint8Array.from(atob(key.replace(/-/g,"+").replace(/_/g,"/")+"="),c=>c.charCodeAt(0));
  return (await reg.pushManager.getSubscription())||reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:bytes});
}
export default function Settings({publicKey,life,career}:{publicKey:string;life:boolean;career:boolean}){
  const [rows,setRows]=useState(defaults);
  const [zone,setZone]=useState("");
  const [local,setLocal]=useState("");
  const [status,setStatus]=useState("Checking this device…");
  const [busy,setBusy]=useState(true);
  const [ready,setReady]=useState(false);
  const allowed=(c:Coach)=>c==="life"?life:c==="career"?career:true;
  useEffect(()=>{
    async function load(){
      const tz=Intl.DateTimeFormat().resolvedOptions().timeZone;
      setLocal(tz);setZone(tz);
      if(!publicKey)return setStatus("Reminders are only available on the live site.");
      if(!("serviceWorker" in navigator)||!("PushManager" in window)||!("Notification" in window))
        return setStatus("On iPhone or iPad, use Safari → Share → Add to Home Screen, then open AI Coach from that icon. Otherwise use a browser that supports push notifications.");
      const sub=await existing();
      const data=sub?await request("read",sub):{rules:[]};
      if(data.zone)setZone(data.zone);
      setRows(defaults().map(row=>{
        const rule=data.rules.find((r:Rule)=>r.coach===row.coach);
        return rule?{...rule,enabled:true}:row;
      }));
      setReady(true);
      setStatus(Notification.permission==="denied"?"Notifications are blocked. Allow them in device settings.":data.rules.length?"Your saved schedule is shown.":"Reminders are off on this device.");
    }
    load().catch(()=>setStatus("Couldn't load reminders. Refresh this page to retry.")).finally(()=>setBusy(false));
  },[publicKey]);
  function update(c:Coach,patch:Partial<ReturnType<typeof defaults>[number]>){
    setRows(rows.map(row=>row.coach===c?{...row,...patch}:row));
    setStatus("Unsaved changes");
  }
  async function save(off=false){
    setBusy(true);
    try{
      const rules=off?[]:rows.filter(r=>r.enabled&&allowed(r.coach)).map(({coach,time,days})=>({coach,time,days}));
      if(rules.some(r=>!r.days.length||!r.time))return setStatus("Choose a time and at least one day for each coach.");
      if(!rules.length){
        const sub=await existing();
        if(sub){await request("off",sub);await sub.unsubscribe().catch(()=>false)}
        setRows(defaults());setStatus("All reminders are off on this device.");
      }else{
        const sub=await register(publicKey);
        await request("save",sub,rules,zone);
        setStatus("Saved. Reminders are on for this device.");
      }
    }catch(err){setStatus(err instanceof Error?err.message:"Unable to save reminders.")}
    finally{setBusy(false)}
  }
  return <main className={styles.shell}>
    <Link href="/dashboard">← Member dashboard</Link>
    <h1>Coach reminders</h1>
    <p>Choose your coach check-ins and an optional Sunday recap. These notifications use zero coaching messages. Completing, skipping or moving a priority to tomorrow silences that coach’s remaining reminder for today.</p>
    <p>Settings apply to this device. Coach names and prompts may appear on your lock screen, even after sign-out. Turn them off before sharing your device.</p>
    {zone&&<p>Times in <strong>{zone.replaceAll("_"," ")}</strong> {zone!==local&&<button onClick={()=>{setZone(local);setStatus("Unsaved changes")}}>Use {local}</button>}</p>}
    {ready&&<div className={styles.grid}>{rows.map(({coach,days,time,enabled})=>
      <fieldset key={coach} disabled={busy||!allowed(coach)}>
        <label className={styles.title}><input type="checkbox" checked={enabled&&allowed(coach)} onChange={e=>update(coach,{enabled:e.target.checked})}/>{coaches[coach].title}</label>
        <p>{allowed(coach)?coaches[coach].body:"Unavailable for this account"}</p>
        {enabled&&allowed(coach)&&<><label>Time <input type="time" value={time} onChange={e=>update(coach,{time:e.target.value})}/></label>
        {coach==="weekly"?<p>Every Sunday · Opens My Progress</p>:<div className={styles.days}>{weekdays.map((day,i)=><button key={day} aria-label={day} aria-pressed={days.includes(i)}
          onClick={()=>update(coach,{days:days.includes(i)?days.filter(d=>d!==i):[...days,i]})}>{day.slice(0,2)}</button>)}</div>}</>}
      </fieldset>)}</div>}
    <p role="status">{status}</p>
    {ready&&<div className={styles.actions}><button disabled={busy} onClick={()=>save()}>Save reminders</button>
      <button disabled={busy} onClick={()=>save(true)}>Turn all off</button></div>}
  </main>;
}
