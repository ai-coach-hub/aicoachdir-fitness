-- Retain the frozen supporter list, launch cutoff and one-time constraints.
ALTER TABLE public.coach_welcome_trials
  DROP CONSTRAINT coach_welcome_trials_check,
  ADD CONSTRAINT welcome_after_end CHECK (started_at >= last_ended_at);
