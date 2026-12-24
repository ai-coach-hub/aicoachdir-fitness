type Line={quantity:number;price:{currency:string;unit_amount:number|null;recurring:{interval:string;interval_count:number;usage_type:string}}};
export type Subscription={id:string;status:string;livemode:boolean;start_date:number;trial_end?:number|null;ended_at:number|null;cancel_at_period_end?:boolean;cancel_at?:number|null;items:{data:Line[];has_more:boolean}};
export function monthlyCents(s:Subscription){
  if(s.items.has_more || !s.items.data.length)return null;
  let total=0;
  for(const {quantity,price} of s.items.data){
    const r=price.recurring;
    if(!r || r.usage_type!=="licensed" || price.currency!=="usd" || price.unit_amount==null ||
      !Number.isFinite(quantity)||quantity<1||!(r.interval_count>0)||!["month","year"].includes(r.interval))return null;
    total+=price.unit_amount*quantity/(r.interval_count*(r.interval==="year"?12:1));
  }
  return total;
}
export function summarizeSubscriptions(list:Subscription[],now:number){
  const live=list.filter(s=>s.livemode);
  const active=live.filter(s=>s.status==="active");
  const prices=active.map(monthlyCents);
  const cutoff=now-30*86400;
  const cohort=live.filter(s=>s.start_date<=cutoff && (!s.trial_end || s.trial_end<=cutoff) &&
    (!s.ended_at || s.ended_at>cutoff) && !["incomplete","incomplete_expired","trialing"].includes(s.status));
  return {
    active:active.length,canceled:live.filter(s=>s.status==="canceled").length,
    ending:active.filter(s=>s.cancel_at_period_end||s.cancel_at).length,
    cents:prices.includes(null)?null:Math.round(prices.reduce<number>((a,b)=>a+(b??0),0)),
    eligible:cohort.length,retained:cohort.filter(s=>s.status==="active").length,
  };
}
