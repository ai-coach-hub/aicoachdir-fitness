CREATE TABLE IF NOT EXISTS coach_onboarding (
 member_id text PRIMARY KEY,
 focus text NOT NULL CHECK (focus IN ('fitness','budget','life','career','skip')),
 goal text NOT NULL DEFAULT '' CHECK (char_length(goal)<=180),
 pace integer NOT NULL DEFAULT 3 CHECK (pace BETWEEN 1 AND 7),
 updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE coach_onboarding ENABLE ROW LEVEL SECURITY;
