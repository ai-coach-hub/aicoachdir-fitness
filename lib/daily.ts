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
export type Profile={goal:string,focus:string,style:string,limits:string,pace:number,share:boolean};
export type Check={done:boolean,step:string,barrier:string,mood:string,energy:string,recovery:string,evening:string};
export type Saved<T>={details:T,version:number,slot:string};
export type Card={coach:Coach,hidden:boolean,visibilityVersion:number,profile?:Saved<Profile>,log:Saved<Check>[],title:string,notes:string[],action:string,href:string,stat:string};
export function validate(c:Coach,profile:boolean,d:unknown){
 if(!keys.includes(c)||!d||typeof d!=="object"||Array.isArray(d))return false;
 const v=d as Record<string,unknown>;
 const str=(key:string,n:number)=>typeof v[key]==="string"&&v[key].length<=n&&!/[\u0000-\u001f]/.test(v[key]);
 const opt=(key:string,a:string[])=>typeof v[key]==="string"&&a.includes(v[key]);
 if(profile)return Object.keys(v).length===6&&str("goal",120)&&str("limits",150)&&opt("focus",choices[c])&&opt("style",styleOptions)&&typeof v.share==="boolean"&&typeof v.pace==="number"&&Number.isInteger(v.pace)&&v.pace>=1&&v.pace<=7;
 return Object.keys(v).length===7&&str("step",180)&&str("evening",160)&&typeof v.done==="boolean"&&opt("barrier",barriers)&&opt("energy",c==="life"?["",...energy]:[""])&&opt("mood",c==="life"?["",...moods]:[""])&&opt("recovery",c==="fitness"?["",...recovery]:[""]);
}
export function lifePattern(log:Saved<Check>[]){
 const recent=log.slice(0,7);
 const counts=barriers.slice(1).map(label=>({label,n:recent.filter(x=>x.details.barrier===label).length})).sort((a,b)=>b.n-a.n);
 const common=counts[0];
 const small:Record<string,string>={Time:"Try a two-minute version after a routine you already have.",Energy:"Move one small step to your highest-energy time.",Distractions:"Put one distraction away before you start.","Unclear next step":"Choose a single action with a clear finish.","Schedule change":"Choose a backup time for the next three days."};
 return common.n>=2?common.label+" came up on "+common.n+" of your last "+recent.length+" check-ins. "+small[common.label]:"";
}
export function money(n:number){return (n/100).toLocaleString("en-US",{currency:"USD",style:"currency"})}
export function budgetFocus(b:{groups:{items:{id:string,name:string,planned:number,rolloverAdjustment?:number}[]}[],expenses:{itemId:string,amount:number}[],checkGoal?:{target:number,balance:number,monthly:number}},day:string){
 const cents=(n:number)=>Math.round(n*100);
 const spent=new Map<string,number>();
 for(const e of b.expenses)spent.set(e.itemId,(spent.get(e.itemId)||0)+cents(e.amount));
 const items=b.groups.flatMap(g=>g.items.map(i=>{
  const base=cents(i.planned),roll=cents(i.rolloverAdjustment||0),used=spent.get(i.id)||0;
  return {name:i.name,base,roll,left:base+roll-used,used};
 }));
 const left=items.reduce((n,i)=>n+i.base+i.roll,0)-b.expenses.reduce((n,e)=>n+cents(e.amount),0);
 const days=new Date(Date.UTC(+day.slice(0,4),+day.slice(5,7),0)).getUTCDate()-Number(day.slice(8))+1;
 const gap=items.filter(i=>i.left<0).sort((a,b)=>a.left-b.left)[0];
 const notes=[gap?gap.name+" is "+money(-gap.left)+" beyond your planned amount. Base "+money(gap.base)+" · Rollover Adjustment "+money(gap.roll)+" · recorded "+money(gap.used):"Check remaining bills before treating any balance as available to spend."];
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
