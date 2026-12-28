import {membershipDb} from "./fitnessMembershipDb";
import {sharedUsageGateEnabled} from "./sharedUsageMeter";
import {trialIdentity,trialVersion,trialConsent} from "./trialOffer";

export function trialsEnabled(){
  return process.env.VERCEL_ENV==="production" && sharedUsageGateEnabled() &&
    process.env.LIFE_COACH_LIVE_ENABLED==="true" && process.env.CAREER_COACH_LIVE_ENABLED==="true" &&
    !!process.env.PICKAXE_CAREER_COACH_DEPLOYMENT_TOKEN?.trim() &&
    !!process.env.PICKAXE_LIFE_COACH_DEPLOYMENT_TOKEN?.trim() &&
    (process.env.BUDGET_MEMBERSHIP_HANDOFF_SECRET?.trim().length ?? 0)>=32;
}

export async function trialFor(email:string,id?:string){
  if(!trialsEnabled())return null;
  const sql=membershipDb();
  const [row]=await sql`SELECT t.started_at, t.started_at + interval '168 hours' AS ends_at,
    now() >= t.started_at AND now() < t.started_at + interval '168 hours' AS active
    FROM public.coach_trials t WHERE email=${email}
    AND (${id??null}::text IS NULL OR clerk_user_id=${id??null})
    AND current_setting('neon.branch_id',true)='br-sparkling-glitter-aucpz59d'
    AND NOT EXISTS (SELECT 1 FROM fitness_memberships m WHERE m.email=t.email OR m.clerk_user_id=t.clerk_user_id)`;
  return row ? {active:row.active===true,start:new Date(row.started_at).toISOString(),end:new Date(row.ends_at).toISOString()} : null;
}

export async function enrollTrial(email:string,id:string,createdAt:number){
  if(!trialsEnabled() || !email || !id || !Number.isFinite(createdAt))return false;
  const sql=membershipDb();
  const rows=await sql`INSERT INTO public.coach_trials(clerk_user_id,email,identity_key,terms_version,consent)
    SELECT ${id},${email},${trialIdentity(email)},${trialVersion},${trialConsent}
    WHERE current_setting('neon.branch_id',true)='br-sparkling-glitter-aucpz59d'
    AND ${new Date(createdAt).toISOString()}::timestamptz >= '2026-12-28 20:22:00+00'::timestamptz
    AND NOT EXISTS (SELECT 1 FROM fitness_memberships WHERE email=${email} OR clerk_user_id=${id})
    ON CONFLICT DO NOTHING RETURNING started_at`;
  return rows.length===1;
}
