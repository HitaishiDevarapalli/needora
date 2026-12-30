-- Event registration with an optional entry fee. Adds to the database only, and is safe to run twice.
ALTER TABLE public.events ADD COLUMN IF NOT EXISTS price_inr numeric(10,2) NOT NULL DEFAULT 0 CHECK (price_inr >= 0);

CREATE TABLE IF NOT EXISTS public.event_registrations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  -- Payment records must outlive the event page, so an event with sign-ups cannot simply be deleted.
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE RESTRICT,
  user_id uuid NOT NULL REFERENCES public.customers(id) ON DELETE RESTRICT,
  full_name varchar(100) NOT NULL,
  phone varchar(16) NOT NULL,
  email varchar(200) NULL,
  people integer NOT NULL DEFAULT 1 CHECK (people BETWEEN 1 AND 10),
  amount_inr numeric(10,2) NOT NULL DEFAULT 0 CHECK (amount_inr >= 0),
  status varchar(20) NOT NULL DEFAULT 'registered' CHECK (status IN ('registered', 'pending', 'paid', 'refunded')),
  gateway_order_id text NULL UNIQUE,
  gateway_payment_id text NULL UNIQUE,
  -- Set when the same person paid a second time, so that payment can be refunded.
  extra_payment_id text NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (event_id, user_id)
);
CREATE INDEX IF NOT EXISTS event_registrations_user_idx ON public.event_registrations (user_id);

ALTER TABLE public.event_registrations ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.event_registrations FROM anon, authenticated;
GRANT SELECT ON public.event_registrations TO authenticated;
GRANT ALL ON public.event_registrations TO service_role;
DROP POLICY IF EXISTS "People read their own event registrations" ON public.event_registrations;
CREATE POLICY "People read their own event registrations" ON public.event_registrations
  FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));

NOTIFY pgrst, 'reload schema';
