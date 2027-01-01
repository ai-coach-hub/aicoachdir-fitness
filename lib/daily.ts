export const names={fitness:"Fitness",budget:"Budgeting",life:"Life",career:"Career"};
export type Coach=keyof typeof names;
export const keys=Object.keys(names) as Coach[];
export const styleOptions=["Supportive","Direct","Step by step","Ask me questions"];
export const choices={
 fitness:["Build consistency","Strength","Endurance","Mobility","Recovery"],
 budget:["Stay within my plan","Build savings","Reduce debt","Plan for irregular expenses","Plan by payday"],
 career:["Explore roles","Apply for jobs","Get interview ready","Negotiate an offer","Grow in my role"],
 life:["Build a habit","Improve routines","Make time for priorities","Reflect and reset"]
};
export const barriers=["None","Time","Energy","Distractions","Unclear next step","Schedule change"];
export const energy=["Low","Steady","High"];
export const moods=["Rough","Okay","Good"];
export const recovery=["Ready","Tired","Sore","Pain"];
export const supportOptions=["Balanced","Small steps","Clear commitments","On my own"];
export const events=["Starting a new job","Preparing for an interview","Travel","Busy week","Change in pay","New routine"];
export type SharedUpdate={event:string,to:Coach[],expires:number};
export type Profile={support?:string,link?:SharedUpdate,goal:string,focus:string,style:string,limits:string,pace:number,share:boolean};
export type Check={done:boolean,step:string,barrier:string,mood:string,energy:string,recovery:string,evening:string,tomorrow?:boolean};
export type Saved<T>={details:T,version:number,slot:string};
export type Card={weekStart?:string,win?:string,reviews?:Review[],upcoming?:string,coach:Coach,hidden:boolean,visibilityVersion:number,profile?:Saved<Profile>,log:Saved<Check>[],title:string,notes:string[],action:string,href:string,stat:string};
export function validate(c:Coach,profile:boolean,d:unknown){
 if(!keys.includes(c)||!d||typeof d!=="object"||Array.isArray(d))return false;
 const v=d as Record<string,unknown>;
 const str=(key:string,n:number)=>typeof v[key]==="string"&&v[key].length<=n&&!/[\u0000-\u001f]/.test(v[key]);
 const opt=(key:string,a:string[])=>typeof v[key]==="string"&&a.includes(v[key]);
 if(profile)return Object.keys(v).every(k=>["focus","style","goal","limits","pace","share","support"].includes(k))&&(v.support===undefined||opt("support",supportOptions))&&str("goal",120)&&str("limits",150)&&opt("focus",choices[c])&&opt("style",styleOptions)&&typeof v.share==="boolean"&&typeof v.pace==="number"&&Number.isInteger(v.pace)&&v.pace>=1&&v.pace<=7;
 return Object.keys(v).every(k=>['step','evening','done','barrier','energy','mood','recovery','tomorrow'].includes(k))&&(v.tomorrow===undefined||typeof v.tomorrow==='boolean')&&(!v.tomorrow||(!v.done&&!!v.step&&v.step!=='Skip today'))&&str("step",180)&&str("evening",160)&&typeof v.done==="boolean"&&opt("barrier",barriers)&&opt("energy",c==="life"?["",...energy]:[""])&&opt("mood",c==="life"?["",...moods]:[""])&&opt("recovery",c==="fitness"?["",...recovery]:[""]);
}
export function lifePattern(log:Saved<Check>[]){
 const recent=log.slice(0,7);
 const counts=barriers.slice(1).map(label=>({label,n:recent.filter(x=>x.details.barrier===label).length})).sort((a,b)=>b.n-a.n);
 const common=counts[0];
 const small:Record<string,string>={Time:"Try a two-minute version after a routine you already have.",Energy:"Move one small step to your highest-energy time.",Distractions:"Put one distraction away before you start.","Unclear next step":"Choose a single action with a clear finish.","Schedule change":"Choose a backup time for the next three days."};
 return common.n>=2?common.label+" came up on "+common.n+" of your last "+recent.length+" check-ins. "+small[common.label]:"";
}
export function money(n:number){return (n/100).toLocaleString("en-US",{currency:"USD",style:"currency"})}
export function budgetFocus(b:{groups:{items:{id:string,name:string,planned:number,rolloverAdjustment?:number}[]}[],expenses:{itemId:string,amount:number,date?:string}[],checkGoal?:{target:number,balance:number,monthly:number}},day:string){
 const cents=(n:number)=>Math.round(n*100);
 const spent=new Map<string,number>();
 for(const e of b.expenses)spent.set(e.itemId,(spent.get(e.itemId)||0)+cents(e.amount));
 const items=b.groups.flatMap(g=>g.items.map(i=>{
  const base=cents(i.planned),roll=cents(i.rolloverAdjustment||0),used=spent.get(i.id)||0;
  return {id:i.id,name:i.name,base,roll,left:base+roll-used,used};
 }));
 const left=items.reduce((n,i)=>n+i.base+i.roll,0)-b.expenses.reduce((n,e)=>n+cents(e.amount),0);
 const days=new Date(Date.UTC(+day.slice(0,4),+day.slice(5,7),0)).getUTCDate()-Number(day.slice(8))+1;
 const gap=items.filter(i=>i.left<0).sort((a,b)=>a.left-b.left)[0];
 const notes=[gap?gap.name+" is "+money(-gap.left)+" beyond your planned amount. Base "+money(gap.base)+" · Rollover Adjustment "+money(gap.roll)+" · recorded "+money(gap.used):"Check remaining bills before treating any balance as available to spend."];
 // Avoid projecting fixed bills or isolated purchases from one transaction.
 const elapsed=Number(day.slice(8)),total=days+elapsed-1;
 if(elapsed>=7&&days>1&&!gap){
  for(const i of items){
   if(!/grocer|dining|eating out|restaurants|fuel|gasoline/i.test(i.name)||i.used<=0||i.base+i.roll<=0)continue;
   const entries=b.expenses.filter(x=>x.itemId===i.id);
   if(entries.some(x=>!x.date||x.date>day||!x.date.startsWith(day.slice(0,7))||x.amount<=0)||new Set(entries.map(x=>x.date)).size<3)continue;
   const over=Math.round(i.used*total/elapsed)-i.base-i.roll;
   if(over>0){
    notes.push(i.name+" could finish "+money(over)+" beyond your planned amount if the recorded daily average continues. "+money(i.left)+" remains. Review the next purchase when convenient.");
    break;
   }
  }
 }
 if(b.checkGoal){
  const g=b.checkGoal,needed=cents(g.target)-cents(g.balance);
  notes.push(needed<=0?"Your saved goal is funded.":money(needed)+" to your goal"+(cents(g.monthly)>0?" · about "+Math.ceil(needed/cents(g.monthly))+" months at your planned rate.":"."));
 }
 return {title:gap?"Review "+gap.name+" before your next purchase.":"Check upcoming bills and log any missing expenses.",stat:money(left)+" left in the plan · "+days+(days===1?" day including today":" days including today"),notes};
}
export function compactWorkouts(plan:any,entries:unknown[]){
 const schedule=(Array.isArray(plan?.weekSchedule)?plan.weekSchedule:[]).slice(0,7).flatMap((s:any)=>{
  const w=plan?.workouts?.[s?.workoutId];
  return w&&s?.date?[{day:String(s.date).slice(0,10),title:String(w.title||w.name||"Workout").slice(0,70)}]:[];
 });
 const sessions=entries.filter((e:any)=>e?.completedAt&&!e.deleted&&!e.deletedAt&&!e.isDeleted&&Number.isFinite(Date.parse(e.completedAt))).slice(0,15).map((e:any)=>{
  const exercises=(Array.isArray(e.exercises)?e.exercises:[]).filter((x:any)=>x&&!x.skipped);
  const sets=exercises.reduce((n:number,x:any)=>n+(Array.isArray(x.sets)?x.sets.filter((v:any)=>v&&(v.reps||v.weight||v.time||v.distance)).length:0),0);
  return {at:e.completedAt,day:e.scheduledDate,sets,skipped:Number(e.exercisesSkipped)||0,minutes:Number(e.actualDurationMinutes)||0};
 });
 return {schedule,sessions};
}
export function tailoredQuestions(text:string){
 const lines=text.split(/[\n•;]|\.\s+/).map(x=>x.replace(/^[-*\s]+/,"").trim()).filter(x=>x.length>12);
 const skills=lines.filter(x=>/lead|build|manage|develop|plan|support|deliver|responsib|experience|design|teach|coach|analy|coordinate|maintain|implement|required|skill/i.test(x));
 const pool=[...new Set([...skills,...lines])].slice(0,5);
 const angles=["What relevant example from your work best demonstrates this?","How would you approach this in your first 90 days?","Tell me about a setback related to this. What changed?","How would you measure results here?","How would you explain your approach to a skeptical colleague?"];
 return pool.flatMap((x,i)=>[0,1,2].map(j=>"“"+x.slice(0,155)+"” — "+angles[(i+j)%angles.length]));
}
export function prepWeek(role:string,terms:string[],missing:string[],question:string){
 const focus=terms.slice(0,3).join(", ")||"the most important responsibility";
 const gap=missing.slice(0,2).join(", ")||"a stretch requirement";
 return [
  "Research "+role+" and list evidence for "+focus+".",
  "Prepare one honest example of a transferable skill related to "+gap+".",
  "Write a story about a difficult decision, your own contribution and a measurable outcome.",
  "Practice aloud · "+question,
  "Rehearse a follow-up asking how you would handle a setback.",
  "Prepare two questions about the team and rehearse your compensation conversation.",
  "Review logistics, rehearse a brief opening and choose a closing question."
 ];
}

export function validLink(source:Coach,allowed:Coach[],value:unknown){
 if(!value||typeof value!=="object")return false;
 const {event,to}=value as SharedUpdate;
 return events.includes(event)&&Array.isArray(to)&&to.length>0&&to.length<4&&new Set(to).size===to.length&&to.every(k=>k!==source&&allowed.includes(k));
}
export const periods=["Today","Week","Month","Quarter","Year"];
export type Review={start:string,done:number,planned:number,previous:number,previousPlanned:number};
export function reviews(day:string,history:{slot:string,details:Pick<Check,"done"|"step"|"tomorrow">}[]):Review[]{
 const now=new Date(day+"T12:00:00Z"),year=now.getUTCFullYear(),month=now.getUTCMonth();
 const iso=(date:Date)=>date.toISOString().slice(0,10);
 const offset=(n:number)=>iso(new Date(+now+n*86400000));
 const first=(m:number)=>iso(new Date(Date.UTC(year,m,1,12)));
 const q=3*Math.floor(month/3),mon=(now.getUTCDay()+6)%7;
 return [[day,offset(-1)],[offset(-mon),offset(-mon-7)],[first(month),first(month-1)],[first(q),first(q-3)],[first(0),first(-12)]].map(([start,before])=>{
  const summary={start,done:0,planned:0,previous:0,previousPlanned:0};
  for(const {slot,details:d} of history){
   if(slot<before||slot>day||d.tomorrow||d.step==="Skip today"||(!d.done&&!d.step))continue;
   if(slot>=start){summary.planned++;if(d.done)summary.done++}
   else{summary.previousPlanned++;if(d.done)summary.previous++}
  }
  return summary;
 });
}
const short:Record<Coach,string>={
 fitness:"Choose a time for your next session or recovery day.",
 budget:"Check the next bill against your plan.",
 life:"Pick one cue for a two-minute habit.",
 career:"Write one sentence about a result you helped achieve."
};
export function smallStep(card:Card,today:string){
 const current=card.log.find(r=>r.slot===today)?.details;
 if(card.coach==="fitness"&&["Pain","Tired","Sore"].includes(current?.recovery||""))return card.title;
 return short[card.coach];
}
const ideas:Record<Coach,string[]>={
 fitness:["Choose a training window around your new hours.","Keep the day before the interview flexible.","Check what equipment and time will be available.","Choose a shorter session or a rest day.","Review which training options fit the new budget.","Pair a session with a reliable daily cue."],
 budget:["Check your first pay date before changing the plan.","Check travel or childcare costs for interview day.","Review the trip allowance and upcoming bills.","Check the next due date before the week fills up.","Compare confirmed take-home pay with planned expenses.","Pick a regular time to enter expenses."],
 life:["Protect one familiar routine during the transition.","Set aside a quiet preparation window.","Choose a habit that travels well.","Keep one small routine and leave room to pause.","Pick a time for a calm money check-in.","Anchor a small habit to your new schedule."],
 career:["Choose one question for your first week.","Rehearse a brief story with a clear result.","Check upcoming meetings and time zones.","Choose one follow-up that matters most.","Review the full compensation package.","Reserve a short block for skill practice."]
};
export function connected(cards:Card[],target:Coach,now:number){
 return cards.flatMap(c=>{
  const link=c.profile?.details.link;
  const i=events.indexOf(link?.event||"");
  return link&&link.expires>now&&link.to.includes(target)&&c.coach!==target&&i>=0?
   [{source:c.coach,event:link.event,idea:ideas[target][i]}]:[];
 });
}
export function suggestion(card:Card,today:string){
 const current=card.log.find(x=>x.slot===today)?.details;
 const recent=card.log.filter(x=>x.slot<today).slice(0,7);
 const mode=card.profile?.details.support;
 const small=smallStep(card,today);
 if(card.coach==="fitness"&&current?.recovery&&current.recovery!=="Ready")return card.title;
 const yesterday=new Date(Date.parse(today+"T12:00Z")-86400000).toISOString().slice(0,10);
 const held=recent.find(x=>x.slot===yesterday&&x.details.tomorrow);
 if(held)return held.details.step;
 if(mode==="On my own")return "";
 const easier=recent.filter(x=>x.details.done&&x.details.step===small).length>=2;
 const busy=recent.slice(0,3).filter(x=>x.details.barrier!=="None"||x.details.step==="Skip today").length>=2;
 if(mode==="Small steps"||busy||easier)return small;
 return card.title;
}
