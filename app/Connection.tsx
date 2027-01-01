"use client";
import {useClerk} from "@clerk/nextjs";
import {useEffect,useState} from "react";

export default function Connection(){
  const clerk=useClerk();
  useEffect(()=>{
    let pending=false,lastRefresh=0;
    const resume=async()=>{
      if(Date.now()-lastRefresh<3000)return;
      if(pending || document.visibilityState!=="visible" || !navigator.onLine || !clerk.session)return;
      pending=true;
      try {await clerk.session.getToken({skipCache:true});lastRefresh=Date.now();}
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
    const openSaved=(e:MouseEvent)=>{
      if(navigator.onLine||e.defaultPrevented||e.button||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
      const link=e.target instanceof Element?e.target.closest("a"):null;
      if(!link||link.origin!==location.origin)return;
      const url=new URL(link.href);
      const budget=url.pathname==="/budget/tracker"||(url.pathname==="/budgeting/launch"&&url.searchParams.get("destination")==="tracker");
      const workouts=url.pathname==="/fitness/chat"&&url.searchParams.get("view")==="workouts";
      if(!budget&&!workouts)return;
      e.preventDefault();
      e.stopPropagation();
      location.assign("/saved-tools.html"+(budget?"#budget":"#workouts"));
    };
    document.addEventListener("click",openSaved,true);
    sync();
    window.addEventListener("offline",sync);
    window.addEventListener("online",sync);
    window.addEventListener("pageshow",sync);
    if("serviceWorker" in navigator && location.hostname==="www.aicoachdir.com"){
      void navigator.serviceWorker.register("/app-connection.js",{scope:"/"}).catch(()=>{});
    }
    return ()=>{
      document.removeEventListener("click",openSaved,true);
      window.removeEventListener("offline",sync);
      window.removeEventListener("online",sync);
      window.removeEventListener("pageshow",sync);
    };
  },[]);
  return offline ? <div role="status" style={{position:"fixed",top:"env(safe-area-inset-top, 0px)",left:0,right:0,zIndex:9999,textAlign:"center",background:"#ffe1a1",color:"#19142b",padding:"6px",fontSize:14,pointerEvents:"auto"}}>
    Offline · <a style={{color:"inherit",fontWeight:700,textDecoration:"underline"}} href="/saved-tools.html#workouts">My Workouts</a> · <a style={{color:"inherit",fontWeight:700,textDecoration:"underline"}} href="/saved-tools.html#budget">My Budget</a>
  </div> : null;
}
