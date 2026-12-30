-- Sending notifications to phones and browsers. Adds to the database only, and is safe to run twice.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'notifications' AND column_name = 'pushed_at') THEN
    -- Everything already there counts as sent, so nobody gets a burst of old notices.
    ALTER TABLE public.notifications ADD COLUMN pushed_at timestamptz DEFAULT now();
    ALTER TABLE public.notifications ALTER COLUMN pushed_at DROP DEFAULT;
  END IF;
END $$;
CREATE INDEX IF NOT EXISTS notifications_waiting_push_idx ON public.notifications (created_at) WHERE pushed_at IS NULL;

-- One row: the website's own delivery keys, made by the server. Never readable from a browser.
CREATE TABLE IF NOT EXISTS public.push_keys (
  only_row boolean PRIMARY KEY DEFAULT true CHECK (only_row),
  public_key text NOT NULL,
  private_key text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.push_keys ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.push_keys FROM anon, authenticated;
NOTIFY pgrst, 'reload schema';
