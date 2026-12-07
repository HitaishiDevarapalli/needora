-- Email/password and phone OTP identities share the same auth.users UUID.
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS email text;
ALTER TABLE public.customers ALTER COLUMN mobile_number DROP NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS customers_email_unique
  ON public.customers (lower(email)) WHERE email IS NOT NULL;

-- Authorization roles belong to the protected admin profile.
ALTER TABLE public.admin_users ADD COLUMN IF NOT EXISTS role_key varchar(60)
  NOT NULL DEFAULT 'admin'
  CHECK (role_key IN ('super_admin', 'admin', 'moderator', 'content_manager', 'verification_manager'));

UPDATE public.customers AS customer
SET email = identity.email
FROM auth.users AS identity
WHERE identity.id = customer.id AND customer.email IS NULL;
