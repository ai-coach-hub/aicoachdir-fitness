import {membershipDb} from "./fitnessMembershipDb";
import {trialsEnabled} from "./coachTrial";
import {stripeMode,stripeRequest} from "./stripeServer";
import {trialIdentity,trialVersion,trialConsent} from "./trialOffer";
import {welcomeEnd} from "./welcomeEligibility";

export async function welcomeEligible(email:string,id:string,enroll=false){
  if(!email||!id||!trialsEnabled()||stripeMode()!=="live")return false;
  const sql=membershipDb(),identity=trialIdentity(email);
  const [member]=await sql`SELECT stripe_customer_id AS customer, stripe_subscription_id AS subscription
    FROM fitness_memberships m WHERE email=${email} AND clerk_user_id=${id}
    AND current_setting('neon.branch_id',true)='br-sparkling-glitter-aucpz59d'
    AND NOT access_active AND stripe_status='canceled'
    AND EXISTS (SELECT 1 FROM public.coach_early_supporters e WHERE e.clerk_user_id=m.clerk_user_id
      AND e.customer_id=m.stripe_customer_id AND e.subscription_id=m.stripe_subscription_id)
    AND NOT EXISTS (SELECT 1 FROM fitness_memberships WHERE clerk_user_id=${id} AND email<>${email})
    AND NOT EXISTS (SELECT 1 FROM coach_welcome_trials w WHERE w.clerk_user_id=${id}
      OR w.identity_key=${identity} OR w.customer_id=m.stripe_customer_id OR w.subscription_id=m.stripe_subscription_id)`;
  if(!member)return false;
  const ended=await welcomeEnd(stripeRequest,email,member.customer,member.subscription);
  // A later subscription on another Stripe customer cannot reopen the invitation.
  if(!ended||Date.parse(ended)>Date.parse("2026-12-28T20:43:13.218Z"))return false;
  if(!enroll)return true;
  const rows=await sql`INSERT INTO coach_welcome_trials
    (clerk_user_id,email,identity_key,customer_id,subscription_id,last_ended_at,terms_version,consent)
    SELECT clerk_user_id,email,${identity},stripe_customer_id,stripe_subscription_id,
      ${ended}::timestamptz,${trialVersion},${trialConsent} FROM fitness_memberships
    WHERE email=${email} AND clerk_user_id=${id} AND NOT access_active AND stripe_status='canceled'
    AND stripe_customer_id=${member.customer} AND stripe_subscription_id=${member.subscription}
    AND NOT EXISTS (SELECT 1 FROM fitness_memberships WHERE clerk_user_id=${id} AND email<>${email})
    ON CONFLICT DO NOTHING RETURNING started_at`;
  return rows.length===1;
}
