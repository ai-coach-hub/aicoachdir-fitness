"use client";

import {useEffect, useRef, useState} from "react";
import {usePathname, useRouter} from "next/navigation";
import {place,remember} from "@/lib/returnPaths";
import {useAuth} from "@clerk/nextjs";
import CoachWait from "./CoachWait";
import Link from "next/link";
import styles from "./MemberDock.module.css";

const tabs = [
  ["Home", "/dashboard", "M3 10 12 3l9 7v11h-6v-7H9v7H3Z"],
  ["Coaches", "/dashboard#coaches", "M4 4h16v13H9l-5 4ZM8 9h8M8 13h5"],
  ["My Tools", "/dashboard#tools", "M3 3h7v7H3ZM14 3h7v7h-7ZM3 14h7v7H3ZM14 14h7v7h-7Z"],
  ["Reminders", "/reminders", "M4 17h16l-2-3V9a6 6 0 0 0-12 0v5ZM10 21h4"],
  ["Account", "/manage-subscription", "M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21a8 7 0 0 1 16 0"]
] as const;
const pages = ["/progress","/dashboard","/fitness/chat","/life","/career","/reminders","/manage-subscription"];

export default function MemberDock(){
  const path = usePathname();
  const router = useRouter();
  const {isLoaded,isSignedIn,userId} = useAuth();
  const [launch,setLaunch]=useState(true);
  const [opening,setOpening]=useState("");
  useEffect(()=>{
    const clear=()=>setOpening("");
    let timer=0;
    function feedback(e:MouseEvent){
      if(e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)return;
      const a=e.target instanceof Element ? e.target.closest("a") : null;
      if(!a || a.target || a.origin!==location.origin || a.pathname!=="/budgeting/launch")return;
      setOpening(a.search.includes("tracker")?"Opening My Budget":"Opening Budgeting Coach");
      window.clearTimeout(timer);
      timer=window.setTimeout(clear,8000);
    }
    document.addEventListener("click",feedback);
    window.addEventListener("pageshow",clear);
    return ()=>{window.clearTimeout(timer);document.removeEventListener("click",feedback);window.removeEventListener("pageshow",clear)};
  },[]);
  const first = useRef(true);
  const [savedView,setSavedView]=useState(false);
  useEffect(()=>{
    if(path!=="/fitness/chat" && path!=="/life"){setSavedView(false);return}
    const sync=()=>setSavedView(!!document.querySelector("[data-saved-view]"));
    sync();
    const observer=new MutationObserver(sync);
    observer.observe(document.body,{childList:true,subtree:true});
    return ()=>observer.disconnect();
  },[path]);
  const [hash,setHash] = useState("");
  useEffect(()=>{
    if(!isLoaded || !first.current) return;
    first.current=false;
    const installed=window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & {standalone?:boolean}).standalone;
    if(installed && isSignedIn && path==="/" && !location.hash && !location.search)
      router.replace("/dashboard");
    else setLaunch(false);
  },[isLoaded,isSignedIn,path,router]);
  useEffect(()=>{
    const sync=()=>setHash(location.hash);
    sync();
    window.addEventListener("hashchange",sync);
    window.addEventListener("popstate",sync);
    return ()=>{window.removeEventListener("hashchange",sync);window.removeEventListener("popstate",sync)};
  },[path]);
  useEffect(()=>{if(path!=="/")setLaunch(false)},[path]);
  useEffect(()=>{
    if(!isSignedIn||!userId)return;
    const url=new URL(location.href);
    if((path==="/fitness/chat"||path==="/life")&&!savedView&&document.querySelector("[data-saved-view]")===null){
      // Tabs can change without updating the URL. Respect the visible section.
      if(path==="/fitness/chat"&&document.querySelector(".chat-history-rail"))url.searchParams.delete("view");
      if(path==="/life"&&document.querySelector('[role="log"]'))url.searchParams.delete("goals");
    }
    const key=place(url,savedView);
    if(key)remember(userId,key);
    const track=(event:MouseEvent)=>{
      const a=event.target instanceof Element?event.target.closest("a"):null;
      if(!a||a.origin!==location.origin||a.pathname!=="/budgeting/launch"||event.defaultPrevented||event.button!==0)return;
      const next=place(new URL(a.href));if(next)remember(userId,next);
    };
    document.addEventListener("click",track);
    return ()=>document.removeEventListener("click",track);
  },[isSignedIn,userId,path,hash,savedView]);
  if(launch && path==="/")return <div className={styles.launch}><CoachWait/></div>;
  if(opening)return <div className={styles.transfer}><CoachWait label={opening}/></div>;
  if(!isSignedIn || !pages.includes(path)) return null;
  const active=path==="/dashboard" ? (hash==="#tools"?2:hash==="#coaches"?1:0)
    : savedView || (path==="/career" && hash==="#plan")?2:path==="/progress"?0:path==="/reminders"?3:path==="/manage-subscription"?4:1;
  return <div className={styles.space}>
    <nav className={styles.dock} aria-label="Member shortcuts">
      {tabs.map(([label,href,d],i)=><Link key={label} href={href} prefetch={false}
        aria-current={active===i?"location":undefined}
        onClick={e=>{
          if(path==="/dashboard" && (i===1 || i===2) && !e.metaKey && !e.ctrlKey && !e.shiftKey)setHash(i===1?"#coaches":"#tools");
          if(i===0 && path==="/dashboard" && !e.metaKey && !e.ctrlKey){
            e.preventDefault();
            history.replaceState(history.state,"","/dashboard");
            setHash("");
            window.scrollTo(0,0);
          }
        }}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d}/></svg>
        {label}
      </Link>)}
    </nav>
  </div>;
}
