-- The usual price of a service that is on offer. Empty means there is no offer.
ALTER TABLE public.services ADD COLUMN IF NOT EXISTS original_price_inr numeric;
