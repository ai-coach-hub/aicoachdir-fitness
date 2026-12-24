CREATE TABLE IF NOT EXISTS member_progress (
  member_id text NOT NULL,
  kind text NOT NULL CHECK (kind IN ('habit','check','goal','application','target')),
  item_key text NOT NULL,
  label text NOT NULL DEFAULT '',
  score integer NOT NULL DEFAULT 0,
  prep integer NOT NULL DEFAULT 0,
  created_day date NOT NULL,
  changed_day date NOT NULL,
  version integer NOT NULL DEFAULT 1,
  PRIMARY KEY(member_id,kind,item_key)
);
ALTER TABLE member_progress ENABLE ROW LEVEL SECURITY;
