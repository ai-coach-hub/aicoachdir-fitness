CREATE TABLE public.coach_trials (
  clerk_user_id text PRIMARY KEY,
  email text NOT NULL UNIQUE,
  identity_key text NOT NULL UNIQUE,
  started_at timestamptz NOT NULL DEFAULT date_trunc('milliseconds',now()),
  terms_version text NOT NULL,
  consent text NOT NULL,
  CHECK (email=lower(trim(email)))
);
CREATE VIEW public.coach_tool_members AS
  SELECT clerk_user_id,email,access_active,created_at FROM public.fitness_memberships WHERE access_active
  UNION ALL
  SELECT t.clerk_user_id,t.email,true,t.started_at FROM public.coach_trials t
  WHERE now() >= t.started_at AND now() < t.started_at + interval '168 hours'
    AND NOT EXISTS (SELECT 1 FROM public.fitness_memberships m
                    WHERE m.email=t.email OR m.clerk_user_id=t.clerk_user_id);
