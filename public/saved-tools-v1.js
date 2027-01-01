"use strict";
(()=>{
const $=id=>document.getElementById(id);
const enc=new TextEncoder(),random=n=>crypto.getRandomValues(new Uint8Array(n));
const tabs={fitness:"Workouts",months:"Budget",life:"Goals",career:"Career"};
const path=location.pathname;
const initial=path.startsWith("/budget")||location.hash==="#budget"?"months":
  path==="/life"?"life":path==="/career"?"career":"fitness";
let db,record,key,state,tab=initial,month="",busy=false,attempt=0,epoch=0,idle,dirty=false;
const say=s=>$("status").textContent=s;
function node(parent,tag,label,cls){
  const e=document.createElement(tag);
  if(label!=null)e.textContent=label;
  if(cls)e.className=cls;
  parent.append(e);return e;
}
function button(parent,label,fn,cls){
  const b=node(parent,"button",label,cls);
  b.type="button";b.onclick=fn;return b;
}
function field(parent,label,type="text",max=200){
  const input=node(node(parent,"label",label),"input");
  input.type=type;input.required=true;input.maxLength=max;
  return input;
}
const today=()=>{const d=new Date();return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,10)};
const money=n=>Number(n).toLocaleString("en-US",{style:"currency",currency:"USD"});
function transaction(value,expected){
  return new Promise((resolve,reject)=>{
    const tx=db.transaction("vault",value===undefined?"readonly":"readwrite");
    const store=tx.objectStore("vault"),read=store.get("local");
    read.onsuccess=()=>{
      if(value===undefined)return;
      if(read.result?.rev!==expected){tx.abort();return}
      if(value===null)store.delete("local");else store.put(value,"local");
    };
    tx.oncomplete=()=>resolve(read.result);
    tx.onabort=()=>reject(Error("Storage unavailable or changed in another tab. Reload before retrying."));
  });
}
async function derive(secret,salt){
  const base=await crypto.subtle.importKey("raw",enc.encode(secret),"PBKDF2",false,["deriveKey"]);
  return crypto.subtle.deriveKey({name:"PBKDF2",salt,iterations:600000,hash:"SHA-256"},base,
    {name:"AES-GCM",length:256},false,["encrypt","decrypt"]);
}
async function save(next,run,salt=record?.salt){
  if(run!==epoch)throw Error("Locked");
  const iv=random(12),rev=crypto.randomUUID(),expected=record?.rev;
  const data=await crypto.subtle.encrypt({name:"AES-GCM",iv},key,enc.encode(JSON.stringify(next)));
  if(run!==epoch)throw Error("Locked");
  const value={iv,salt,rev,data};
  await transaction(value,expected);
  if(run===epoch){record=value;state=next}
}
function resetTimer(){
  clearTimeout(idle);
  if(state)idle=setTimeout(lock,10*60*1000);
}
function lock(){
  epoch++;key=state=null;busy=false;clearTimeout(idle);
  document.querySelectorAll("iframe").forEach(f=>f.remove());
  for(const id of ["gate","queue","tabs","actions","content"])$(id).replaceChildren();
  $("lock").hidden=true;gate();
}
$("lock").onclick=lock;
for(const e of ["pointerdown","keydown"])addEventListener(e,resetTimer);
addEventListener("pagehide",lock);
let hiddenAt=0;
document.addEventListener("visibilitychange",()=>{
  if(document.hidden)hiddenAt=Date.now();
  else if(hiddenAt&&Date.now()-hiddenAt>600000&&state)lock();
});
addEventListener("storage",e=>{if(e.key==="acd-session-change")lock()});
function renew(){
  return new Promise(resolve=>{
    const frame=node(document.body,"iframe");frame.hidden=true;
    const end=ok=>{removeEventListener("message",listen);clearTimeout(timer);frame.remove();resolve(ok)};
    const listen=e=>{if(e.origin===location.origin&&e.source===frame.contentWindow&&typeof e.data?.offlineSession==="boolean")end(e.data.offlineSession)};
    const timer=setTimeout(()=>end(false),12000);
    addEventListener("message",listen);frame.src="/offline-session";
  });
}
async function api(op,run,retry=true){
  if(run!==epoch)throw Error("Locked");
  const r=await fetch("/api/offline-tools",{method:"POST",credentials:"same-origin",cache:"no-store",
    headers:{"Content-Type":"application/json"},body:JSON.stringify({...op,owner:state?.owner}),signal:AbortSignal.timeout(45000)});
  if((r.status===401||r.redirected)&&retry&&run===epoch&&await renew())return api(op,run,false);
  if(!r.ok)throw Object.assign(Error("Sync failed"),{status:r.status});
  const data=await r.json();
  if(run!==epoch)throw Error("Locked");
  if(op.type==="read"?(!data.owner||state&&data.owner!==state.owner):data.ok!==true)throw Error("Invalid response");
  return data;
}
function reason(e){
  if(e.status===401||e.status===403)return "Sign in with the original member account on the dashboard to sync.";
  return e.message?.startsWith("Storage")?e.message:"Could not connect. Changes kept on this device will retry while unlocked.";
}
function gate(){
  const host=$("gate");host.replaceChildren();
  say(record?"Locked on this device":"Set up on a private device while signed in and online.");
  const f=node(host,"form");
  node(f,"h2",record?"Unlock saved tools":"Keep an encrypted copy");
  node(f,"p",record?"Use the offline passphrase you created here.":"Choose a unique passphrase of at least 12 characters. You’ll need it each time you open offline tools. It cannot be recovered. This copy stays on this device after sign-out.");
  const first=field(f,"Offline passphrase","password",256);
  first.autocomplete=record?"current-password":"new-password";first.minLength=12;
  const again=record?null:field(f,"Repeat passphrase","password",256);
  if(again)again.autocomplete="new-password";
  const submit=node(f,"button",record?"Unlock":"Save for offline use","primary");
  f.onsubmit=async e=>{
    e.preventDefault();
    if(submit.disabled)return;
    if(again&&(first.value!==again.value||first.value.trim().length<12))return say("Enter matching passphrases with at least 12 characters.");
    const run=++epoch;submit.disabled=true;say("Opening…");
    try{
      record=await transaction();
      if(run!==epoch)return;
      if(!!record===!!again){gate();return}
      const salt=record?.salt||random(16),k=await derive(first.value,salt);
      f.reset();
      if(run!==epoch)return;
      key=k;
      if(record){
        const plain=await crypto.subtle.decrypt({name:"AES-GCM",iv:record.iv},key,record.data);
        if(run!==epoch)return;
        state=JSON.parse(new TextDecoder().decode(plain));
      }else{
        if(!navigator.onLine||!("serviceWorker" in navigator))throw Error("Connect to set up");
        await navigator.serviceWorker.register("/app-connection.js",{scope:"/"});
        await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(reject,15000))]);
        if(!await caches.match("/saved-tools.html")||!await caches.match("/saved-tools-v1.js"))throw Error("Shell missing");
        const data=await api({type:"read"},run);
        if(!Object.keys(tabs).some(k=>data[k]!=null))throw Error("No data");
        await save({...data,pending:[],updated:Date.now()},run,salt);
        if(run!==epoch)return;
        navigator.storage?.persist?.().catch(()=>{});
      }
      host.replaceChildren();$("lock").hidden=false;resetTimer();render();
      if(!again)void sync();
    }catch(err){
      if(run!==epoch)return;
      key=state=null;
      say(record?"Could not unlock. Check your passphrase.":err.status?reason(err):"Setup incomplete. Check your connection, browser storage and sign-in, then retry.");
      submit.disabled=false;
    }
  };
  node(host,"p","Internet is required for setup, chat and syncing. Keep this screen open and unlocked to sync. It locks after 10 minutes without activity.");
}
async function change(pending){
  if(busy||!state)return say("Sync in progress. Wait for it to finish, then try again.");
  const run=epoch;busy=true;
  try{
    await save({...state,pending},run);
    if(run!==epoch)return;
    busy=false;render();void sync();
  }catch{if(run===epoch){busy=false;say("Change not saved. Check storage and close other copies before trying again.")}}
}
function add(op,label){
  return change([...state.pending,{...op,label,token:crypto.randomUUID()}]);
}
async function sync(){
  if(!state||busy||!navigator.onLine)return;
  const run=epoch;busy=true;say("Syncing…");
  let problem="",failed=false;
  try{
    for(const item of state.pending){
      if(item.conflict)continue;
      try{
        await api(item,run);
        await save({...state,pending:state.pending.filter(p=>p.token!==item.token)},run);
      }catch(e){
        if(![400,404,409,413,422].includes(e.status))throw e;
        await save({...state,pending:state.pending.map(p=>p.token===item.token?{...p,conflict:true}:p)},run);
      }
      if(run!==epoch)return;
    }
    const data=await api({type:"read"},run);
    const fresh={...state,updated:Date.now(),stale:[]};
    for(const k of Object.keys(tabs)){
      if(data[k]!=null)fresh[k]=data[k];
      else fresh.stale.push(tabs[k]);
    }
    await save(fresh,run);
    attempt=0;
  }catch(e){
    if(run!==epoch)return;
    failed=true;problem=reason(e);
    if(e.status===403){lock();say(problem);return}
  }finally{
    if(run===epoch){
      busy=false;
      if(!dirty)render();else {summary();say("Finish your entry, then refresh to see updated data.")}
      if(problem)say(problem);
      if(failed)setTimeout(()=>{if(run===epoch)void sync()},Math.min(120000,5000*2**Math.min(5,attempt++)));
    }
  }
}
addEventListener("online",()=>void sync());
addEventListener("offline",()=>{if(state)summary()});
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&state?.pending.length)void sync()});
function summary(){
  const q=$("queue");q.replaceChildren();
  const plans=[state.fitness?.plan,state.fitness?.plan?.nextPlan?.plan||state.fitness?.plan?.nextPlan];
  const ready=plans.some(p=>Object.keys(p?.workouts||{}).length);
  const available=state.months?.length||0;
  const report=node(q,"small");
  report.textContent="Workouts: "+(ready?"saved offline":state.fitness?"no plan saved":"download needed")+
    " · Budget: "+(available?available+(available===1?" month":" months")+" saved offline":state.months?"no months saved":"download needed");
  say((navigator.onLine?"Last download":"Offline · Last download")+" "+new Date(state.updated).toLocaleString()+
    (state.stale?.length?" · Could not refresh "+state.stale.join(", "):""));
  if(!state.pending.length)return;
  node(q,"strong",state.pending.length+" pending on this device");
  for(const p of state.pending){
    const d=node(q,"details");
    node(d,"summary",(p.conflict?"Review · ":"")+p.label);
    if(p.conflict){
      node(d,"p","The server could not apply this change. Review your current records before discarding or trying again.");
      button(d,"Retry",()=>change(state.pending.map(x=>x===p?{...x,conflict:false}:x)));
    }
    button(d,"Discard pending change",()=>{if(confirm("Remove this pending change? This cannot undo changes already received by the server."))change(state.pending.filter(x=>x!==p))});
  }
}
function entry(parent,title,submit){
  const f=node(parent,"form");
  node(f,"strong",title);
  f.oninput=()=>{dirty=true};
  f.onsubmit=e=>{e.preventDefault();submit()};
  return f;
}
function workouts(root){
  const {plan,history}=state.fitness;
  if(!plan||!Object.keys(plan.workouts||{}).length&&!plan.nextPlan)return node(root,"p","Save a workout plan online, then use Sync now before disconnecting.");
  const next=plan.nextPlan?.plan||plan.nextPlan;
  for(const part of [plan,next].filter(Boolean)){
    const flex=part.scheduleMode==="flexible_sequence";
    const rows=flex?Object.keys(part.workouts||{}).map(workoutId=>({workoutId,date:today()})):
      Array.isArray(part.weekSchedule)?part.weekSchedule:[];
    if(part===next)node(root,"h2","Next week");
    const unscheduled=Object.keys(part.workouts||{}).filter(id=>!rows.some(row=>row?.workoutId===id));
    for(const r of [...rows,...unscheduled.map(workoutId=>({workoutId}))]){
      if(!r)continue;
      const w=part.workouts?.[r.workoutId];
      if(!w)continue;
      const d=node(root,"details"),title=w.title||w.name||r.workoutId;
      node(d,"summary",(flex||!r.date?"":r.date+" · ")+title);
      if(w.durationMinutes)node(d,"small",w.durationMinutes+" min");
      for(const x of [w.description,w.notes,w.instructions,...(Array.isArray(w.exercises)?w.exercises:[])]){
        if(!x)continue;
        node(d,"p",typeof x==="string"?x:Object.entries(x).filter(([k,v])=>!["id","trackingType"].includes(k)&&v!=null).map(([k,v])=>k+" "+(typeof v==="object"?JSON.stringify(v):v)).join(" · "));
      }
      if(flex&&part===next)continue;
      if(!flex&&history.some(h=>h.date===r.date&&h.workoutId===r.workoutId)){node(d,"strong","Completed");continue}
      if(!r.date||r.date>today())continue;
      if(state.pending.some(p=>p.type==="workout"&&p.workoutId===r.workoutId&&(flex||p.date===r.date)))continue;
      const f=entry(d,"Log workout",()=>add({type:"workout",workoutId:r.workoutId,flex,date:date?.value||r.date,
        planId:String(part.planId||plan.planId||""),title,zone:Intl.DateTimeFormat().resolvedOptions().timeZone,minutes:minutes.valueAsNumber,notes:notes.value},
        title+" · "+(date?.value||r.date)+" · "+minutes.value+" min "+notes.value));
      const date=flex?field(f,"Date","date"):null;
      if(date)date.value=date.max=today();
      const minutes=field(f,"Minutes","number");minutes.min="1";minutes.max="1440";
      const notes=field(f,"Sets, reps or notes (optional)","text",280);notes.required=false;
      node(f,"button","Mark complete","primary");
    }
  }
  if(history.length)node(root,"h2","Recent completions");
  for(const h of history.slice(0,10))node(root,"p",h.date+" · "+(h.title||h.workoutId));
}
function budget(root){
  const months=state.months;
  if(!months.length)return node(root,"p","Set up a month and categories online first.");
  const pick=node(root,"select");pick.setAttribute("aria-label","Budget month");
  for(const m of months)node(pick,"option",m.month);
  const current=today().slice(0,7);
  pick.value=month=months.find(m=>m.month===month)?.month||months.find(m=>m.month===current)?.month||months[0].month;
  pick.onchange=()=>{month=pick.value;render()};
  const b=months.find(m=>m.month===month).budget;
  const extra=state.pending.filter(p=>p.type==="expense"&&p.date.startsWith(month)&&!b.expenses.some(x=>x.id===p.token))
    .map(p=>({...p,amount:p.cents/100}));
  const expenses=b.expenses.concat(extra);
  node(root,"p","Income received "+money(b.incomeReceived)+" · Spent "+money(expenses.reduce((n,x)=>n+x.amount,0))+(extra.length?" including pending":""));
  // Read only from the unlocked snapshot. Include unsynced expenses exactly once.
  const review=node(root,"details");
  node(review,"summary","Monthly Financial Check-In · offline");
  const cents=x=>Math.round((Number(x)||0)*100);
  const items=b.groups.flatMap(g=>g.items);
  const base=items.reduce((a,i)=>a+cents(i.planned),0);
  const roll=items.reduce((a,i)=>a+cents(i.rolloverAdjustment),0);
  const used=expenses.reduce((a,e)=>a+cents(e.amount),0);
  node(review,"p","Expected income "+money(b.plannedIncome)+" · Recorded "+money(b.incomeReceived));
  if(cents(b.incomeReceived)<cents(b.plannedIncome))node(review,"p","Check for unrecorded income before interpreting this difference.");
  node(review,"p","Income less spending "+money((cents(b.incomeReceived)-used)/100));
  node(review,"p","Base "+money(base/100)+" · Rollover "+money(roll/100)+" · Budget left "+money((base+roll-used)/100));
  const seen=new Set();
  for(const e of expenses){
    const sig=JSON.stringify([e.date,e.itemId,cents(e.amount)]);
    if(seen.has(sig))node(review,"p","Check possible duplicate · "+e.date+" · "+money(e.amount));
    seen.add(sig);
  }
  const day=Number(today().slice(-2)),days=new Date(Number(month.slice(0,4)),Number(month.slice(-2)),0).getDate();
  if(current===month&&day>=7)node(review,"p","Month-end estimate at current pace "+money(used*days/day/100)+" · early bills may skew this.");
  for(const i of items){
    const left=cents(i.planned)+cents(i.rolloverAdjustment)-expenses.filter(e=>e.itemId===i.id).reduce((a,e)=>a+cents(e.amount),0);
    if(left<0)node(review,"p",i.name+" · "+money(-left/100)+" beyond plan");
  }
  node(review,"small","Includes pending expenses. Reconnect and sync to see full history, ask your coach or approve next month’s plan.");
  const f=entry(root,"Record expense",()=>{
    if(date.value.slice(0,7)!==month)return say("Select a date in this budget month.");
    const cents=Math.round(amount.valueAsNumber*100);
    add({type:"expense",cents,date:date.value,itemId:category.value,note:note.value},money(cents/100)+" · "+category.selectedOptions[0].text+" · "+date.value+" "+note.value);
  });
  const category=node(node(f,"label","Category"),"select");category.required=true;
  const amount=field(f,"Amount ($)","number");amount.min="0.01";amount.step="0.01";amount.max="9999999.99";
  const date=field(f,"Date","date");date.value=month===current?today():month+"-01";
  const note=field(f,"Description (optional)");note.required=false;
  node(f,"button","Add expense","primary");
  for(const group of b.groups){
    const box=node(root,"article");node(box,"strong",group.name);
    for(const item of group.items){
      node(category,"option",group.name+" / "+item.name).value=item.id;
      const d=node(box,"details"),list=expenses.filter(x=>x.itemId===item.id);
      const available=item.planned+(item.rolloverAdjustment||0),spent=list.reduce((n,x)=>n+x.amount,0);
      node(d,"summary",item.name+" · "+money(available-spent)+" left");
      node(d,"small",money(available)+" available · "+money(spent)+" spent");
      for(const x of list)node(d,"p",x.date+" · "+money(x.amount)+" "+(x.merchant||"")+" "+(x.note||""));
    }
  }
}
function goals(root){
  const f=entry(root,"My goal is to…",()=>{if(input.value.trim())add({type:"goal",text:input.value.trim()},"Goal · "+input.value.trim())});
  const input=field(f,"New goal","text",380);
  node(f,"button","Save goal","primary");
  for(const g of state.life){
    const a=node(root,"article"),pending=state.pending.find(p=>p.type==="score"&&p.key===g.key);
    node(a,"strong",g.text);
    const pick=node(node(a,"label","Progress"),"select");
    for(const n of [0,25,50,75,100])node(pick,"option",n+"%").value=n;
    pick.value=pending?.score??g.score;pick.disabled=!!pending;
    pick.onchange=()=>{if(busy){pick.value=g.score;return say("Syncing. Try the progress update again in a moment.")}return add({type:"score",key:g.key,version:g.version,score:Number(pick.value)},g.text+" · "+pick.value+"%")};
  }
}
function career(root){
  const f=entry(root,"New career plan item",()=>{
    const title=input.value.trim();
    if(title)add({type:"career",id:crypto.randomUUID(),title,kind:kind.value,completed:false},"Career · "+title);
  });
  const kind=node(node(f,"label","Type"),"select");
  node(kind,"option","Action").value="action";node(kind,"option","Goal").value="goal";
  const input=field(f,"Title","text",500);node(f,"button","Add to plan","primary");
  for(const item of state.career){
    const a=node(root,"article");node(a,"small",item.kind+(item.target_date?" · "+item.target_date:""));
    node(a,"strong",item.title);
    const p=state.pending.find(x=>x.type==="career"&&x.id===item.id);
    if(p)node(a,"p","Update pending");
    else button(a,item.completed?"Reopen":"Mark complete",()=>add({...item,type:"career",completed:!item.completed},(item.completed?"Reopen · ":"Complete · ")+item.title));
  }
}
function render(){
  if(!state)return;
  dirty=false;summary();
  const bar=$("tabs"),root=$("content"),actions=$("actions");
  bar.replaceChildren();root.replaceChildren();actions.replaceChildren();
  for(const [k,label] of Object.entries(tabs)){
    const b=button(bar,label,()=>{tab=k;render()});
    b.setAttribute("aria-pressed",String(k===tab));
  }
  node(root,"h2",tabs[tab]);
  if(state[tab]==null)node(root,"p","Unavailable on this device. Sync online with a membership that includes this tool.");
  else ({fitness:workouts,months:budget,life:goals,career})[tab](root);
  const row=node(actions,"div",null,"row");
  button(row,"Sync now",()=>{if(!navigator.onLine)return say("Offline. Reconnect to sync.");dirty=false;void sync()});
  button(row,"Remove offline copy",async()=>{
    if(busy||state.pending.length)return say("Finish syncing or review pending changes first.");
    if(confirm("Erase the encrypted copy on this device? Online records will stay in your account.")){
      try{await transaction(null,record.rev);record=null;lock()}catch{say("Unable to remove. Reload and retry.")}
    }
  });
  node(actions,"p","Reopen and unlock here to sync. Use Sync now before going offline to refresh your copy. Chat, full editing and plan creation require internet. Lock before sharing this device.");
}
async function init(){
  if(window.top!==window.self)return;
  const req=indexedDB.open("acd-saved-tools",1);
  req.onupgradeneeded=()=>req.result.createObjectStore("vault");
  db=await new Promise((resolve,reject)=>{req.onsuccess=()=>resolve(req.result);req.onerror=reject});
  record=await transaction();gate();
}
init().catch(()=>say("Private storage unavailable. Open in a regular browser window."));
})();
