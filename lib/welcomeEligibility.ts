type Row=Record<string,unknown>;
type Read=(path:string)=>Promise<Row>;
const row=(v:unknown):Row=>v && typeof v==="object" && !Array.isArray(v)?v as Row:{};
const idOf=(v:unknown)=>typeof v==="string"?v:row(v).id;

async function list(read:Read,path:string,params:Record<string,string>){
  const query=new URLSearchParams({...params,limit:"100"});
  const rows:Row[]=[];
  for(let page=0;page<10;page++){
    const result=await read("/"+path+"?"+query);
    if(!Array.isArray(result.data)||typeof result.has_more!=="boolean")throw Error("Incomplete billing history");
    rows.push(...result.data.map(row));
    if(!result.has_more)return rows;
    const cursor=rows.at(-1)?.id;
    if(typeof cursor!=="string"||!result.data.length)throw Error("Missing billing cursor");
    query.set("starting_after",cursor);
  }
  throw Error("Billing history requires review");
}

// Every matching Stripe customer must be clear. A cancellation request is not an end date.
export async function welcomeEnd(read:Read,email:string,customerId:string,subscriptionId:string,now=Date.now()){
  if(!/^cus_[a-zA-Z0-9]+$/.test(customerId)||!/^sub_[a-zA-Z0-9]+$/.test(subscriptionId))return null;
  const customers=await list(read,"customers",{email});
  if(!customers.some(c=>c.id===customerId))customers.push(await read("/customers/"+customerId));
  let ended=0,linked=false,paid=false;
  for(const customer of customers){
    const id=String(customer.id||"");
    if(!/^cus_[a-zA-Z0-9]+$/.test(id)||customer.deleted||customer.livemode!==true||
      String(customer.email).trim().toLowerCase()!==email||customer.delinquent===true||Number(customer.balance)>0)return null;
    const [subs,invoices]=await Promise.all([
      list(read,"subscriptions",{customer:id,status:"all"}),list(read,"invoices",{customer:id})
    ]);
    for(const sub of subs){
      if(sub.customer!==id||sub.livemode!==true)return null;
      if(sub.status==="incomplete_expired")continue;
      if(sub.status!=="canceled"||typeof sub.ended_at!=="number"||
        !Number.isSafeInteger(sub.ended_at)||sub.ended_at<=0)return null;
      if(id===customerId&&sub.id===subscriptionId)linked=true;
      ended=Math.max(ended,sub.ended_at);
    }
    for(const inv of invoices){
      if(inv.customer!==id||inv.livemode!==true)return null;
      if(inv.status==="void")continue;
      if(inv.status!=="paid" && (!["draft","open","uncollectible"].includes(String(inv.status))||
        inv.amount_remaining!==0||Number(inv.amount_due)>0))return null;
      const sub=idOf(inv.subscription??row(row(inv.parent).subscription_details).subscription);
      if(id===customerId && sub===subscriptionId && inv.status==="paid" && Number(inv.amount_paid)>0)paid=true;
    }
  }
  return linked&&paid&&ended*1000<=Math.min(now,Date.parse("2026-12-28T20:43:13.218Z"))?new Date(ended*1000).toISOString():null;
}
