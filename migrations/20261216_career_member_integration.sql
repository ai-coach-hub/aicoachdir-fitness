BEGIN;
SET LOCAL lock_timeout='3s';
DO $$ BEGIN
 IF current_setting('neon.branch_id',true) IS DISTINCT FROM 'br-sparkling-glitter-aucpz59d' THEN RAISE EXCEPTION 'Wrong branch'; END IF;
END $$;
ALTER TABLE public.shared_ai_usage_requests
 DROP CONSTRAINT shared_ai_usage_requests_coach_check,
 ADD CONSTRAINT shared_ai_usage_requests_coach_check CHECK(coach IN ('fitness','budgeting','life','career')) NOT VALID;
DO $patch$
DECLARE source text;
BEGIN
 SELECT pg_get_functiondef('public.shared_ai_reserve(text,text,timestamptz,timestamptz,integer,text,text)'::regprocedure) INTO source;
 IF strpos(source,$old$p_coach NOT IN ('fitness','budgeting','life')$old$)=0 THEN
   RAISE EXCEPTION 'Unexpected wallet function. Review before applying.';
 END IF;
 EXECUTE replace(source,$old$p_coach NOT IN ('fitness','budgeting','life')$old$,$new$p_coach NOT IN ('fitness','budgeting','life','career')$new$);
END $patch$;
ALTER TABLE public.shared_ai_usage_requests VALIDATE CONSTRAINT shared_ai_usage_requests_coach_check;
CREATE TABLE career_plan_items (
  member_id text NOT NULL,
  id uuid NOT NULL,
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 500),
  kind text NOT NULL CHECK (kind IN ('goal','action')),
  target_date date,
  completed boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (member_id,id)
);
CREATE TABLE career_chat_turns (
  member_id text NOT NULL,
  request_id uuid NOT NULL,
  thread_id uuid NOT NULL,
  question text NOT NULL CHECK (char_length(question) BETWEEN 1 AND 6000),
  answer text,
  status text NOT NULL CHECK (status IN ('reserved','completed','uncertain')),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (member_id,request_id)
);

CREATE INDEX career_history_idx ON career_chat_turns(member_id,thread_id,created_at);
REVOKE ALL ON career_chat_turns,career_plan_items FROM PUBLIC;
COMMIT;
