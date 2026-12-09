import type {BillingMonths,Tier} from "./prepaidMembership.mjs";
export type PrepaidMonths=Exclude<BillingMonths,1>;
export type PrepaidCatalog=Readonly<Record<`${Tier}_${PrepaidMonths}`,string>>;
export function parseBillingMonths(value:unknown):BillingMonths|null;
export function parsePrepaidCatalog(raw:unknown):PrepaidCatalog|null;
export function billingMetadataMatches(metadata:unknown,tier:string,months:BillingMonths,priceId:string,acceptanceId:string):boolean;
export const SANDBOX_PREPAID_PRICE_IDS:PrepaidCatalog;
export function prepaidTermsSelection(tier:unknown,months:unknown):{plan:string;price:string;includedUses:number;disclosure:string}|null;
