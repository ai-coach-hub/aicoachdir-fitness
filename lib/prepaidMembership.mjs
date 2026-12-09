// Pure prepaid membership catalog and billing-window validation.
// No billing mutation, entitlement creation or network access.
export const TIER_CATALOG = Object.freeze([{"tier":"starter","name":"Starter","cents":900,"messages":100},{"tier":"growth","name":"Growth","cents":1500,"messages":200},{"tier":"premium","name":"Premium","cents":2500,"messages":400},{"tier":"elite","name":"Elite","cents":3500,"messages":600}].map(Object.freeze));
export const BILLING_TERMS = Object.freeze([{"months":1,"discount":0,"interval":"month","intervalCount":1,"label":"Monthly"},{"months":3,"discount":10,"interval":"month","intervalCount":3,"label":"3 months"},{"months":6,"discount":15,"interval":"month","intervalCount":6,"label":"6 months"},{"months":12,"discount":20,"interval":"year","intervalCount":1,"label":"Annual"}].map(Object.freeze));
export function membershipOffer(tier,months) {
  const plan=TIER_CATALOG.find(p=>p.tier===tier);
  const term=BILLING_TERMS.find(t=>t.months===months);
  if(!plan||!term)return null;
  const fullCents=plan.cents*term.months;
  const totalCents=Math.round(fullCents*(100-term.discount)/100);
  return {...plan,...term,monthlyEquivalentCents:Math.round(totalCents/months),totalCents,savingsCents:fullCents-totalCents};
}
export function priceMatchesOffer(price,expectedPriceId,tier,months,live) {
  const offer=membershipOffer(tier,months);
  return Boolean(offer&&typeof live==="boolean"&&typeof expectedPriceId==="string"&&/^price_[A-Za-z0-9]+$/.test(expectedPriceId)&&price&&price.id===expectedPriceId&&price.active===true&&price.livemode===live&&price.type==="recurring"&&price.currency==="usd"&&price.unit_amount===offer.totalCents&&price.recurring?.interval===offer.interval&&price.recurring?.interval_count===offer.intervalCount&&price.recurring?.usage_type==="licensed");
}
function timestamp(value) {
  return typeof value==="number"&&Number.isSafeInteger(value)&&value>=946684800&&value<=253402300799?value:null;
}
function anchoredBoundary(anchor,year,month,offset) {
  const target=new Date(Date.UTC(year,month+offset,1,anchor.getUTCHours(),anchor.getUTCMinutes(),anchor.getUTCSeconds()));
  const last=new Date(Date.UTC(target.getUTCFullYear(),target.getUTCMonth()+1,0)).getUTCDate();
  target.setUTCDate(Math.min(anchor.getUTCDate(),last));
  return target.getTime()/1000;
}
export function prepaidMonthlyWindows(subscription,expected) {
  // This only calculates windows; it is NOT proof that money was collected.
  // Caller must independently confirm a signed, paid, non-prorated invoice.
  if(!subscription||!expected||!membershipOffer(expected.tier,expected.months)||expected.months===1||
    typeof expected.live!=="boolean"||!/^cus_[A-Za-z0-9]+$/.test(expected.customerId||"")||
    !/^sub_[A-Za-z0-9]+$/.test(expected.subscriptionId||"")||
    subscription.id!==expected.subscriptionId||subscription.customer!==expected.customerId||
    subscription.status!=="active"||subscription.livemode!==expected.live)return null;
  const items=subscription.items;
  if(!items||items.has_more!==false||!Array.isArray(items.data)||items.data.length!==1)return null;
  const item=items.data[0];
  if(item.quantity!==1||!priceMatchesOffer(item.price,expected.priceId,expected.tier,expected.months,expected.live))return null;
  const hasPeriod=o=>Object.prototype.hasOwnProperty.call(o,"current_period_start")||Object.prototype.hasOwnProperty.call(o,"current_period_end");
  const modern=hasPeriod(item),legacy=hasPeriod(subscription);
  if(!modern&&!legacy)return null;
  const start=timestamp(modern?item.current_period_start:subscription.current_period_start);
  const end=timestamp(modern?item.current_period_end:subscription.current_period_end);
  const anchorSeconds=timestamp(subscription.billing_cycle_anchor);
  if(start===null||end===null||anchorSeconds===null||end<=start||anchorSeconds>start)return null;
  if(legacy&&(timestamp(subscription.current_period_start)!==start||timestamp(subscription.current_period_end)!==end))return null;
  const anchor=new Date(anchorSeconds*1000),first=new Date(start*1000);
  const y=first.getUTCFullYear(),m=first.getUTCMonth();
  if(anchoredBoundary(anchor,y,m,0)!==start||anchoredBoundary(anchor,y,m,expected.months)!==end)return null;
  const boundaries=Array.from({length:expected.months+1},(_,i)=>anchoredBoundary(anchor,y,m,i));
  const plan=membershipOffer(expected.tier,expected.months);
  return boundaries.slice(0,-1).map((s,i)=>({periodStart:new Date(s*1000).toISOString(),periodEnd:new Date(boundaries[i+1]*1000).toISOString(),limitUses:plan.messages}));
}
