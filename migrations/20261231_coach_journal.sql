CREATE TABLE public.coach_journal_entries (
 member_id text NOT NULL,
 kind text NOT NULL CHECK (kind IN ('resume','practice','daily','plan','reflection','interview')),
 entry_id text NOT NULL,
 created_day date NOT NULL,
 payload jsonb NOT NULL CHECK (jsonb_typeof(payload)='object'),
 version integer NOT NULL DEFAULT 1,
 created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(member_id,kind,entry_id)
);
ALTER TABLE public.coach_journal_entries ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.coach_journal_entries FROM PUBLIC;
