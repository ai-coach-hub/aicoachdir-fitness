-- Exercise real reservation and settlement functions inside a rolled-back subtransaction.
DO $test$
DECLARE
  k text := 'member_'||replace(gen_random_uuid()::text,'-','')||replace(gen_random_uuid()::text,'-','');
  t timestamptz := date_trunc('milliseconds',now())-interval '1 second';
  endpoint timestamptz := t + interval '168 hours';
  coach_name text;
  req text;
BEGIN
  BEGIN
    INSERT INTO coach_trials(clerk_user_id,email,identity_key,terms_version,consent,started_at)
      VALUES(k,k||'@example.invalid',k,'test','test',t);
    INSERT INTO coach_trials(clerk_user_id,email,identity_key,terms_version,consent)
      VALUES(k,k||'@example.invalid',k,'test','test') ON CONFLICT DO NOTHING;
    IF FOUND THEN RAISE EXCEPTION 'duplicate enrollment'; END IF;
    IF NOT EXISTS (SELECT FROM coach_tool_members WHERE clerk_user_id=k) THEN RAISE EXCEPTION 'tools unavailable'; END IF;
    FOR i IN 1..30 LOOP
      coach_name := (ARRAY['fitness','budgeting','life','career'])[1+(i-1)%4];
      req := 'trial_test_message_'||i;
      IF shared_ai_reserve(k,'trial_week_v1',t,endpoint,30,req,coach_name)<>'reserved' THEN RAISE EXCEPTION 'reserve %',i; END IF;
      IF shared_ai_settle(k,'trial_week_v1',t,req,'completed')<>'completed' THEN RAISE EXCEPTION 'settle %',i; END IF;
    END LOOP;
    IF shared_ai_reserve(k,'trial_week_v1',t,endpoint,30,req,'life')<>'duplicate_completed' THEN RAISE EXCEPTION 'duplicate'; END IF;
    IF shared_ai_reserve(k,'trial_week_v1',t,endpoint,30,'trial_test_message_31','fitness')<>'exhausted' THEN RAISE EXCEPTION 'cap'; END IF;
    UPDATE coach_trials SET started_at=now()-interval '168 hours' WHERE clerk_user_id=k;
    IF EXISTS (SELECT FROM coach_tool_members WHERE clerk_user_id=k) THEN RAISE EXCEPTION 'expired tools'; END IF;
    IF shared_ai_reserve(k,'trial_week_v1',now()-interval '168 hours',now(),30,req,'career')<>'invalid' THEN RAISE EXCEPTION 'expiry'; END IF;
    RAISE EXCEPTION SQLSTATE 'Z9001' USING MESSAGE='discard synthetic records';
  EXCEPTION WHEN SQLSTATE 'Z9001' THEN NULL;
  END;
  IF EXISTS (SELECT FROM coach_trials WHERE clerk_user_id=k) THEN RAISE EXCEPTION 'cleanup'; END IF;
END $test$;
