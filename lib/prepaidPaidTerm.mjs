import {membershipOffer,prepaidMonthlyWindows} from "./prepaidMembership.mjs";
export const stripeObjectId=x=>typeof x==="string"?x:typeof x?.id==="string"?x.id:"";
const object=x=>x&&typeof x==="object"&&!Array.isArray(x)?x:{};
const seconds=x=>typeof x==="number"&&Number.isSafeInteger(x)&&x>0&&x<=253402300799?new Date(x*1000).toISOString():null;
export function verifiedPrepaidInvoiceTerm(invoice,lines,subscription,expected){
 const offer=membershipOffer(expected?.tier,expected?.months);
 const windows=prepaidMonthlyWindows(subscription,expected);
 if(!offer||!windows?.length||!invoice||invoice.object!=="invoice"||
    !/^in_[A-Za-z0-9]+$/.test(invoice.id||"")||invoice.livemode!==expected.live||
    invoice.status!=="paid"||invoice.currency!=="usd"||invoice.amount_remaining!==0||
    !["subscription_create","subscription_cycle"].includes(invoice.billing_reason)||
    !Number.isSafeInteger(invoice.amount_paid)||invoice.amount_paid<offer.totalCents||
    invoice.total!==invoice.amount_paid||invoice.paid_out_of_band===true||
    (invoice.amount_paid_out_of_band??0)!==0||
    !seconds(invoice.status_transitions?.paid_at))return null;
 const subId=stripeObjectId(invoice.subscription||invoice.parent?.subscription_details?.subscription);
 if(subId!==expected.subscriptionId||stripeObjectId(invoice.customer)!==expected.customerId||
    stripeObjectId(subscription.latest_invoice)!==invoice.id)return null;
 if(lines?.has_more!==false||!Array.isArray(lines.data)||lines.data.length!==1)return null;
 const line=lines.data[0],details=object(line.parent?.subscription_item_details);
 if(stripeObjectId(line.price||line.pricing?.price_details?.price)!==expected.priceId||
    stripeObjectId(details.subscription||line.subscription)!==expected.subscriptionId||
    stripeObjectId(details.subscription_item||line.subscription_item)!==subscription.items.data[0].id||
    (details.proration!==false&&line.proration!==false)||details.proration===true||line.proration===true||
    line.amount!==offer.totalCents||line.quantity!==1||line.currency!=="usd"||
    seconds(line.period?.start)!==windows[0].periodStart||
    seconds(line.period?.end)!==windows[windows.length-1].periodEnd)return null;
 return {invoiceId:invoice.id,paidAt:seconds(invoice.status_transitions.paid_at),
  periodStart:windows[0].periodStart,periodEnd:windows[windows.length-1].periodEnd,
  amountPaid:invoice.amount_paid,limitUses:offer.messages};
}
export function chargeMatchesPaidTerm(charge,expected){
 return Boolean(charge&&expected&&/^ch_[A-Za-z0-9]+$/.test(expected.chargeId||"")&&
  charge.id===expected.chargeId&&charge.object==="charge"&&charge.livemode===expected.live&&
  stripeObjectId(charge.customer)===expected.customerId&&charge.currency==="usd"&&
  charge.status==="succeeded"&&charge.paid===true&&charge.captured===true&&
  charge.amount===expected.amountPaid&&charge.amount_captured===expected.amountPaid&&
  charge.amount_refunded===0&&charge.refunded===false&&charge.disputed===false);
}
export function invoicePaymentIntentId(invoice,payments){
 const legacy=stripeObjectId(invoice?.payment_intent);
 if(/^pi_[A-Za-z0-9]+$/.test(legacy))return legacy;
 if(payments?.has_more!==false||!Array.isArray(payments.data))return null;
 const paid=payments.data.filter(p=>p.status==="paid");
 if(paid.length!==1)return null;
 const p=paid[0],id=stripeObjectId(p.payment?.payment_intent);
 return stripeObjectId(p.invoice)===invoice.id&&p.livemode===invoice.livemode&&
  p.amount_paid===invoice.amount_paid&&p.currency==="usd"&&p.payment?.type==="payment_intent"&&
  /^pi_[A-Za-z0-9]+$/.test(id)?id:null;
}
