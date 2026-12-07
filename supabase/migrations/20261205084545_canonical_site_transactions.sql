ALTER TABLE public.product_cart_items
  ADD COLUMN IF NOT EXISTS variant_id uuid REFERENCES public.product_variants(id) ON DELETE CASCADE;
ALTER TABLE public.product_cart_items DROP CONSTRAINT IF EXISTS product_cart_items_customer_id_product_id_key;
ALTER TABLE public.product_cart_items ADD CONSTRAINT product_cart_items_customer_product_variant_key
  UNIQUE NULLS NOT DISTINCT (customer_id, product_id, variant_id);
CREATE INDEX IF NOT EXISTS product_cart_items_variant_id_idx ON public.product_cart_items(variant_id);

ALTER TABLE public.order_items
  ADD COLUMN IF NOT EXISTS variant_id uuid REFERENCES public.product_variants(id) ON DELETE RESTRICT,
  ADD COLUMN IF NOT EXISTS variant_name text;
CREATE INDEX IF NOT EXISTS order_items_variant_id_idx ON public.order_items(variant_id);

CREATE TABLE IF NOT EXISTS public.order_status_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  previous_status varchar(30),
  new_status varchar(30) NOT NULL,
  changed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS order_status_logs_order_id_idx ON public.order_status_logs(order_id);
CREATE INDEX IF NOT EXISTS order_status_logs_changed_by_idx ON public.order_status_logs(changed_by);

CREATE TABLE IF NOT EXISTS public.order_checkout_requests (
  customer_id uuid NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  request_key uuid NOT NULL,
  payload_hash text NOT NULL,
  response jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (customer_id, request_key)
);
ALTER TABLE public.order_status_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_checkout_requests ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.order_status_logs, public.order_checkout_requests FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.order_status_logs, public.order_checkout_requests TO service_role;

ALTER TABLE public.customer_enquiries
  ADD COLUMN IF NOT EXISTS preferred_time text,
  ADD COLUMN IF NOT EXISTS response_notes text,
  ADD COLUMN IF NOT EXISTS quote_amount_inr numeric(12,2) CHECK (quote_amount_inr >= 0);

CREATE OR REPLACE FUNCTION public.needora_mutate_cart(
  p_customer_id uuid, p_action text, p_product_id uuid DEFAULT NULL,
  p_variant_id uuid DEFAULT NULL, p_item_id uuid DEFAULT NULL, p_quantity integer DEFAULT 1
) RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path = public, pg_temp AS $$
DECLARE
  v_product public.products;
  v_variant public.product_variants;
  v_item public.product_cart_items;
  v_quantity integer;
BEGIN
  IF p_action = 'clear' THEN
    DELETE FROM public.product_cart_items WHERE customer_id = p_customer_id;
    RETURN;
  END IF;
  IF p_action IN ('remove', 'update_qty') THEN
    SELECT * INTO v_item FROM public.product_cart_items WHERE id = p_item_id AND customer_id = p_customer_id;
    IF NOT FOUND THEN RAISE EXCEPTION 'Cart item not found.'; END IF;
    IF p_action = 'remove' THEN
      DELETE FROM public.product_cart_items WHERE id = p_item_id AND customer_id = p_customer_id;
      RETURN;
    END IF;
    p_product_id := v_item.product_id;
    p_variant_id := v_item.variant_id;
  ELSIF p_action <> 'add' THEN
    RAISE EXCEPTION 'Unsupported cart action.';
  END IF;
  IF p_quantity < 1 OR p_quantity > 10 THEN RAISE EXCEPTION 'Choose between 1 and 10 units.'; END IF;
  SELECT product.* INTO v_product FROM public.products product
    JOIN public.retailer_profiles retailer ON retailer.id = product.retailer_id
    WHERE product.id = p_product_id AND product.is_active AND product.is_available AND product.in_stock
      AND product.moderation_status IN ('approved','published') AND retailer.is_active AND retailer.kyc_status = 'approved'
    FOR UPDATE OF product;
  IF NOT FOUND THEN RAISE EXCEPTION 'Product is unavailable.'; END IF;
  IF p_variant_id IS NOT NULL THEN
    SELECT * INTO v_variant FROM public.product_variants
      WHERE id = p_variant_id AND product_id = p_product_id AND is_available FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Variant is unavailable.'; END IF;
  END IF;
  SELECT * INTO v_item FROM public.product_cart_items
    WHERE customer_id = p_customer_id AND product_id = p_product_id AND variant_id IS NOT DISTINCT FROM p_variant_id FOR UPDATE;
  v_quantity := p_quantity;
  IF p_action = 'add' AND FOUND THEN v_quantity := v_quantity + v_item.quantity; END IF;
  IF v_quantity > 10 OR (v_product.stock_qty IS NOT NULL AND v_quantity > v_product.stock_qty)
    OR (p_variant_id IS NOT NULL AND v_quantity > v_variant.stock_qty) THEN
    RAISE EXCEPTION 'Requested quantity exceeds available stock or the basket limit.';
  END IF;
  INSERT INTO public.product_cart_items(customer_id,product_id,variant_id,quantity)
    VALUES(p_customer_id,p_product_id,p_variant_id,v_quantity)
    ON CONFLICT ON CONSTRAINT product_cart_items_customer_product_variant_key
    DO UPDATE SET quantity = EXCLUDED.quantity;
END;
$$;

CREATE OR REPLACE FUNCTION public.needora_create_orders(
  p_customer_id uuid, p_items jsonb, p_shipping_address jsonb,
  p_payment_method text, p_request_key uuid, p_coupon_code text DEFAULT ''
) RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path = public, pg_temp AS $$
DECLARE
  v_hash text;
  v_request public.order_checkout_requests;
  v_product public.products;
  v_variant public.product_variants;
  v_item record;
  v_shop record;
  v_coupon public.coupons_offers;
  v_lines jsonb := '[]';
  v_order_id uuid;
  v_order_ids uuid[] := '{}';
  v_subtotal numeric;
  v_discount numeric;
  v_price numeric;
  v_response jsonb;
BEGIN
  IF jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) NOT BETWEEN 1 AND 100 THEN
    RAISE EXCEPTION 'An order requires between 1 and 100 items.';
  END IF;
  IF p_payment_method NOT IN ('cod','in_store_pickup') THEN
    RAISE EXCEPTION 'Choose payment at delivery or at the store.';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.customers WHERE id=p_customer_id AND is_active AND NOT is_deleted) THEN
    RAISE EXCEPTION 'An active customer account is required.';
  END IF;
  v_hash := encode(sha256(convert_to(p_items::text || p_shipping_address::text || p_payment_method || p_coupon_code, 'UTF8')), 'hex');
  INSERT INTO public.order_checkout_requests(customer_id,request_key,payload_hash)
    VALUES(p_customer_id,p_request_key,v_hash) ON CONFLICT DO NOTHING;
  SELECT * INTO v_request FROM public.order_checkout_requests
    WHERE customer_id=p_customer_id AND request_key=p_request_key FOR UPDATE;
  IF v_request.payload_hash <> v_hash THEN RAISE EXCEPTION 'This checkout key was already used for different items.'; END IF;
  IF v_request.response IS NOT NULL THEN RETURN v_request.response; END IF;

  -- Lock products in a stable order across concurrent multi-store checkouts.
  FOR v_item IN SELECT item."productId" AS product_id, item."variantId" AS variant_id, sum(item.quantity)::integer AS quantity
    FROM jsonb_to_recordset(p_items) AS item("productId" uuid,"variantId" uuid,quantity integer)
    GROUP BY item."productId",item."variantId" ORDER BY item."productId",item."variantId"
  LOOP
    IF v_item.quantity NOT BETWEEN 1 AND 10 THEN RAISE EXCEPTION 'Choose between 1 and 10 units per item.'; END IF;
    SELECT product.* INTO v_product FROM public.products product
      JOIN public.retailer_profiles retailer ON retailer.id=product.retailer_id
      WHERE product.id=v_item.product_id AND product.is_active AND product.is_available AND product.in_stock
        AND product.moderation_status IN ('approved','published') AND retailer.is_active AND retailer.kyc_status='approved'
      FOR UPDATE OF product;
    IF NOT FOUND THEN RAISE EXCEPTION 'A requested product is unavailable.'; END IF;
    IF v_product.stock_qty IS NOT NULL AND v_product.stock_qty < v_item.quantity THEN RAISE EXCEPTION 'Insufficient product stock.'; END IF;
    v_price := v_product.base_price;
    IF v_item.variant_id IS NOT NULL THEN
      SELECT * INTO v_variant FROM public.product_variants WHERE id=v_item.variant_id AND product_id=v_product.id AND is_available FOR UPDATE;
      IF NOT FOUND OR v_variant.stock_qty < v_item.quantity THEN RAISE EXCEPTION 'Insufficient variant stock.'; END IF;
      v_price := v_variant.price_inr;
      UPDATE public.product_variants SET stock_qty=stock_qty-v_item.quantity, is_available=(stock_qty-v_item.quantity)>0 WHERE id=v_variant.id;
    END IF;
    IF v_product.stock_qty IS NOT NULL THEN
      UPDATE public.products SET stock_qty=stock_qty-v_item.quantity,
        in_stock=(stock_qty-v_item.quantity)>0, is_available=(stock_qty-v_item.quantity)>0 WHERE id=v_product.id;
    END IF;
    v_lines := v_lines || jsonb_build_array(jsonb_build_object(
      'product_id',v_product.id,'retailer_id',v_product.retailer_id,'product_name',v_product.product_name,
      'variant_id',v_item.variant_id,'variant_name',CASE WHEN v_item.variant_id IS NOT NULL THEN v_variant.variant_label ELSE NULL END,
      'quantity',v_item.quantity,'unit_price_inr',v_price,'line_total_inr',v_price*v_item.quantity));
  END LOOP;
  FOR v_shop IN SELECT line.retailer_id,sum(line.line_total_inr) AS subtotal
    FROM jsonb_to_recordset(v_lines) AS line(retailer_id uuid,line_total_inr numeric) GROUP BY line.retailer_id ORDER BY line.retailer_id
  LOOP
    v_subtotal := v_shop.subtotal;
    v_discount := 0;
    IF p_coupon_code <> '' THEN
      SELECT * INTO v_coupon FROM public.coupons_offers WHERE upper(code)=upper(p_coupon_code) AND is_active
        AND (retailer_id IS NULL OR retailer_id=v_shop.retailer_id) AND (valid_until IS NULL OR valid_until>now()) AND min_order_inr<=v_subtotal;
      IF NOT FOUND THEN RAISE EXCEPTION 'Coupon is unavailable for this store or subtotal.'; END IF;
      v_discount := LEAST(v_subtotal,CASE WHEN v_coupon.discount_type='percentage' THEN round(v_subtotal*v_coupon.discount_value/100,2) ELSE v_coupon.discount_value END);
    END IF;
    INSERT INTO public.orders(order_number,customer_id,retailer_id,shipping_address,subtotal_inr,discount_inr,total_inr,payment_method)
      VALUES('ORD-'||upper(substr(replace(gen_random_uuid()::text,'-',''),1,16)),p_customer_id,v_shop.retailer_id,p_shipping_address,v_subtotal,v_discount,v_subtotal-v_discount,p_payment_method)
      RETURNING id INTO v_order_id;
    v_order_ids := array_append(v_order_ids,v_order_id);
    INSERT INTO public.order_items(order_id,product_id,product_name,variant_id,variant_name,quantity,unit_price_inr,line_total_inr)
      SELECT v_order_id,line.product_id,line.product_name,line.variant_id,line.variant_name,line.quantity,line.unit_price_inr,line.line_total_inr
      FROM jsonb_to_recordset(v_lines) AS line(product_id uuid,retailer_id uuid,product_name text,variant_id uuid,variant_name text,quantity integer,unit_price_inr numeric,line_total_inr numeric)
      WHERE line.retailer_id=v_shop.retailer_id;
    INSERT INTO public.order_status_logs(order_id,new_status,changed_by,note) VALUES(v_order_id,'placed',p_customer_id,'Submitted by customer');
    INSERT INTO public.notifications(user_id,title,message,action_url)
      SELECT customer_id,'New order','A customer has placed an order.','/retailer' FROM public.retailer_profiles WHERE id=v_shop.retailer_id;
  END LOOP;
  DELETE FROM public.product_cart_items cart USING jsonb_to_recordset(v_lines) AS line(product_id uuid,variant_id uuid)
    WHERE cart.customer_id=p_customer_id AND cart.product_id=line.product_id AND cart.variant_id IS NOT DISTINCT FROM line.variant_id;
  SELECT jsonb_agg(to_jsonb(order_row) || jsonb_build_object('items',(
    SELECT coalesce(jsonb_agg(to_jsonb(item)),'[]') FROM public.order_items item WHERE item.order_id=order_row.id)))
    INTO v_response FROM public.orders order_row WHERE order_row.id=ANY(v_order_ids);
  UPDATE public.order_checkout_requests SET response=v_response WHERE customer_id=p_customer_id AND request_key=p_request_key;
  RETURN v_response;
END;
$$;

CREATE OR REPLACE FUNCTION public.needora_update_order(p_actor_id uuid,p_order_id uuid,p_status text,p_note text DEFAULT '')
RETURNS public.orders LANGUAGE plpgsql SECURITY INVOKER SET search_path = public, pg_temp AS $$
DECLARE
  v_order public.orders;
  v_item public.order_items;
  v_admin boolean;
  v_retailer boolean;
  v_allowed text[];
BEGIN
  SELECT * INTO v_order FROM public.orders WHERE id=p_order_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Order not found.'; END IF;
  SELECT EXISTS(SELECT 1 FROM public.admin_users WHERE user_id=p_actor_id AND is_active AND role_key IN ('super_admin','admin')) INTO v_admin;
  SELECT EXISTS(SELECT 1 FROM public.retailer_profiles WHERE id=v_order.retailer_id AND customer_id=p_actor_id AND is_active AND kyc_status='approved') INTO v_retailer;
  IF NOT v_admin AND NOT v_retailer AND v_order.customer_id<>p_actor_id THEN RAISE EXCEPTION 'Order access denied.'; END IF;
  IF p_status=v_order.order_status THEN RETURN v_order; END IF;
  IF NOT v_admin AND NOT v_retailer AND (p_status<>'cancelled' OR v_order.order_status NOT IN ('placed','confirmed')) THEN
    RAISE EXCEPTION 'Customers can cancel only placed or confirmed orders.';
  END IF;
  v_allowed := CASE v_order.order_status
    WHEN 'placed' THEN ARRAY['confirmed','cancelled'] WHEN 'confirmed' THEN ARRAY['packed','cancelled']
    WHEN 'packed' THEN ARRAY['shipped','out_for_delivery','cancelled'] WHEN 'shipped' THEN ARRAY['out_for_delivery','delivered']
    WHEN 'out_for_delivery' THEN ARRAY['delivered'] ELSE ARRAY[]::text[] END;
  IF NOT p_status=ANY(v_allowed) THEN RAISE EXCEPTION 'Invalid order status transition.'; END IF;
  IF p_status='cancelled' THEN
    FOR v_item IN SELECT * FROM public.order_items WHERE order_id=p_order_id ORDER BY product_id,variant_id LOOP
      UPDATE public.products SET stock_qty=stock_qty+v_item.quantity, in_stock=true,is_available=true WHERE id=v_item.product_id AND stock_qty IS NOT NULL;
      IF v_item.variant_id IS NOT NULL THEN
        UPDATE public.product_variants SET stock_qty=stock_qty+v_item.quantity,is_available=true WHERE id=v_item.variant_id;
      END IF;
    END LOOP;
  END IF;
  UPDATE public.orders SET order_status=p_status WHERE id=p_order_id;
  INSERT INTO public.order_status_logs(order_id,previous_status,new_status,changed_by,note)
    VALUES(p_order_id,v_order.order_status,p_status,p_actor_id,p_note);
  SELECT * INTO v_order FROM public.orders WHERE id=p_order_id;
  RETURN v_order;
END;
$$;

CREATE OR REPLACE FUNCTION public.needora_book_appointment(p_customer_id uuid,p_payload jsonb)
RETURNS public.service_appointments LANGUAGE plpgsql SECURITY INVOKER SET search_path = public, pg_temp AS $$
DECLARE v_appointment public.service_appointments;
BEGIN
  IF NOT EXISTS(SELECT 1 FROM public.services service JOIN public.service_provider_profiles provider ON provider.id=service.provider_id
    WHERE service.id=(p_payload->>'service_id')::uuid AND provider.id=(p_payload->>'provider_id')::uuid
      AND service.is_active AND service.moderation_status IN ('approved','published') AND provider.is_active AND provider.approval_status='active') THEN
    RAISE EXCEPTION 'Service or provider is unavailable.';
  END IF;
  INSERT INTO public.service_appointments(customer_id,provider_id,service_id,appointment_date,time_slot,customer_name,customer_phone,
    service_address,service_latitude,service_longitude,service_location,customer_notes)
    VALUES(p_customer_id,(p_payload->>'provider_id')::uuid,(p_payload->>'service_id')::uuid,(p_payload->>'appointment_date')::date,
      p_payload->>'time_slot',p_payload->>'customer_name',p_payload->>'customer_phone',p_payload->>'service_address',
      (p_payload->>'service_latitude')::double precision,(p_payload->>'service_longitude')::double precision,
      ST_SetSRID(ST_MakePoint((p_payload->>'service_longitude')::double precision,(p_payload->>'service_latitude')::double precision),4326)::geography,
      p_payload->>'customer_notes') RETURNING * INTO v_appointment;
  INSERT INTO public.provider_leads(provider_id,appointment_id,expires_at) VALUES(v_appointment.provider_id,v_appointment.id,now()+interval '3 minutes');
  RETURN v_appointment;
END;
$$;

REVOKE ALL ON FUNCTION public.needora_mutate_cart(uuid,text,uuid,uuid,uuid,integer) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.needora_create_orders(uuid,jsonb,jsonb,text,uuid,text) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.needora_update_order(uuid,uuid,text,text) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.needora_book_appointment(uuid,jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.needora_mutate_cart(uuid,text,uuid,uuid,uuid,integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.needora_create_orders(uuid,jsonb,jsonb,text,uuid,text) TO service_role;
GRANT EXECUTE ON FUNCTION public.needora_update_order(uuid,uuid,text,text) TO service_role;
GRANT EXECUTE ON FUNCTION public.needora_book_appointment(uuid,jsonb) TO service_role;
NOTIFY pgrst, 'reload schema';
