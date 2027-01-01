import type {Coach} from "./daily";

// Only these destinations are persisted. Never persist the visited URL or member content.
export const destinations={
 workout:["fitness","My Workouts","/fitness/chat?view=workouts"],
 fitness:["fitness","Fitness chat","/fitness/chat"],
 tracker:["budget","My Budget","/budgeting/launch?destination=tracker"],
 budget:["budget","Budgeting chat","/budgeting/launch?destination=coach"],
 goals:["life","My Goals","/life?goals=1"],
 habits:["life","Habits & plans","/life#tools"],
 life:["life","Life chat","/life"],
 plan:["career","My Career Plan","/career#plan"],
 practice:["career","Interview practice","/career#tools"],
 career:["career","Career chat","/career"]
} as const;
export type Place=keyof typeof destinations;
export function place(url:URL,saved=false):Place|null{
 const path=url.pathname;
 if(path==="/fitness/chat")return saved||url.searchParams.get("view")==="workouts"?"workout":"fitness";
 if(path==="/budgeting/launch")return url.searchParams.get("destination")==="tracker"?"tracker":"budget";
 if(path==="/life")return url.hash==="#tools"?"habits":saved||url.searchParams.get("goals")==="1"?"goals":"life";
 if(path==="/career")return url.hash==="#plan"?"plan":url.hash==="#tools"?"practice":"career";
 return null;
}
export type Visit={key:Place,at:number};
export function visits(raw:string|null,now=Date.now()):Visit[]{
 try{
  const parsed=JSON.parse(raw||"[]");
  if(!Array.isArray(parsed))return [];
  const seen=new Set<Coach>();
  return parsed.filter(x=>x&&typeof x.key==="string"&&Object.hasOwn(destinations,x.key)&&Number.isSafeInteger(x.at)&&x.at<=now&&now-x.at<30*86400000)
   .sort((a:Visit,b:Visit)=>b.at-a.at).filter(({key}:Visit)=>{
    const c=destinations[key][0];if(seen.has(c))return false;seen.add(c);return true;
   }).map(({key,at}:Visit)=>({key,at}));
 }catch{return []}
}
export const prefix=(member:string)=>"acd.home.v1."+member+".";
export function remember(member:string,key:Place){
 try{
  const field=prefix(member)+"recent";
  if(localStorage.getItem(prefix(member)+"off")==="yes")return;
  const old=visits(localStorage.getItem(field)).filter(v=>destinations[v.key][0]!==destinations[key][0]);
  localStorage.setItem(field,JSON.stringify([{key,at:Date.now()},...old]));
 }catch{/* Private browsing may block storage. */}
}
