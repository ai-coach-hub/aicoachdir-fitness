-- Applied to the verified Neon production branch on 2026-12-09 after isolated validation and owner approval.
BEGIN;
CREATE TABLE IF NOT EXISTS public.ai_prepaid_paid_terms (
 invoice_id text PRIMARY KEY CHECK(invoice_id ~ '^in_[A-Za-z0-9]+$'),
 stripe_subscription_id text NOT NULL CHECK(stripe_subscription_id ~ '^sub_[A-Za-z0-9]+$'),
 stripe_customer_id text NOT NULL CHECK(stripe_customer_id ~ '^cus_[A-Za-z0-9]+$'),
 stripe_price_id text NOT NULL CHECK(stripe_price_id ~ '^price_[A-Za-z0-9]+$'),
 stripe_charge_id text NOT NULL UNIQUE CHECK(stripe_charge_id ~ '^ch_[A-Za-z0-9]+$'),
 member_key text NOT NULL CHECK(member_key ~ '^member_[a-f0-9]{64}$'),
 tier text NOT NULL CHECK(tier IN ('starter','growth','premium','elite')),
 billing_months integer NOT NULL CHECK(billing_months IN (3,6,12)),
 period_start timestamptz NOT NULL,
 period_end timestamptz NOT NULL,
 paid_at timestamptz NOT NULL,
 amount_paid integer NOT NULL CHECK(amount_paid > 0),
 monthly_limit integer NOT NULL CHECK(monthly_limit BETWEEN 1 AND 10000),
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(stripe_subscription_id,period_start),
 CHECK(period_end > period_start AND period_end-period_start <= INTERVAL '367 days'),
 CHECK((tier='starter' AND monthly_limit=100) OR (tier='growth' AND monthly_limit=200) OR
       (tier='premium' AND monthly_limit=400) OR (tier='elite' AND monthly_limit=600))
);
CREATE INDEX IF NOT EXISTS ai_prepaid_paid_terms_member_period_idx ON public.ai_prepaid_paid_terms(member_key,period_end);
REVOKE ALL ON public.ai_prepaid_paid_terms FROM PUBLIC;
COMMIT;
