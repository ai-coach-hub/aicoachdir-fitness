import {membershipDb} from "./fitnessMembershipDb";
import {trialsEnabled} from "./coachTrial";
import {stripeMode,stripeRequest} from "./stripeServer";
import {trialIdentity,trialVersion,trialConsent} from "./trialOffer";
import {welcomeEnd} from "./welcomeEligibility";

// Call only with the signed-in Clerk user's verified primary email.
// Older Pickaxe customers may have no website membership until their first visit.
export async function welcomeEligible(email:string,id:string,enroll=false){
  if(!email||!id||!trialsEnabled()||stripeMode()!=="live")return false;
  const sql=membershipDb(),identity=trialIdentity(email);
  const candidates=await sql`SELECT h.customer_id AS customer,h.subscription_id AS subscription,
      h.ended_at, m.email IS NOT NULL AS linked
    FROM public.coach_supporter_history h
    LEFT JOIN fitness_memberships m ON m.email=${email}
    WHERE current_setting('neon.branch_id',true)='br-sparkling-glitter-aucpz59d'
    AND h.ended_at<=now()-interval '1440 hours'
    AND (m.email IS NULL OR (m.clerk_user_id=${id} AND NOT m.access_active AND m.stripe_status='canceled'
      AND m.stripe_customer_id=h.customer_id AND m.stripe_subscription_id=h.subscription_id))
    AND NOT EXISTS (SELECT 1 FROM fitness_memberships f WHERE f.email<>${email}
      AND (f.clerk_user_id=${id} OR f.stripe_customer_id=h.customer_id OR f.stripe_subscription_id=h.subscription_id))
    AND NOT EXISTS (SELECT 1 FROM coach_early_supporters e WHERE
      (e.customer_id=h.customer_id OR e.clerk_user_id=${id})
      AND (e.customer_id<>h.customer_id OR e.clerk_user_id<>${id}))
    AND NOT EXISTS (SELECT 1 FROM coach_welcome_trials w WHERE w.clerk_user_id=${id}
      OR w.identity_key=${identity} OR w.customer_id=h.customer_id OR w.subscription_id=h.subscription_id)
    ORDER BY h.ended_at DESC`;
  if(!candidates.length)return false;
  let member=candidates[0];
  if(!member.linked){
    const customers=await stripeRequest("/customers?"+new URLSearchParams({email,limit:"100"}));
    if(!Array.isArray(customers.data)||customers.has_more!==false)return false;
    const ids=new Set(customers.data.filter(c=>c.livemode===true&&!c.deleted&&
      String(c.email).trim().toLowerCase()===email).map(c=>c.id));
    const match=candidates.find(c=>ids.has(c.customer));
    if(!match)return false;
    member=match;
  }
  const ended=await welcomeEnd(stripeRequest,email,member.customer,member.subscription);
  if(!ended||Date.parse(ended)>Date.parse("2026-12-28T20:43:13.218Z"))return false;
  if(!enroll)return true;

  // Never overwrite a paying member. Bind only upon explicit acceptance.
  const results=await sql.transaction([
    sql`INSERT INTO fitness_memberships(email,clerk_user_id,stripe_customer_id,stripe_subscription_id,
        stripe_status,access_active,last_event_type)
      SELECT ${email},${id},customer_id,subscription_id,'canceled',false,'verified_supporter_history'
      FROM coach_supporter_history WHERE customer_id=${member.customer} AND subscription_id=${member.subscription}
      AND NOT EXISTS (SELECT 1 FROM fitness_memberships WHERE clerk_user_id=${id}
        OR stripe_customer_id=${member.customer} OR stripe_subscription_id=${member.subscription})
      ON CONFLICT DO NOTHING`,
    sql`INSERT INTO coach_early_supporters(clerk_user_id,customer_id,subscription_id)
      SELECT clerk_user_id,stripe_customer_id,stripe_subscription_id FROM fitness_memberships
      WHERE email=${email} AND clerk_user_id=${id} AND NOT access_active AND stripe_status='canceled'
      AND stripe_customer_id=${member.customer} AND stripe_subscription_id=${member.subscription}
      ON CONFLICT DO NOTHING`,
    sql`INSERT INTO coach_welcome_trials
      (clerk_user_id,email,identity_key,customer_id,subscription_id,last_ended_at,terms_version,consent)
      SELECT m.clerk_user_id,m.email,${identity},e.customer_id,e.subscription_id,
        ${ended}::timestamptz,${trialVersion},${trialConsent} FROM fitness_memberships m
      JOIN coach_early_supporters e ON e.clerk_user_id=m.clerk_user_id
        AND e.customer_id=m.stripe_customer_id AND e.subscription_id=m.stripe_subscription_id
      WHERE m.email=${email} AND m.clerk_user_id=${id} AND NOT m.access_active AND m.stripe_status='canceled'
      AND e.customer_id=${member.customer} AND e.subscription_id=${member.subscription}
      AND NOT EXISTS (SELECT 1 FROM fitness_memberships WHERE clerk_user_id=${id} AND email<>${email})
      ON CONFLICT DO NOTHING RETURNING started_at`
  ]);
  return results[2].length===1;
}
