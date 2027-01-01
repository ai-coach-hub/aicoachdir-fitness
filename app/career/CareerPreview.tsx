'use client';
import CoachTools from "@/components/CoachTools";
import ChatHistory from '@/components/ChatHistory';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useAuth } from '@clerk/nextjs';
import styles from './CareerPreview.module.css';
type Item = {id:string;title:string;kind:'goal'|'action';target_date:string|null;completed:boolean};
type Turn = {request_id:string;question:string;answer:string|null;status:string};
type Thread = {archived?:boolean;updatedAt:string;thread_id:string;title:string};
const intros = ['What professional goal would you like to work toward?','Want to strengthen your resume?','Let’s practice for your next interview.','Considering a career change?','Want to prepare for a raise or promotion?','Which skill would help you take the next step?','Let’s create a job-search plan.'];
function plainReply(value: string) {
  return value
    .replace(/^([ \t]*)#{1,6}[ \t]+/gm, '$1')
    .replace(/^([ \t]*)\*[ \t]+/gm, '$1• ')
    .replace(/\*{2,}/g, '')
    .replace(/(^|[\s([“"'])\*([^\s*][^*\n]*?)\*(?=$|[\s.,!?;:)"'”\]])/gm, '$1$2');
}

export default function CareerPreview() {
  const {getToken,sessionId}=useAuth();
  const key='career.active.'+sessionId;
  const [loading,setLoading]=useState(true);
  const [ready,setReady]=useState(false);
  function select(id:string){setThread(id);setReady(true);try{sessionStorage.setItem(key,id||'new')}catch{}}
  function resume(list:Thread[],saved:string|null){
    if(saved==='new'||!list.length)return '';
    if(list.some(t=>t.thread_id===saved))return saved;
    return list.length===1?list[0].thread_id:null;
  }
  async function api(path:string,body?:unknown) {
    const token=await getToken()||await getToken({skipCache:true});
    if(!token) throw Error('Reconnect or sign in again. Your request wasn’t sent.');
    const request=(token:string)=>fetch(path,{
      method:body===undefined?'GET':'POST',cache:'no-store',redirect:'error',
      headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
      body:JSON.stringify(body)
    });
    let r=await request(token);
    if(body===undefined&&r.status===401){
      const fresh=await getToken({skipCache:true});
      if(fresh)r=await request(fresh);
    }
    const data=await r.json();
    if(r.status===429 && data.error?.startsWith('Private allowance')){
      setLimitReached(true);
      throw Error('Preview message limit reached or duplicate request blocked. Your draft is still below.');
    }
    if(!r.ok) throw Error(data.error||'Request failed.'); return data;
  }
  const [items,setItems]=useState<Item[]>([]),[threads,setThreads]=useState<Thread[]>([]),[turns,setTurns]=useState<Turn[]>([]);
  const [thread,setThread]=useState(''),[message,setMessage]=useState(''),[title,setTitle]=useState(''),[kind,setKind]=useState<Item['kind']>('goal'),[date,setDate]=useState('');
  const [busy,setBusy]=useState(false),[error,setError]=useState(''),[intro,setIntro]=useState(intros[0]);
  const lock=useRef(false), end=useRef<HTMLDivElement>(null), pending=useRef<{requestId:string;threadId:string;message:string}|null>(null);
  const refresh=async()=>{const [p,h]=await Promise.all([api('/api/career/plan'),api('/api/career/chat')]);setItems(p.items);setThreads(h.threads);};
  useEffect(()=>{
    let live=true;
    async function restore(){
      const [p,h]=await Promise.all([api('/api/career/plan'),api('/api/career/chat')]);
      if(!live)return;
      setItems(p.items);setThreads(h.threads);
      let saved=null;
      try{saved=sessionStorage.getItem(key)}catch{}
      const id=resume(h.threads.filter((t:Thread)=>!t.archived),saved);
      if(id===null)return;
      const data=id?await api('/api/career/chat?thread='+encodeURIComponent(id)):{turns:[]};
      if(live){setTurns(data.turns);select(id)}
    }
    void restore().catch(()=>{if(live)setError('Could not restore your plan or chat. Reload to retry.')}).finally(()=>{if(live)setLoading(false)});
    return ()=>{live=false};
  },[key]);
  useEffect(()=>{if(location.hash!=="#plan" && turns.length)end.current?.scrollIntoView({block:'nearest'});},[turns]);
  async function run(fn:()=>Promise<void>){if(lock.current)return;lock.current=true;setBusy(true);setError('');try{await fn();}catch(e){setError(e instanceof Error?e.message:'Request failed.');}finally{lock.current=false;setBusy(false);}}
  async function save(item:Item){
    await api('/api/career/plan',item);
    try{setItems((await api('/api/career/plan')).items)}
    catch{throw Error('Plan saved. Refresh to see the latest changes.')}
  }
  function add(e:FormEvent){e.preventDefault();void run(async()=>{await save({id:crypto.randomUUID(),title,kind,target_date:date||null,completed:false});setTitle('');setDate('');});}
  function open(id:string){void run(async()=>{const h=await api('/api/career/chat?thread='+encodeURIComponent(id));select(id);setNotice("");setMessage("");setTurns(h.turns);pending.current=null;});}
  const [reading,setReading]=useState(false);
  const [notice,setNotice]=useState("");
  const [docError,setDocError]=useState('');
  async function attach(file:File){
    if(loading||busy||reading)return;
    setReading(true);setDocError('');setNotice('');
    try{
      const {readDocument}=await import('./readDocument');
      const text=await readDocument(file);
      if(text.length>5800) {setDocError('Choose a shorter excerpt. Documents can contain up to 5,800 characters.');return}
      const draft=[message.trim(), 'Document excerpt (reference only)\n'+text].filter(Boolean).join('\n\n');
      if(draft.length>6000){setDocError('Shorten your message or document before importing.');return}
      if(!ready)select('');
      setMessage(draft);
      setNotice('Imported '+file.name+(ready?'':' into a new chat')+'. Review your draft below.');
    }catch{setDocError('Use a readable PDF (up to 10 pages), DOCX or TXT under 3 MB, or paste your text.')}
    finally{setReading(false)}
  }
  const [sending,setSending]=useState(false);
  const [limitReached,setLimitReached]=useState(false);
  function send(e:FormEvent){
    e.preventDefault();
    if (typeof navigator !== "undefined" && navigator.onLine === false) { setError("Message not sent. Reconnect and tap Send."); return; }
    
    if(limitReached||reading||!ready||loading||!message.trim()||pending.current)return;
    void run(async()=>{
      const id=thread||crypto.randomUUID();
      const request={requestId:crypto.randomUUID(),threadId:id,message:message.trim()};
      pending.current=request;
      setSending(true);
      try{
        await api('/api/career/chat',request);
        select(id);
        setNotice('');
        setMessage('');
        const h=await api('/api/career/chat?thread='+encodeURIComponent(id));
        setTurns(h.turns);
        await refresh();
      }finally{
        pending.current=null;
        setSending(false);
      }
    });
  }
  return <><CoachTools coach="career" draft={message} disabled={busy||loading||reading} insert={text=>{if(!ready)select("");setMessage(text)}}/>
  <section className={styles.layout}>
    <aside id="plan" className={styles.panel}><h2>My Career Plan</h2><p>{items.filter(i=>i.completed).length} of {items.length} completed</p>
      <form onSubmit={add} className={styles.form}><label>New item<input required maxLength={500} value={title} onChange={e=>setTitle(e.target.value)}/></label><label>Type<select value={kind} onChange={e=>setKind(e.target.value as Item['kind'])}><option value="goal">Goal</option><option value="action">Action step</option></select></label><label>Target date<input type="date" value={date} onChange={e=>setDate(e.target.value)}/></label><button disabled={busy||loading||reading}>Save item</button></form>
      {items.map(i=><div className={styles.item} key={i.id}><label><input type="checkbox" disabled={busy||loading||reading} checked={i.completed} onChange={e=>void run(()=>save({...i,completed:e.target.checked}))}/>{i.title}</label><small>{i.kind}{i.target_date?' · '+i.target_date:''}</small><button type="button" disabled={busy||loading||reading} onClick={()=>{const next=window.prompt('Edit item',i.title);if(next?.trim())void run(()=>save({...i,title:next}));}}>Edit</button><button type="button" disabled={busy||loading||reading} onClick={()=>{if(window.confirm('Remove this item?'))void run(async()=>{await api('/api/career/plan',{id:i.id,remove:true});await refresh();});}}>Remove</button></div>)}
      <h2>Previous chats</h2><button disabled={busy||loading||reading} onClick={()=>{select('');setTurns([]);setNotice('');setMessage('');setError('');setIntro(intros[Math.floor(Math.random()*intros.length)]);}}>New chat</button>
      <ChatHistory coach="career" items={threads.map(t=>({...t,id:t.thread_id}))} current={thread} open={open} disabled={busy||loading||reading}
        changed={(chatId,action,title)=>{if(action==='delete'||action==='archive'){if(thread===chatId){select('');setTurns([]);setMessage('');pending.current=null;}} setThreads(old=>old.filter(t=>action!=='delete'||t.thread_id!==chatId).map(t=>t.thread_id!==chatId?t:action==='rename'?{...t,title}:{...t,archived:action==='archive'}));}}/>
    </aside><section className={styles.panel}><p role="status">{sending?'Sending message…':loading?'Loading chats…':!ready?'Choose a previous chat or select New chat.':thread?'Current chat — '+(threads.find(t=>t.thread_id===thread)?.title.slice(0,80)||'Conversation'):'New chat'}</p><div className={styles.log} aria-live="polite">{ready&&!turns.length&&<p>{intro}</p>}{turns.map(t=><div key={t.request_id}><p className={styles.message}>{t.question}</p><p className={styles.message}>{plainReply(t.answer || "")||'Reply not confirmed. Do not retry automatically.'}</p></div>)}<div ref={end}/></div><form className={styles.form} onSubmit={send}><label className={styles.drop} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();const file=e.dataTransfer.files[0];if(file)void attach(file)}}>
        Import resume or job description
        <input type="file" accept=".docx,.pdf,.txt" disabled={loading||busy||reading} onChange={e=>{const file=e.target.files?.[0];e.target.value='';if(file)void attach(file)}}/>
        <span>Choose a file or drag it here.{!ready&&!loading?' Importing starts a new chat.':''}</span>
      </label>
      {notice&&<p role="status">{notice}</p>}
      <small>PDF, DOCX or TXT · 3 MB max. Review the extracted text and remove personal details before sending. Sent text goes to the AI coach and is saved in chat history.</small>
      {reading&&<p role="status">Reading document…</p>}{docError&&<p role="alert">{docError}</p>}
      {limitReached?<p role="alert">Preview message limit reached or duplicate request blocked. No new message was sent. You can still review your draft.</p>:error&&<p role="alert">{error}</p>}
      <label>Message<textarea rows={3} data-coach-message="Career" enterKeyHint="enter" aria-label="Message Career Coach" placeholder="Message your career coach…" disabled={reading||!ready||loading||busy} value={message} onChange={e=>setMessage(e.target.value)} maxLength={6000} required/></label><small>{message.length} / 6,000 characters</small><button type="submit" disabled={limitReached||reading||!ready||loading||busy||!message.trim()}>{busy?'Working…':'Send'}</button></form></section>
  </section></>;
}
