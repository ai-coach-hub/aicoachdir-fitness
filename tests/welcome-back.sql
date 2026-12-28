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
    INSERT INTO fitness_memberships(email,clerk_user_id,stripe_customer_id,stripe_subscription_id,stripe_status,access_active)
      VALUES(k||'@example.invalid',k,'cus_'||k,'sub_'||k,'canceled',false);
    INSERT INTO coach_trials(clerk_user_id,email,identity_key,terms_version,consent,started_at)
      VALUES(k,k||'@example.invalid',k,'test','test',now()-interval '90 days');
    -- A canceled account alone cannot enroll, even through a direct insert.
    BEGIN
    INSERT INTO coach_welcome_trials(clerk_user_id,email,identity_key,customer_id,subscription_id,last_ended_at,terms_version,consent,started_at)
      VALUES(k,k||'@example.invalid',k,'cus_'||k,'sub_'||k,least(t-interval '1440 hours',timestamptz '2026-12-01 00:00:00+00'),'test','test',t);
      RAISE EXCEPTION 'uninvited cancellation accepted';
    EXCEPTION WHEN foreign_key_violation THEN NULL;
    END;
    BEGIN
      INSERT INTO coach_early_supporters VALUES(k,'cus_'||k,'sub_'||k);
      RAISE EXCEPTION 'customer outside frozen history accepted';
    EXCEPTION WHEN foreign_key_violation THEN NULL;
    END;
    INSERT INTO coach_supporter_history VALUES('cus_'||k,'sub_'||k,timestamptz '2026-09-01');
    INSERT INTO coach_early_supporters VALUES(k,'cus_'||k,'sub_'||k);
    BEGIN
    INSERT INTO coach_welcome_trials(clerk_user_id,email,identity_key,customer_id,subscription_id,last_ended_at,terms_version,consent,started_at)
      VALUES(k,k||'@example.invalid',k,'cus_'||k,'sub_new_'||k,least(t-interval '1440 hours',timestamptz '2026-12-01 00:00:00+00'),'test','test',t);
      RAISE EXCEPTION 'replacement subscription accepted';
    EXCEPTION WHEN foreign_key_violation THEN NULL;
    END;
    INSERT INTO coach_welcome_trials(clerk_user_id,email,identity_key,customer_id,subscription_id,last_ended_at,terms_version,consent,started_at)
      VALUES(k,k||'@example.invalid',k,'cus_'||k,'sub_'||k,least(t-interval '1440 hours',timestamptz '2026-12-01 00:00:00+00'),'test','test',t);
    INSERT INTO coach_welcome_trials SELECT * FROM coach_welcome_trials WHERE clerk_user_id=k ON CONFLICT DO NOTHING;
    IF FOUND THEN RAISE EXCEPTION 'duplicate enrollment'; END IF;
    IF NOT EXISTS (SELECT FROM coach_tool_members WHERE clerk_user_id=k) THEN RAISE EXCEPTION 'tools unavailable'; END IF;
    FOR i IN 1..30 LOOP
      coach_name := (ARRAY['fitness','budgeting','life','career'])[1+(i-1)%4];
      req := 'trial_test_message_'||i;
      IF shared_ai_reserve(k,'welcome_week_v1',t,endpoint,30,req,coach_name)<>'reserved' THEN RAISE EXCEPTION 'reserve %',i; END IF;
      IF shared_ai_settle(k,'welcome_week_v1',t,req,'completed')<>'completed' THEN RAISE EXCEPTION 'settle %',i; END IF;
    END LOOP;
    IF shared_ai_reserve(k,'welcome_week_v1',t,endpoint,30,req,'life')<>'duplicate_completed' THEN RAISE EXCEPTION 'duplicate'; END IF;
    IF shared_ai_reserve(k,'welcome_week_v1',t,endpoint,30,'trial_test_message_31','fitness')<>'exhausted' THEN RAISE EXCEPTION 'cap'; END IF;
    UPDATE fitness_memberships SET stripe_status='active',access_active=true WHERE clerk_user_id=k;
    IF EXISTS (SELECT FROM coach_matching_trials WHERE clerk_user_id=k) THEN RAISE EXCEPTION 'paid precedence'; END IF;
    UPDATE fitness_memberships SET stripe_status='unpaid',access_active=false WHERE clerk_user_id=k;
    IF EXISTS (SELECT FROM coach_tool_members WHERE clerk_user_id=k) THEN RAISE EXCEPTION 'debt'; END IF;
    UPDATE fitness_memberships SET stripe_status='canceled' WHERE clerk_user_id=k;
    UPDATE coach_welcome_trials SET started_at=now()-interval '168 hours',last_ended_at=least(now()-interval '1700 hours',timestamptz '2026-12-01 00:00:00+00') WHERE clerk_user_id=k;
    IF EXISTS (SELECT FROM coach_tool_members WHERE clerk_user_id=k) THEN RAISE EXCEPTION 'expired tools'; END IF;
    IF shared_ai_reserve(k,'welcome_week_v1',now()-interval '168 hours',now(),30,req,'career')<>'invalid' THEN RAISE EXCEPTION 'expiry'; END IF;
    RAISE EXCEPTION SQLSTATE 'Z9001' USING MESSAGE='discard synthetic records';
  EXCEPTION WHEN SQLSTATE 'Z9001' THEN NULL;
  END;
  IF EXISTS (SELECT FROM coach_trials WHERE clerk_user_id=k) THEN RAISE EXCEPTION 'cleanup'; END IF;
END $test$;
