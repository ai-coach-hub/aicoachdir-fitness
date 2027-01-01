export const coaches = {
  weekly: {title:"Weekly recap", time:"19:00",body:"Your weekly progress is ready. See what you accomplished and plan the week ahead.",path:"/progress"},
  fitness: {title:"Fitness", time:"07:00", body:"Choose a session or a recovery day that fits.", path:"/fitness/chat?view=workouts"},
  budget: {title:"Budgeting", time:"19:00", body:"Take a moment to check a bill or log an expense.", path:"/budgeting/launch?destination=tracker"},
  life: {title:"Life", time:"08:00", body:"What small step can you take toward your goal today?", path:"/life#tools"},
  career: {title:"Career", time:"12:00", body:"What's one step you can take toward your next career goal?", path:"/career#tools"}
};
export type Coach = keyof typeof coaches;
export const ids = Object.keys(coaches) as Coach[];
export type Rule = {coach:Coach; time:string; days:number[]};
export function validRules(input:unknown):input is Rule[] {
  return Array.isArray(input) && input.length>0 && input.length<=5 &&
    input.every(x=> x && ids.includes(x.coach) && typeof x.time==="string" &&
      /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(x.time) && Array.isArray(x.days) &&
      x.days.length>0 && x.days.length<=7 && new Set(x.days).size===x.days.length &&
      (x.coach!=="weekly"||(x.days.length===1&&x.days[0]===0)) &&
      x.days.every((d:number)=>Number.isInteger(d)&&d>=0&&d<=6)) &&
    new Set(input.map(x=>x.coach)).size===input.length;
}
export function validEndpoint(value:unknown):value is string {
  if(typeof value!=="string"||value.length>2048) return false;
  try {
    const u=new URL(value);
    return u.protocol==="https:"&&!u.port&&!u.username&&!u.password&&!u.hash&&u.pathname.length>1&&
      (["fcm.googleapis.com","updates.push.services.mozilla.com","web.push.apple.com","push.apple.com"].includes(u.hostname)
      || u.hostname.endsWith(".push.apple.com") || u.hostname.endsWith(".notify.windows.com"));
  }catch{return false}
}
export function validZone(zone:unknown):zone is string {
  if(typeof zone!=="string" || !/^[A-Za-z_]+(?:\/[A-Za-z0-9_+-]+){0,2}$/.test(zone))return false;
  try {new Intl.DateTimeFormat("en",{timeZone:zone});return true}catch{return false}
}
