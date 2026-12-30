"use client";
import {useEffect} from "react";

export default function ChatKeyboard(){
  useEffect(()=>{
    const viewport=window.visualViewport;
    let timer=0;
    function reveal(){
      window.clearTimeout(timer);
      timer=window.setTimeout(()=>{
        const field=document.activeElement;
        if(!(field instanceof HTMLTextAreaElement) || !field.matches("[data-coach-message]") ||
          !window.matchMedia("(pointer: coarse)").matches)return;
        // Fitness uses native keyboard positioning so readers can scroll away from a draft.
        if(field.dataset.coachMessage==="Fitness")return;
        const rect=field.getBoundingClientRect();
        const top=viewport?.offsetTop ?? 0;
        const bottom=top+(viewport?.height ?? window.innerHeight);
        if(rect.bottom>bottom-12 || rect.top<top+8)
          field.scrollIntoView({block:"center",behavior:"instant"});
      },120);
    }
    document.addEventListener("focusin",reveal);
    viewport?.addEventListener("resize",reveal);
    return ()=>{
      document.removeEventListener("focusin",reveal);
      viewport?.removeEventListener("resize",reveal);
      window.clearTimeout(timer);
    };
  },[]);
  return null;
}
