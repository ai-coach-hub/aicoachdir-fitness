import type {VerifiedPrepaidSelection} from "./prepaidMembership.mjs";
export function stripeObjectId(x:unknown):string;
export function verifiedPrepaidInvoiceTerm(invoice:unknown,lines:unknown,subscription:unknown,expected:VerifiedPrepaidSelection):{invoiceId:string;paidAt:string;periodStart:string;periodEnd:string;amountPaid:number;limitUses:number}|null;
export function chargeMatchesPaidTerm(charge:unknown,expected:{chargeId:string;customerId:string;amountPaid:number;live:boolean}):boolean;
export function invoicePaymentIntentId(invoice:unknown,payments:unknown):string|null;
