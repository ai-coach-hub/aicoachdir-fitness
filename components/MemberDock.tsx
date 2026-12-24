"use client";

import {useEffect, useRef, useState} from "react";
import {usePathname, useRouter} from "next/navigation";
import {useAuth} from "@clerk/nextjs";
import styles from "./MemberDock.module.css";

const tabs = [
  ["Home", "/dashboard", "M3 10 12 3l9 7v11h-6v-7H9v7H3Z"],
  ["Coaches", "/dashboard#coaches", "M4 4h16v13H9l-5 4ZM8 9h8M8 13h5"],
  ["Saved", "/dashboard#tools", "M6 3h12v18l-6-4-6 4Z"],
  ["Reminders", "/reminders", "M4 17h16l-2-3V9a6 6 0 0 0-12 0v5ZM10 21h4"],
  ["Account", "/manage-subscription", "M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21a8 7 0 0 1 16 0"]
] as const;
const pages = ["/progress","/dashboard","/fitness/chat","/life","/career","/reminders","/manage-subscription"];

export default function MemberDock(){
  const path = usePathname();
  const router = useRouter();
  const {isLoaded,isSignedIn} = useAuth();
  const first = useRef(true);
  const [hash,setHash] = useState("");
  useEffect(()=>{
    if(!isLoaded || !first.current) return;
    first.current=false;
    const installed=window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & {standalone?:boolean}).standalone;
    if(installed && isSignedIn && path==="/" && !location.hash && !location.search)
      router.replace("/dashboard");
  },[isLoaded,isSignedIn,path,router]);
  useEffect(()=>{
    const sync=()=>setHash(location.hash);
    sync();
    window.addEventListener("hashchange",sync);
    return ()=>window.removeEventListener("hashchange",sync);
  },[path]);
  if(!isSignedIn || !pages.includes(path)) return null;
  const active=path==="/dashboard" ? (hash==="#tools"?2:hash==="#coaches"?1:0)
    : path==="/progress"?0:path==="/reminders"?3:path==="/manage-subscription"?4:1;
  return <div className={styles.space}>
    <nav className={styles.dock} aria-label="Member shortcuts">
      {tabs.map(([label,href,d],i)=><a key={label} href={href}
        aria-current={active===i?"location":undefined}
        onClick={e=>{
          if(i===0 && path==="/dashboard" && !e.metaKey && !e.ctrlKey){
            e.preventDefault();
            history.replaceState(history.state,"","/dashboard");
            setHash("");
            window.scrollTo(0,0);
          }
        }}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d}/></svg>
        {label}
      </a>)}
    </nav>
  </div>;
}
