export const stages=["Considering","Applied","Interview","Offer","Accepted","Closed"];
export const steps=["Research employer","Practice answers","Prepare questions","Send follow-up"];
export type Row={kind:"habit"|"check"|"goal"|"application"|"target";item_key:string;label:string;score:number;prep:number;created_day:string;changed_day:string;version:number};
export type Goal={key:string;text:string};
export type Month={month:string;spent:number;alerts:{name:string;spent:number;available:number}[];days:Record<string,number>};
export type Data={rows:Row[];goals:Goal[]|null;months:Month[]|null;plan:{completed:boolean;updated:string}[]|null;today:string;life:boolean;career:boolean};
export function dateInZone(zone:string,now=new Date()){
  const parts=new Intl.DateTimeFormat("en-US",{timeZone:zone,year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(now);
  const get=(key:string)=>parts.find(p=>p.type===key)!.value;
  return get("year")+"-"+get("month")+"-"+get("day");
}
export function shift(day:string,n:number){
  const date=new Date(day+"T12:00:00Z");
  date.setUTCDate(date.getUTCDate()+n);
  return date.toISOString().slice(0,10);
}
export function monday(day:string){
  return shift(day,-((new Date(day+"T12:00:00Z").getUTCDay()+6)%7));
}
export function streak(days:string[],today:string,weekly=false){
  const dates=new Set(days.filter(d=>d<=today).map(d=>weekly?monday(d):d));
  const step=weekly?-7:-1;
  let cursor=weekly?monday(today):today,count=0;
  if(!dates.has(cursor))cursor=shift(cursor,step);
  while(dates.has(cursor)){count++;cursor=shift(cursor,step)}
  return count;
}
export function workoutDays(entries:{completedAt?:string;deleted?:boolean;isDeleted?:boolean;deletedAt?:string}[],zone:string){
  return entries.flatMap(e=>e?.completedAt && !e.deleted && !e.deletedAt && !e.isDeleted && Number.isFinite(Date.parse(e.completedAt))
    ?[dateInZone(zone,new Date(e.completedAt))]:[]);
}
export function monthKeys(day:string){
  const first=day.slice(0,7)+"-01";
  const prior=shift(first,-1).slice(0,7);
  return [first.slice(0,7),prior,shift(prior+"-01",-1).slice(0,7)];
}
type Budget={groups:{items:{name:string;id:string;planned:number;rolloverAdjustment?:number}[]}[];expenses:{itemId:string;date:string;amount:number}[]};
export function summarizeBudget(month:string,b:Budget):Month{
  const days:Record<string,number>={},items=new Map<string,number>();
  let spent=0;
  for(const x of b.expenses){
    const cents=Math.round(Number(x.amount)*100);
    if(!Number.isFinite(cents))continue;
    spent+=cents;
    items.set(x.itemId,(items.get(x.itemId)||0)+cents);
    if(/^\d{4}-\d\d-\d\d$/.test(x.date))days[x.date]=(days[x.date]||0)+cents;
  }
  const alerts=b.groups.flatMap(g=>g.items.flatMap(i=>{
    const available=Math.round(Number(i.planned)*100)+Math.round(Number(i.rolloverAdjustment||0)*100);
    const used=items.get(i.id)||0;
    return (used>0 && used>=available*.8)||available<0?[{name:i.name,spent:used,available}]:[];
  }));
  return {month,spent,alerts,days};
}
