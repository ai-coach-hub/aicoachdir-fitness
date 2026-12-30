"use client";
import {useEffect,useState, type CSSProperties} from "react";

type Chat={proof?:string;id:string;title:string;updatedAt:string;archived?:boolean;messages?:{text:string}[]};
type Action="archive"|"restore"|"rename"|"delete";
type Props={
 coach:"fitness"|"life"|"career"|"budget"; items:Chat[]; current:string; disabled:boolean;
 open:(id:string)=>void; changed:(id:string,action:Action,title:string)=>void;
 marker?:string; expanded?:boolean;
};
const button:CSSProperties={display:"block",width:"auto",minWidth:0,minHeight:42,background:"transparent",color:"#dbeafe",border:"1px solid #42556b",borderRadius:10,padding:"8px 10px",fontSize:14,fontWeight:600,whiteSpace:"normal",cursor:"pointer",margin:0};
const field:CSSProperties={width:"100%",minWidth:0,boxSizing:"border-box",fontSize:16,padding:10,color:"#fff",background:"#071523",border:"1px solid #587088",borderRadius:10};
const row:CSSProperties={display:"flex",gap:6,flexWrap:"wrap",alignItems:"center"};
function stamp(value:string){
 const date=new Date(value);
 if(!Number.isFinite(date.getTime())) return "Date unavailable";
 const today=new Date(), yesterday=new Date();
 yesterday.setDate(today.getDate()-1);
 const day=date.toDateString()===today.toDateString()?"Today":date.toDateString()===yesterday.toDateString()?"Yesterday":
 date.toLocaleDateString(undefined,{month:"short",day:"numeric",year:date.getFullYear()===today.getFullYear()?undefined:"numeric"});
 return day+" · "+date.toLocaleTimeString(undefined,{hour:"numeric",minute:"2-digit"});
}
export default function ChatHistory({coach,items,current,disabled,open,changed,marker,expanded=false}:Props){
 const [all,setAll]=useState(expanded),[archive,setArchive]=useState(false);
 const [menu,setMenu]=useState(""),[editing,setEditing]=useState(false),[name,setName]=useState("");
 const [query,setQuery]=useState(""),[matches,setMatches]=useState<string[]|null>(null);
 const [busy,setBusy]=useState(false),[error,setError]=useState("");
 const [deleting,setDeleting]=useState("");
 const [notice,setNotice]=useState("");
 const [slow,setSlow]=useState(false);
 useEffect(()=>{
   if(!notice)return;
   const timer=setTimeout(()=>setNotice(""),4500);
   return ()=>clearTimeout(timer);
 },[notice]);
 const term=query.trim().toLowerCase();
 const locked=busy||disabled;
 const url=coach==="budget"?"/budget/api/conversations":"/api/manage-chats";
 const send=(body:object,signal?:AbortSignal)=>fetch(url,{method:"PATCH",headers:{"Content-Type":"application/json",...(marker?{"x-budget-account":marker}:{})},body:JSON.stringify({...body,coach}),cache:"no-store",signal});
 function close(){setMenu("");setEditing(false);setError("")}
 function reset(){close();setArchive(false);setQuery("");setAll(expanded)}
 useEffect(()=>{
   setMatches(null);
   if(!term||coach==="fitness")return;
   const abort=new AbortController();
   const timer=setTimeout(async()=>{
     try{
       const response=await send({action:"search",term},abort.signal);
       if(!response.ok)throw Error();
       const data=await response.json();
       if(!abort.signal.aborted)setMatches(data.ids);
     }catch{if(!abort.signal.aborted){setMatches([]);setError("Message search unavailable. Showing title matches.")}}
   },320);
   return ()=>{clearTimeout(timer);abort.abort()};
 },[term,coach,marker]);
 async function update(item:Chat,action:Action){
   if(locked)return;
   if(action==="delete"&&!window.confirm(coach==="fitness"?
     "Permanently remove this chat from your Fitness history on all devices? Pickaxe may retain its copy. Saved workouts will stay.":
     "Permanently delete this conversation? This cannot be undone. Saved goals, workouts, budgets and plans will stay."))return;
   setBusy(true);setError("");setNotice("");setSlow(false);
   if(action==="delete")setDeleting(item.id);
   const controller=new AbortController();
   const delay=setTimeout(()=>setSlow(true),3500);
   const timeout=setTimeout(()=>controller.abort(),30000);
   try{
     const r=await send({action,id:item.id,title:name.trim(),confirmed:action==="delete",proof:item.proof},controller.signal);
     if(!r.ok||!(await r.json()).ok)throw Error();
     changed(item.id,action,name.trim());close();
     if(action==="delete")setNotice(coach==="fitness"?"✓ Chat removed from history":"✓ Chat deleted");
   }catch{setError(action==="delete"?"Couldn’t confirm removal. Refresh your chat list before trying again.":"Couldn’t confirm that change. Refresh your chats and try again.")}
   finally{clearTimeout(delay);clearTimeout(timeout);setBusy(false);setDeleting("");setSlow(false)}
 }
 const list=items.filter(t=>!!t.archived===archive && (!term||t.title.toLowerCase().includes(term)||matches?.includes(t.id)||t.messages?.some(m=>m.text.toLowerCase().includes(term))))
   .sort((a,b)=>(Date.parse(b.updatedAt)||0)-(Date.parse(a.updatedAt)||0));
 return <div style={{display:"grid",gridTemplateColumns:"minmax(0,1fr)",gap:9,width:"100%",minWidth:0,marginTop:10}}>
   {all&&<>
     <div style={row}>
       <button type="button" style={button} disabled={busy} onClick={()=>{close();setArchive(!archive);setQuery("")}}>{archive?"Back to all chats":"Archived chats ("+items.filter(t=>t.archived).length+")"}</button>
       {!expanded&&<button type="button" style={button} disabled={busy} onClick={reset}>Show less</button>}
     </div>
     <strong>{archive?"Archived chats":"All chats"}</strong>
     <input type="search" style={field} maxLength={80} placeholder="Search chats" disabled={busy} aria-label="Search titles and messages" value={query} onChange={e=>{close();setQuery(e.target.value)}} />
   </>}
   <div role="status" aria-live="polite" style={{color:"#a9f29c",fontSize:15,...(!notice?{position:"absolute",width:1,height:1,overflow:"hidden"}:{})}}>{notice}</div>
   {error&&<span role="alert">{error}</span>}
   <div style={{display:"grid",gridTemplateColumns:"minmax(0,1fr)",gap:7,maxHeight:all?"48dvh":undefined,overflowY:all?"auto":undefined}}>
   {(!all?list.slice(0,2):list).map(t=><div key={t.id} style={{border:t.id===current?"1px solid #9ed4c4":"1px solid #35495e",borderRadius:12,background:t.id===current?"#1b3440":"#0c1c2b",padding:5}}>
     <div style={{display:"grid",gridTemplateColumns:"minmax(0,1fr) 44px",alignItems:"center"}}>
       <button type="button" style={{...button,border:0,textAlign:"left",width:"100%",overflow:"hidden"}} disabled={locked} onClick={()=>{reset();open(t.id)}}>
         <span style={{display:"block",color:"#fff",fontSize:15,whiteSpace:"nowrap",textOverflow:"ellipsis",overflow:"hidden"}}>{t.title||"Untitled chat"}</span>
         <small style={{display:"block",fontSize:12,color:"#b1c5da",marginTop:4}}>{stamp(t.updatedAt)}</small>
       </button>
       <button type="button" disabled={locked} style={{...button,border:0,fontSize:22,padding:0}} aria-label={"Manage "+t.title} aria-expanded={menu===t.id}
        onClick={()=>{close();if(menu!==t.id){setMenu(t.id);setName(t.title.slice(0,100))}}}>⋯</button>
     </div>
     {deleting===t.id?<div role="status" style={{...row,padding:10,color:"#e1f6ff",fontSize:15}}>
       <progress aria-label="Removing chat" style={{width:40,accentColor:"#9ef27a"}}/>
       {slow?"Still working. No need to tap again.":coach==="fitness"?"Removing chat…":"Deleting chat…"}
     </div>:menu===t.id&&<div style={{...row,padding:5}}>
       {editing?<><input style={field} aria-label="Chat title" autoFocus maxLength={100} value={name} onChange={e=>setName(e.target.value)} />
         <button type="button" style={button} disabled={locked||!name.trim()} onClick={()=>void update(t,"rename")}>Save</button>
         <button type="button" style={button} disabled={busy} onClick={close}>Cancel</button></>:<>
         <button type="button" style={button} disabled={locked} onClick={()=>setEditing(true)}>Rename</button>
         <button type="button" style={button} disabled={locked} onClick={()=>void update(t,archive?"restore":"archive")}>{archive?"Restore":"Archive"}</button>
         <button type="button" style={{...button,color:"#ffb4af"}} disabled={locked} onClick={()=>void update(t,"delete")}>{coach==="fitness"?"Remove":"Delete"}</button>
       </>}
     </div>}
   </div>)}
   {!list.length&&<small>{term?(matches===null&&coach!=="fitness"?"Searching…":"No matching chats."):archive?"No archived chats.":"No recent chats."}</small>}
   </div>
   {!all&&<button style={{...button,width:"100%"}} type="button" disabled={busy} onClick={()=>{close();setAll(true)}}>View all chats</button>}
 </div>
}
