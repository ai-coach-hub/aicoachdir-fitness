-- One-time snapshot. Never refresh from later cancellations.
CREATE TABLE public.coach_early_supporters (
  clerk_user_id text PRIMARY KEY,
  customer_id text NOT NULL UNIQUE,
  subscription_id text NOT NULL UNIQUE,
  UNIQUE(clerk_user_id,customer_id,subscription_id)
);
INSERT INTO public.coach_early_supporters(clerk_user_id,customer_id,subscription_id)
  SELECT clerk_user_id,stripe_customer_id,stripe_subscription_id FROM public.fitness_memberships
  WHERE stripe_status='canceled' AND NOT access_active
    AND updated_at <= timestamptz '2026-12-28 20:43:13.218+00'
    AND clerk_user_id IS NOT NULL AND stripe_customer_id IS NOT NULL AND stripe_subscription_id IS NOT NULL;
ALTER TABLE public.coach_welcome_trials
  ADD CONSTRAINT early_supporter_only FOREIGN KEY(clerk_user_id,customer_id,subscription_id)
    REFERENCES public.coach_early_supporters(clerk_user_id,customer_id,subscription_id),
  ADD CONSTRAINT early_supporter_end CHECK(last_ended_at <= timestamptz '2026-12-28 20:43:13.218+00');
