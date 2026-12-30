-- Jobs posted by shops and service partners, and the people who applied.
CREATE TABLE IF NOT EXISTS public.jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  retailer_id uuid REFERENCES public.retailer_profiles(id) ON DELETE CASCADE,
  provider_id uuid REFERENCES public.service_provider_profiles(id) ON DELETE CASCADE,
  title varchar(80) NOT NULL,
  description text NOT NULL DEFAULT '',
  job_type varchar(20) NOT NULL DEFAULT 'full_time' CHECK (job_type IN ('full_time','part_time','temporary','internship')),
  pay_min integer CHECK (pay_min >= 0),
  pay_max integer CHECK (pay_max >= pay_min),
  pay_per varchar(10) NOT NULL DEFAULT 'month' CHECK (pay_per IN ('month','day','hour')),
  openings integer NOT NULL DEFAULT 1 CHECK (openings BETWEEN 1 AND 500),
  status varchar(10) NOT NULL DEFAULT 'open' CHECK (status IN ('open','closed','removed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((retailer_id IS NULL) <> (provider_id IS NULL))
);
CREATE TABLE IF NOT EXISTS public.job_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id uuid NOT NULL REFERENCES public.jobs(id) ON DELETE CASCADE,
  customer_id uuid NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  full_name varchar(100) NOT NULL,
  phone varchar(15) NOT NULL,
  note text NOT NULL DEFAULT '',
  status varchar(12) NOT NULL DEFAULT 'new' CHECK (status IN ('new','contacted','hired','rejected')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (job_id, customer_id)
);
CREATE INDEX IF NOT EXISTS jobs_open_idx ON public.jobs(status, created_at DESC);
CREATE INDEX IF NOT EXISTS jobs_retailer_idx ON public.jobs(retailer_id);
CREATE INDEX IF NOT EXISTS jobs_provider_idx ON public.jobs(provider_id);
CREATE INDEX IF NOT EXISTS job_applications_customer_idx ON public.job_applications(customer_id);
-- Only Needora's own server reads and writes these: applications hold phone numbers.
ALTER TABLE public.jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_applications ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.jobs, public.job_applications FROM anon, authenticated;
GRANT ALL ON public.jobs, public.job_applications TO service_role;
NOTIFY pgrst, 'reload schema';
