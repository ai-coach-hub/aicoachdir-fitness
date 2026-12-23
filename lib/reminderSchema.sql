CREATE TABLE IF NOT EXISTS coach_reminders (
  endpoint text PRIMARY KEY,
  member_id text NOT NULL,
  subscription jsonb NOT NULL,
  rules jsonb NOT NULL,
  zone text NOT NULL,
  revision uuid UNIQUE NOT NULL,
  delivered jsonb NOT NULL DEFAULT '{}',
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS coach_reminders_member ON coach_reminders(member_id);
ALTER TABLE coach_reminders ENABLE ROW LEVEL SECURITY;
