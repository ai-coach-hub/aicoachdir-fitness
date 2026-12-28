-- Only populate from the reviewed, private launch snapshot. Never sync future cancellations.
CREATE TABLE public.coach_supporter_history (
  customer_id text PRIMARY KEY,
  subscription_id text UNIQUE NOT NULL,
  ended_at timestamptz NOT NULL CHECK(ended_at <= timestamptz '2026-12-28 20:43:13.218+00'),
  UNIQUE(customer_id,subscription_id)
);
-- Import verified Stripe pairs before applying this constraint.
ALTER TABLE public.coach_early_supporters ADD CONSTRAINT frozen_supporter_history
  FOREIGN KEY(customer_id,subscription_id) REFERENCES public.coach_supporter_history(customer_id,subscription_id);
