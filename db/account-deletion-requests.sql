CREATE TABLE IF NOT EXISTS public.account_deletion_requests (
 request_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 clerk_user_id text NOT NULL UNIQUE,
 verified_email text NOT NULL,
 requested_at timestamptz NOT NULL DEFAULT now()
);
