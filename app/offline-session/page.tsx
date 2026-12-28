"use client";
import {useAuth} from "@clerk/nextjs";
import {useEffect} from "react";
export default function OfflineSession(){
  const {isLoaded,userId,getToken}=useAuth();
  useEffect(()=>{
    if(!isLoaded||parent===window)return;
    const report=(ready:boolean)=>parent.postMessage({offlineSession:ready},location.origin);
    if(!userId){report(false);return}
    void getToken({skipCache:true}).then(t=>report(!!t)).catch(()=>report(false));
  },[isLoaded,userId,getToken]);
  return null;
}