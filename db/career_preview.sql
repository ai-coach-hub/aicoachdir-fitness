-- Apply only to an isolated, synthetic-data Career preview database.
BEGIN;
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
CREATE INDEX career_chat_thread_idx ON career_chat_turns(member_id,thread_id,created_at);
CREATE TABLE career_preview_allowances (
  member_id text PRIMARY KEY,
  max_requests integer NOT NULL CHECK (max_requests BETWEEN 1 AND 20),
  reserved_count integer NOT NULL DEFAULT 0 CHECK (reserved_count >= 0 AND reserved_count <= max_requests)
);
-- Atomic reservation; retries or concurrent requests cannot exceed the manually assigned cap.
CREATE FUNCTION career_preview_reserve(p_member text,p_request uuid,p_thread uuid,p_question text)
RETURNS text LANGUAGE plpgsql AS $$
BEGIN
  PERFORM 1 FROM career_preview_allowances WHERE member_id=p_member FOR UPDATE;
  IF NOT FOUND THEN RETURN 'blocked'; END IF;
  IF EXISTS (SELECT 1 FROM career_chat_turns WHERE member_id=p_member AND request_id=p_request) THEN
    RETURN 'duplicate';
  END IF;
  UPDATE career_preview_allowances SET reserved_count=reserved_count+1
    WHERE member_id=p_member AND reserved_count<max_requests;
  IF NOT FOUND THEN RETURN 'blocked'; END IF;
  INSERT INTO career_chat_turns(member_id,request_id,thread_id,question,status)
    VALUES(p_member,p_request,p_thread,p_question,'reserved');
  RETURN 'reserved';
END;
$$;
COMMIT;
