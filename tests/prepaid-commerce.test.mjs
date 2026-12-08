import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {parseBillingMonths,parsePrepaidCatalog,billingMetadataMatches,prepaidTermsSelection,SANDBOX_PREPAID_PRICE_IDS} from "../lib/prepaidCommerce.mjs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
test("only explicit supported billing periods or omitted monthly default",()=>{
 for(const n of [1,3,6,12]){assert.equal(parseBillingMonths(n),n);assert.equal(parseBillingMonths(String(n)),n);}
 assert.equal(parseBillingMonths(undefined),1);
 for(const v of [null,false,0,2,13,"03","3.0",["3"],{}])assert.equal(parseBillingMonths(v),null);
});
test("12 unique price IDs required in approved catalog",()=>{
 const raw=JSON.stringify(SANDBOX_PREPAID_PRICE_IDS);assert.deepEqual(parsePrepaidCatalog(raw),SANDBOX_PREPAID_PRICE_IDS);
 const incomplete={...SANDBOX_PREPAID_PRICE_IDS};delete incomplete.elite_12;assert.equal(parsePrepaidCatalog(JSON.stringify(incomplete)),null);
 assert.equal(parsePrepaidCatalog(JSON.stringify({...SANDBOX_PREPAID_PRICE_IDS,elite_12:SANDBOX_PREPAID_PRICE_IDS.starter_3})),null);
});
test("terms preserve upfront amount, renewal interval, and monthly messages",()=>{
 const q=prepaidTermsSelection("growth",3);assert.equal(q.price,"$40.50 every 3 months");assert.equal(q.includedUses,200);assert.match(q.disclosure,/charged upfront/);assert.match(q.disclosure,/automatically every 3 months/);
 const y=prepaidTermsSelection("elite",12);assert.equal(y.price,"$336.00 annually");assert.equal(y.includedUses,600);assert.equal(prepaidTermsSelection("growth",1),null);
});
test("prior checkout cannot be reused with a different price, term, tier, or consent",()=>{
 const p=SANDBOX_PREPAID_PRICE_IDS.growth_3,meta={member_tier:"growth",member_billing_months:"3",member_price_id:p,terms_acceptance_id:"a"};
 assert.equal(billingMetadataMatches(meta,"growth",3,p,"a"),true);
 assert.equal(billingMetadataMatches(meta,"growth",6,p,"a"),false);
 assert.equal(billingMetadataMatches(meta,"elite",3,p,"a"),false);
 assert.equal(billingMetadataMatches(meta,"growth",3,p,"b"),false);
 assert.equal(billingMetadataMatches(meta,"growth",3,"price_other","a"),false);
 assert.equal(billingMetadataMatches({member_tier:"growth"},"growth",1,"price_old","a"),true);
});
test("live prepaid enrollment separately gated, preview checks are test-only read-only",()=>{
 const catalog=read("lib/prepaidPriceCatalog.ts"),preview=read("app/api/billing/prepaid-preview/route.ts");
 assert.match(catalog,/LIVE_PREPAID_SIGNUPS_ENABLED==="true"/);assert.match(catalog,/PREPAID_PAID_TERM_LEDGER_APPROVED==="true"/);
 assert.match(preview,/stripeMode\(\)!=="test"/);assert.match(preview,/priceMatchesOffer/);assert.doesNotMatch(preview,/method:"POST"|export async function POST|membershipDb/);
});
test("Terms, checkout and account redirects bind selected billing interval",()=>{
 const api=read("app/api/billing/create-checkout-session/route.ts"),terms=read("app/api/terms-acceptance/route.ts"),card=read("components/TermsGate.tsx"),db=read("lib/currentMembershipTerms.ts"),account=read("app/fitness/create-account/page.tsx");
 assert.match(api,/checkedPrepaidPrice\(requestedTier,months,stripeRequest\)/);assert.match(api,/billingMetadataMatches/);assert.match(api,/reservation\.termsAcceptanceId!==acceptanceId/);
 assert.match(terms,/membershipAcceptanceText\(input.tier,months\)/);assert.match(db,/acceptance_text =/);assert.match(card,/billingMonths:months/);assert.match(card,/setAgreed\(false\)/);assert.match(account,/forceRedirectUrl=\{\x60\/fitness\/subscribe\?destination=\$\{destination\}\$\{tierQuery\}/);
});
