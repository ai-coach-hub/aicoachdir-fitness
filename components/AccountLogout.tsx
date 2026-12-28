"use client";
import {useState} from "react";
import {useClerk} from "@clerk/nextjs";

export default function AccountLogout(){
  const {signOut}=useClerk();
  const [busy,setBusy]=useState(false);
  const [failed,setFailed]=useState(false);
  async function logout(){
    setBusy(true);
    setFailed(false);
    try {
      try { localStorage.setItem("acd-session-change", String(Date.now())); } catch {}
      await fetch("/api/account/clear-budget-session",{method:"POST",credentials:"same-origin",signal:AbortSignal.timeout(5000)}).catch(()=>null);
      await signOut({redirectUrl:"/fitness/login"});
    } catch {
      setFailed(true);
      setBusy(false);
    }
  }
  return <div className="cta-row">
    <button type="button" className="secondary-button" disabled={busy} onClick={logout}>
      {busy?"Logging out…":"Log out"}
    </button>
    {failed && <span role="alert">Couldn’t log out. Check your connection and try again.</span>}
  </div>;
}
