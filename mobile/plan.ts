export const coaches = [
  {name:'Fitness',color:'#c1a5ff',chat:'/fitness/chat',saved:'/fitness/chat?view=workouts',tool:'My Workouts',
    ideas:['Choose a workout for today','Set aside time to move','Log a completed workout']},
  {name:'Budgeting',color:'#92ebae',chat:'/budgeting/launch?destination=coach',saved:'/budgeting/launch?destination=tracker',tool:'My Budget',
    ideas:['Record today’s expenses','Review a spending category','Check upcoming bills']},
  {name:'Life',color:'#74dada',chat:'/life',saved:'/life?goals=1',tool:'My Goals',
    ideas:['Choose one priority','Take a five-minute break','Write down one win']},
  {name:'Career',color:'#ffc48b',chat:'/career',saved:'/career#plan',tool:'My Career Plan',
    ideas:['Review one opportunity','Practice an interview answer','Update a résumé bullet']}
] as const;
export const dayKey=(d:Date)=>[d.getFullYear(),d.getMonth()+1,d.getDate()].join('-');
export type Plan={day:string; done:number; choices:number[]};
export function restore(raw:string|null,day:string):Plan{
  const empty={day,done:0,choices:[0,0,0,0]};
  try{
    const p=JSON.parse(raw||'null');
    return p?.day===day && Number.isInteger(p.done) && p.done>=0 && p.done<16 &&
      Array.isArray(p.choices)&&p.choices.length===4&&p.choices.every((x:unknown)=>[0,1,2].includes(Number(x))&&typeof x==='number')
      ? {day,done:p.done,choices:p.choices}:empty;
  }catch{return empty}
}
export function update(p:Plan,i:number,choice?:number):Plan{
  if(choice===undefined)return {...p,done:p.done^(1<<i)};
  if(p.choices[i]===choice)return p;
  return {...p,done:p.done&~(1<<i),choices:p.choices.map((v,n)=>i===n?choice:v)};
}
