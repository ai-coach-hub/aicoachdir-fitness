"use client";
import {useClerk} from "@clerk/nextjs";
import {useEffect,useState} from "react";

export default function Connection(){
  const clerk=useClerk();
  useEffect(()=>{
    let pending=false;
    const resume=async()=>{
      if(pending || document.visibilityState!=="visible" || !navigator.onLine || !clerk.session)return;
      pending=true;
      try {await clerk.session.getToken({skipCache:true});}
      catch { /* Allow the SDK to recover on reconnect. Never sign out on a network error. */ }
      finally {pending=false;}
    };
    const restored=(event:PageTransitionEvent)=>{if(event.persisted)void resume()};
    document.addEventListener("visibilitychange",resume);
    window.addEventListener("pageshow",restored);
    window.addEventListener("online",resume);
    return ()=>{
      document.removeEventListener("visibilitychange",resume);
      window.removeEventListener("pageshow",restored);
      window.removeEventListener("online",resume);
    };
  },[clerk]);
  const [offline,setOffline]=useState(false);
  useEffect(()=>{
    const sync=()=>setOffline(navigator.onLine===false);
    sync();
    window.addEventListener("offline",sync);
    window.addEventListener("online",sync);
    window.addEventListener("pageshow",sync);
    if("serviceWorker" in navigator && location.hostname==="www.aicoachdir.com"){
      void navigator.serviceWorker.register("/app-connection.js",{scope:"/"}).catch(()=>{});
    }
    return ()=>{
      window.removeEventListener("offline",sync);
      window.removeEventListener("online",sync);
      window.removeEventListener("pageshow",sync);
    };
  },[]);
  return offline ? <div role="status" style={{position:"fixed",top:"env(safe-area-inset-top, 0px)",left:0,right:0,zIndex:9999,textAlign:"center",background:"#ffe1a1",color:"#19142b",padding:"6px",fontSize:14,pointerEvents:"auto"}}>
    Offline · <a style={{color:"inherit",fontWeight:700,textDecoration:"underline"}} href="/saved-tools.html">Open saved tools</a> · Chat needs internet
  </div> : null;
}
