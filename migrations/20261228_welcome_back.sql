CREATE TABLE public.coach_welcome_trials (
  clerk_user_id text PRIMARY KEY,
  email text NOT NULL UNIQUE CHECK (email=lower(trim(email))),
  identity_key text NOT NULL UNIQUE,
  customer_id text NOT NULL UNIQUE,
  subscription_id text NOT NULL UNIQUE,
  last_ended_at timestamptz NOT NULL,
  started_at timestamptz NOT NULL DEFAULT date_trunc('milliseconds',now()),
  terms_version text NOT NULL,
  consent text NOT NULL,
  CHECK (started_at >= last_ended_at + interval '1440 hours')
);
CREATE VIEW public.coach_matching_trials AS
  SELECT t.clerk_user_id,t.email,t.started_at,false AS welcome
  FROM public.coach_trials t
  WHERE NOT EXISTS (SELECT 1 FROM public.fitness_memberships m
                    WHERE m.email=t.email OR m.clerk_user_id=t.clerk_user_id)
  UNION ALL
  SELECT w.clerk_user_id,w.email,w.started_at,true
  FROM public.coach_welcome_trials w JOIN public.fitness_memberships m
    ON m.clerk_user_id=w.clerk_user_id AND m.email=w.email
    AND m.stripe_customer_id=w.customer_id AND m.stripe_subscription_id=w.subscription_id
  WHERE NOT m.access_active AND m.stripe_status='canceled'
    AND NOT EXISTS (SELECT 1 FROM public.fitness_memberships other
                    WHERE other.clerk_user_id=w.clerk_user_id AND other.email<>w.email);
CREATE OR REPLACE VIEW public.coach_tool_members AS
  SELECT clerk_user_id,email,access_active,created_at FROM public.fitness_memberships WHERE access_active
  UNION ALL
  SELECT t.clerk_user_id,t.email,true,t.started_at FROM public.coach_matching_trials t
  WHERE now() >= t.started_at AND now() < t.started_at + interval '168 hours';
