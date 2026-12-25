"use client";
import {useReverification} from "@clerk/nextjs";
import {useState} from "react";

type Props={account:string;address:string;ticket?:never}|{ticket:string;account?:never;address?:never};
export default function Confirm(props:Props){
  const [step,setStep]=useState(0);
  const [value,setValue]=useState("");
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const admin=!!props.ticket;
  const submit=useReverification(async ()=>fetch("/api/account-deletion",{
    method:"POST",headers:{"Content-Type":"application/json"},
    body:JSON.stringify({...props,action:admin?"complete":"request",acknowledged:true,confirmation:value})
  }));
  async function send(){
    if(busy||step!==1||value!=="DELETE")return;
    setBusy(true);setError("");
    try{
      const response=await submit();
      if(!response?.ok || !(await response.json()).ok)throw Error();
      setStep(2);
    }catch{setError("We couldn’t confirm this action. Refresh to check its status before retrying.")}
    finally{setBusy(false)}
  }
  if(step===2)return <p role="status">{admin?"Completed request cleared.":"Request received. Your account and billing have not changed yet. We’ll email you when deletion is complete."}</p>;
  if(step===0)return <button className="secondary-button" type="button" onClick={()=>setStep(1)}>
    {admin?"Review completed request":"I understand. Continue"}</button>;
  return <div style={{padding:18,border:"1px solid #b96b80",borderRadius:16,marginTop:18}}>
    <label>{admin?"Only after billing is resolved, data is erased and the member has been notified, type DELETE to clear this ticket.":"Type DELETE to confirm permanent removal of your account and saved data."}
      <input autoComplete="off" autoCapitalize="characters" spellCheck={false} value={value}
        onChange={e=>setValue(e.target.value)} disabled={busy}
        style={{display:"block",width:"100%",boxSizing:"border-box",background:"#07101f",color:"white",border:"1px solid #a899bf",fontSize:18,padding:14,borderRadius:12,margin:"14px 0"}}/>
    </label>
    <div style={{display:"flex",flexWrap:"wrap",gap:12}}>
      <button disabled={busy} className="secondary-button" type="button" onClick={()=>{setStep(0);setValue("");setError("")}}>{admin?"Back":"Keep my account"}</button>
      <button className="primary-button" style={{background:"#ffb4be",color:"#361021",opacity:busy||value!=="DELETE" ? 0.55 : 1}}
        disabled={busy||value!=="DELETE"} type="button" onClick={send}>{busy?"Checking…":admin?"Clear completed ticket":"Request account deletion"}</button>
    </div>
    {error&&<p role="alert">{error}</p>}
  </div>
}
