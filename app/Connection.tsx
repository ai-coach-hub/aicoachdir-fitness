"use client";
import {useEffect,useState} from "react";

export default function Connection(){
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
  return offline ? <div role="status" style={{position:"fixed",top:"env(safe-area-inset-top, 0px)",left:0,right:0,zIndex:9999,textAlign:"center",background:"#ffe1a1",color:"#19142b",padding:"6px",fontSize:14,pointerEvents:"none"}}>
    Offline · Reconnect before sending or syncing
  </div> : null;
}
