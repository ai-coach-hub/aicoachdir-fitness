"use client";
import {useState} from "react";
import {trialConsent,trialVersion} from "@/lib/trialOffer";

export default function Agreement({children,action}:{children:React.ReactNode;action:(data:FormData)=>Promise<void>}){
  const [read,setRead]=useState(false);
  const [agree,setAgree]=useState(false);
  return <form action={action} className="terms-card" style={{padding:"clamp(10px,3vw,22px)"}}>
    <h2>Review the Terms &amp; Conditions</h2>
    <p>Scroll to the end to unlock the agreement.</p>
    <div className="terms-scroll" tabIndex={0} role="region" aria-label="Terms and Conditions"
      style={{margin:0,height:"42vh",overflowY:"scroll",scrollBehavior:"auto"}}
      onScroll={({currentTarget:el})=>{
        if(el.scrollTop>0 && el.scrollTop+el.clientHeight>=el.scrollHeight-2)setRead(true);
      }}>{children}</div>
    <input type="hidden" name="version" value={trialVersion}/>
    <label style={{display:"block",margin:"20px 0",lineHeight:1.55}}>
      <input required disabled={!read} checked={agree} onChange={e=>setAgree(e.target.checked)}
        type="checkbox" name="agree" value="yes"/> {trialConsent}
    </label>
    <button className="primary-button" disabled={!agree||!read}>Start my free week</button>
  </form>;
}
