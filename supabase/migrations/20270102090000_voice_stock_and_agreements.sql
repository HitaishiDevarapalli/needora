-- Stock counted in kilos, litres, bags or pieces, and service agreements a partner writes and a customer accepts.

-- 1. Stock -----------------------------------------------------------------------------------------
DROP TRIGGER IF EXISTS needora_stock_history ON public.products;
ALTER TABLE public.products ALTER COLUMN stock_qty TYPE numeric(14,3) USING stock_qty::numeric;
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS stock_unit text,
  -- How many of stock_unit one bag, box or carton holds, such as {"bag": 50}.
  ADD COLUMN IF NOT EXISTS pack_sizes jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS low_stock numeric(14,3);
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'products_low_stock_check') THEN
    ALTER TABLE public.products ADD CONSTRAINT products_low_stock_check CHECK (low_stock IS NULL OR low_stock >= 0);
  END IF;
END $$;

-- The first count of a product has nothing before it.
ALTER TABLE public.inventory_stock_history
  ALTER COLUMN previous_qty TYPE numeric(14,3) USING previous_qty::numeric,
  ALTER COLUMN new_qty TYPE numeric(14,3) USING new_qty::numeric,
  ALTER COLUMN previous_qty DROP NOT NULL,
  ALTER COLUMN new_qty DROP NOT NULL,
  ADD COLUMN IF NOT EXISTS note text,
  ADD COLUMN IF NOT EXISTS undone_at timestamptz;
CREATE INDEX IF NOT EXISTS inventory_stock_history_shop_time ON public.inventory_stock_history (retailer_id, created_at DESC);

-- Every change to a count is written down here, including online orders and edits on the product page.
CREATE OR REPLACE FUNCTION public.needora_log_stock() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NEW.stock_qty IS DISTINCT FROM OLD.stock_qty THEN
    INSERT INTO public.inventory_stock_history (product_id, retailer_id, previous_qty, new_qty, change_reason, changed_by, note)
    VALUES (NEW.id, NEW.retailer_id, OLD.stock_qty, NEW.stock_qty,
      coalesce(nullif(current_setting('needora.stock_reason', true), ''), 'other'),
      nullif(current_setting('needora.stock_user', true), '')::uuid,
      nullif(current_setting('needora.stock_note', true), ''));
  END IF;
  RETURN NULL;
END $$;
REVOKE ALL ON FUNCTION public.needora_log_stock() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER needora_stock_history AFTER UPDATE OF stock_qty ON public.products FOR EACH ROW EXECUTE FUNCTION public.needora_log_stock();

-- Adds, takes away or sets a count in one step, so an online order at the same moment is never lost.
CREATE OR REPLACE FUNCTION public.needora_change_stock(
  p_product_id uuid, p_retailer_id uuid, p_user_id uuid, p_move text, p_quantity numeric, p_unit text DEFAULT NULL, p_note text DEFAULT NULL
) RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE
  v_row public.products;
  v_new numeric;
BEGIN
  IF p_move NOT IN ('in', 'out', 'set') OR p_quantity IS NULL OR p_quantity < 0 OR p_quantity > 10000000 THEN RAISE EXCEPTION 'BAD_CHANGE'; END IF;
  SELECT * INTO v_row FROM public.products WHERE id = p_product_id AND retailer_id = p_retailer_id AND is_active FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'NO_PRODUCT'; END IF;
  IF p_move = 'out' AND v_row.stock_qty IS NULL THEN RAISE EXCEPTION 'NOT_COUNTED'; END IF;
  v_new := CASE p_move WHEN 'in' THEN coalesce(v_row.stock_qty, 0) + p_quantity WHEN 'out' THEN v_row.stock_qty - p_quantity ELSE p_quantity END;
  IF v_new < 0 THEN RAISE EXCEPTION 'NOT_ENOUGH'; END IF;
  PERFORM set_config('needora.stock_reason', p_move, true), set_config('needora.stock_user', p_user_id::text, true), set_config('needora.stock_note', coalesce(left(p_note, 300), ''), true);
  UPDATE public.products SET stock_qty = v_new, stock_unit = coalesce(p_unit, stock_unit), in_stock = v_new > 0, is_available = v_new > 0
    WHERE id = v_row.id RETURNING * INTO v_row;
  PERFORM set_config('needora.stock_reason', '', true), set_config('needora.stock_user', '', true), set_config('needora.stock_note', '', true);
  RETURN jsonb_build_object('id', v_row.id, 'name', v_row.product_name, 'quantity', v_row.stock_qty, 'unit', v_row.stock_unit, 'low', v_row.low_stock);
END $$;

-- Takes one change back, keeping everything that happened after it.
CREATE OR REPLACE FUNCTION public.needora_undo_stock(p_history_id uuid, p_retailer_id uuid, p_user_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE
  v_change public.inventory_stock_history;
  v_row public.products;
  v_new numeric;
BEGIN
  SELECT * INTO v_change FROM public.inventory_stock_history WHERE id = p_history_id AND retailer_id = p_retailer_id FOR UPDATE;
  IF NOT FOUND OR v_change.undone_at IS NOT NULL OR v_change.change_reason NOT IN ('in', 'out', 'set') OR v_change.new_qty IS NULL THEN RAISE EXCEPTION 'CANNOT_UNDO'; END IF;
  SELECT * INTO v_row FROM public.products WHERE id = v_change.product_id AND retailer_id = p_retailer_id AND is_active FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'NO_PRODUCT'; END IF;
  IF v_row.stock_qty IS NULL THEN RAISE EXCEPTION 'CANNOT_UNDO'; END IF;
  v_new := v_row.stock_qty - (v_change.new_qty - coalesce(v_change.previous_qty, 0));
  IF v_new < 0 THEN RAISE EXCEPTION 'NOT_ENOUGH'; END IF;
  -- A first count that is taken back leaves the product uncounted again.
  IF v_change.previous_qty IS NULL AND v_new = 0 THEN v_new := NULL; END IF;
  PERFORM set_config('needora.stock_reason', 'undo', true), set_config('needora.stock_user', p_user_id::text, true);
  UPDATE public.products SET stock_qty = v_new, in_stock = v_new IS NULL OR v_new > 0, is_available = v_new IS NULL OR v_new > 0
    WHERE id = v_row.id RETURNING * INTO v_row;
  PERFORM set_config('needora.stock_reason', '', true), set_config('needora.stock_user', '', true);
  UPDATE public.inventory_stock_history SET undone_at = now() WHERE id = v_change.id;
  RETURN jsonb_build_object('id', v_row.id, 'name', v_row.product_name, 'quantity', v_row.stock_qty, 'unit', v_row.stock_unit, 'low', v_row.low_stock);
END $$;
REVOKE ALL ON FUNCTION public.needora_change_stock(uuid, uuid, uuid, text, numeric, text, text), public.needora_undo_stock(uuid, uuid, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.needora_change_stock(uuid, uuid, uuid, text, numeric, text, text), public.needora_undo_stock(uuid, uuid, uuid) TO service_role;
GRANT SELECT, INSERT, UPDATE ON public.inventory_stock_history TO service_role;

-- 2. Service agreements ----------------------------------------------------------------------------
-- A partner can write one for a booking, or for a customer who isn't on Needora yet.
ALTER TABLE public.service_matching_agreements
  ALTER COLUMN appointment_id DROP NOT NULL,
  ALTER COLUMN customer_id DROP NOT NULL,
  ALTER COLUMN agreed_inspection_fee_inr SET DEFAULT 0,
  ADD COLUMN IF NOT EXISTS title text,
  ADD COLUMN IF NOT EXISTS customer_name text,
  ADD COLUMN IF NOT EXISTS customer_phone text,
  ADD COLUMN IF NOT EXISTS customer_address text,
  ADD COLUMN IF NOT EXISTS scope text,
  ADD COLUMN IF NOT EXISTS not_included text,
  ADD COLUMN IF NOT EXISTS start_date date,
  ADD COLUMN IF NOT EXISTS end_date date,
  ADD COLUMN IF NOT EXISTS advance_inr numeric(12,2) NOT NULL DEFAULT 0 CHECK (advance_inr >= 0),
  ADD COLUMN IF NOT EXISTS payment_terms text,
  ADD COLUMN IF NOT EXISTS warranty text,
  ADD COLUMN IF NOT EXISTS terms text,
  ADD COLUMN IF NOT EXISTS accepted_name text,
  ADD COLUMN IF NOT EXISTS answered_at timestamptz,
  ADD COLUMN IF NOT EXISTS answer_note text,
  ADD COLUMN IF NOT EXISTS share_code uuid NOT NULL DEFAULT gen_random_uuid();
CREATE UNIQUE INDEX IF NOT EXISTS service_matching_agreements_share_code ON public.service_matching_agreements (share_code);
CREATE INDEX IF NOT EXISTS service_matching_agreements_customer ON public.service_matching_agreements (customer_id, created_at DESC);
ALTER TABLE public.service_matching_agreements DROP CONSTRAINT IF EXISTS service_matching_agreements_agreement_status_check;
ALTER TABLE public.service_matching_agreements ADD CONSTRAINT service_matching_agreements_agreement_status_check
  CHECK (agreement_status IN ('proposed', 'accepted', 'declined', 'completed', 'cancelled'));
-- Only the server writes agreements, so nobody can mark the other side's answer.
REVOKE ALL ON public.service_matching_agreements FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.service_matching_agreements TO service_role;
NOTIFY pgrst, 'reload schema';
