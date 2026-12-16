'use client';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useAuth } from '@clerk/nextjs';
import styles from './CareerPreview.module.css';
type Item = {id:string;title:string;kind:'goal'|'action';target_date:string|null;completed:boolean};
type Turn = {request_id:string;question:string;answer:string|null;status:string};
type Thread = {thread_id:string;title:string};
const intros = ['What professional goal would you like to work toward?','Want to strengthen your resume?','Let’s practice for your next interview.','Considering a career change?','Want to prepare for a raise or promotion?','Which skill would help you take the next step?','Let’s create a job-search plan.'];
export default function CareerPreview() {
  const {getToken}=useAuth();
  async function api(path:string,body?:unknown) {
    const token=await getToken();
    if(!token) throw Error('Your session expired. Reload the preview.');
    const r=await fetch(path,{
      method:body===undefined?'GET':'POST',cache:'no-store',redirect:'error',
      headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
      body:JSON.stringify(body)
    });
    const data=await r.json(); if(!r.ok) throw Error(data.error||'Request failed.'); return data;
  }
  const [items,setItems]=useState<Item[]>([]),[threads,setThreads]=useState<Thread[]>([]),[turns,setTurns]=useState<Turn[]>([]);
  const [thread,setThread]=useState(''),[message,setMessage]=useState(''),[title,setTitle]=useState(''),[kind,setKind]=useState<Item['kind']>('goal'),[date,setDate]=useState('');
  const [busy,setBusy]=useState(false),[error,setError]=useState(''),[intro,setIntro]=useState(intros[0]);
  const lock=useRef(false), end=useRef<HTMLDivElement>(null), pending=useRef<{requestId:string;threadId:string;message:string}|null>(null);
  const refresh=async()=>{const [p,h]=await Promise.all([api('/api/career/plan'),api('/api/career/chat')]);setItems(p.items);setThreads(h.threads);};
  useEffect(()=>{setIntro(intros[Math.floor(Math.random()*intros.length)]);void refresh().catch(()=>setError('Preview storage unavailable.'));},[]);
  useEffect(()=>{end.current?.scrollIntoView({block:'nearest'});},[turns]);
  async function run(fn:()=>Promise<void>){if(lock.current)return;lock.current=true;setBusy(true);setError('');try{await fn();}catch(e){setError(e instanceof Error?e.message:'Request failed.');}finally{lock.current=false;setBusy(false);}}
  async function save(item:Item){await api('/api/career/plan',item);await refresh();}
  function add(e:FormEvent){e.preventDefault();void run(async()=>{await save({id:crypto.randomUUID(),title,kind,target_date:date||null,completed:false});setTitle('');setDate('');});}
  function open(id:string){void run(async()=>{const h=await api('/api/career/chat?thread='+encodeURIComponent(id));setThread(id);setTurns(h.turns);pending.current=null;});}
  function send(e:FormEvent){e.preventDefault();if(!message.trim()||pending.current)return;void run(async()=>{const id=thread||crypto.randomUUID();const request={requestId:crypto.randomUUID(),threadId:id,message:message.trim()};pending.current=request;setThread(id);try{await api('/api/career/chat',request);setMessage('');}finally{try{const h=await api('/api/career/chat?thread='+encodeURIComponent(id));setTurns(h.turns);await refresh();}finally{if(pending.current) { setMessage(''); pending.current=null; }}}});}
  return <section className={styles.layout}>
    <aside className={styles.panel}><h2>My Career Plan</h2><p>{items.filter(i=>i.completed).length} of {items.length} completed</p>
      <form onSubmit={add} className={styles.form}><label>New item<input required maxLength={500} value={title} onChange={e=>setTitle(e.target.value)}/></label><label>Type<select value={kind} onChange={e=>setKind(e.target.value as Item['kind'])}><option value="goal">Goal</option><option value="action">Action step</option></select></label><label>Target date<input type="date" value={date} onChange={e=>setDate(e.target.value)}/></label><button disabled={busy}>Save item</button></form>
      {items.map(i=><div className={styles.item} key={i.id}><label><input type="checkbox" disabled={busy} checked={i.completed} onChange={e=>void run(()=>save({...i,completed:e.target.checked}))}/>{i.title}</label><small>{i.kind}{i.target_date?' · '+i.target_date:''}</small><button type="button" disabled={busy} onClick={()=>{const next=window.prompt('Edit item',i.title);if(next?.trim())void run(()=>save({...i,title:next}));}}>Edit</button><button type="button" disabled={busy} onClick={()=>{if(window.confirm('Remove this item?'))void run(async()=>{await api('/api/career/plan',{id:i.id,remove:true});await refresh();});}}>Remove</button></div>)}
      <h2>Previous chats</h2><button disabled={busy} onClick={()=>{setThread('');setTurns([]);setMessage('');setError('');setIntro(intros[Math.floor(Math.random()*intros.length)]);}}>New chat</button>{threads.map(t=><button key={t.thread_id} disabled={busy} onClick={()=>open(t.thread_id)}>{t.title.slice(0,80)}</button>)}
    </aside><section className={styles.panel}><div className={styles.log} aria-live="polite">{!turns.length&&<p>{intro}</p>}{turns.map(t=><div key={t.request_id}><p className={styles.message}>{t.question}</p><p className={styles.message}>{t.answer||'Reply not confirmed. Do not retry automatically.'}</p></div>)}<div ref={end}/></div><form className={styles.form} onSubmit={send}><label>Message<textarea value={message} onChange={e=>setMessage(e.target.value)} maxLength={6000} required/></label><button disabled={busy||!message.trim()}>{busy?'Working…':'Send'}</button></form>{error&&<p role="alert">{error}</p>}</section>
  </section>;
}
