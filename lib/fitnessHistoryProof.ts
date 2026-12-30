import { createHmac, timingSafeEqual } from "node:crypto";

// A short-lived proof from the authenticated history read avoids exporting every
// conversation a second time when the same account manages one of those rows.
export function fitnessHistoryProof(owner:string,id:string,expiry=Date.now()+15*60_000) {
  const secret=process.env.PICKAXE_WORKSPACE_API_TOKEN?.trim();
  if(!secret)return "";
  const mac=createHmac("sha256",secret)
    .update(JSON.stringify(["fitness-history-v1",owner,id,expiry])).digest("hex");
  return expiry+"."+mac;
}
export function ownsFitnessThread(owner:string,id:string,value:unknown) {
  if(typeof value!=="string"||!/^\d{13}\.[a-f0-9]{64}$/.test(value))return false;
  const expiry=Number(value.split(".")[0]);
  if(expiry<=Date.now())return false;
  const expected=fitnessHistoryProof(owner,id,expiry);
  return !!expected && timingSafeEqual(Buffer.from(expected),Buffer.from(value));
}
