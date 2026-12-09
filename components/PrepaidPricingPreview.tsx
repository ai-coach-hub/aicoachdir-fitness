"use client";

import {useState} from "react";
import {TIER_CATALOG,BILLING_TERMS,membershipOffer,type BillingMonths} from "@/lib/prepaidMembership.mjs";

const money=(cents:number)=>new Intl.NumberFormat("en-US",{style:"currency",currency:"USD",minimumFractionDigits:2}).format(cents/100);

export default function PrepaidPricingPreview(){
  const [months,setMonths]=useState<BillingMonths>(1);
  const term=BILLING_TERMS.find(t=>t.months===months)!;
  return <section className="terms-card" aria-labelledby="prepaid-preview-heading" style={{maxWidth:1000,margin:"24px auto",padding:24}}>
    <p className="eyebrow">MEMBERSHIP PRICING PREVIEW</p>
    <h1 id="prepaid-preview-heading">Choose your membership</h1>
    <p>Same coaching features. Greater savings with longer memberships.</p>
    <fieldset style={{border:0,padding:0,margin:"24px 0"}}>
      <legend style={{marginBottom:12,fontWeight:600}}>Billing frequency</legend>
      <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
        {BILLING_TERMS.map(t=><button key={t.months} type="button" aria-pressed={months===t.months}
          className={months===t.months?"primary-button":"secondary-button"} onClick={()=>setMonths(t.months)}>
          {t.label}{t.discount>0?` · Save ${t.discount}%`:""}
        </button>)}
      </div>
    </fieldset>
    <div aria-live="polite">
      <p>{months===1?"Monthly billing.":`Save ${term.discount}% compared with paying monthly. Paid in full upfront.`}</p>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,205px),1fr))",gap:12,margin:"16px 0"}}>
        {TIER_CATALOG.map(p=>{
          const offer=membershipOffer(p.tier,months)!;
          const frequency=months===1?"monthly":months===12?"annually":`every ${months} months`;
          return <article key={p.tier} style={{border:"1px solid #AA78D3",borderRadius:14,padding:18}}>
            <h2>{p.name}</h2>
            <p style={{fontSize:25,fontWeight:700,margin:"12px 0 4px"}}>{money(offer.monthlyEquivalentCents)}<small style={{fontSize:14,fontWeight:400}}>/mo</small></p>
            <p>{money(offer.totalCents)} billed {frequency}</p>
            {offer.savingsCents>0&&<p>Save {money(offer.savingsCents)} per billing period</p>}
            <p>{p.messages} AI Coach messages per month</p>
            <p>All available coaches and included tools</p>
          </article>;
        })}
      </div>
    </div>
    <p>Renews automatically at the selected billing interval until canceled. Monthly message allowances reset each month; unused messages do not accumulate. Cancel future renewals and retain access through your paid period.</p>
    <p role="note" className="microcopy">Private development preview only. Checkout is intentionally unavailable. No subscriptions or payments can be created here.</p>
  </section>;
}
