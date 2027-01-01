CREATE TABLE public.coach_personal (
 member_id text NOT NULL,
 coach text NOT NULL CHECK (coach IN ('fitness','budget','life','career')),
 slot text NOT NULL CHECK (slot IN ('profile','workouts') OR slot ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'),
 details jsonb NOT NULL CHECK(jsonb_typeof(details)='object'),
 version integer NOT NULL DEFAULT 1,
 updated_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(member_id,coach,slot)
);
ALTER TABLE public.coach_personal ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.coach_personal FROM PUBLIC;
