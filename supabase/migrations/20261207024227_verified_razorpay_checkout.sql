-- Preserve the existing atomic checkout implementation and add verified online payments.
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS customer_id uuid REFERENCES public.customers(id) ON DELETE SET NULL;
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS gateway_order_id text;
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS request_key uuid;
CREATE UNIQUE INDEX payments_gateway_order_unique ON public.payments(gateway_order_id) WHERE gateway_order_id IS NOT NULL;
CREATE UNIQUE INDEX payments_request_key_unique ON public.payments(request_key) WHERE request_key IS NOT NULL;
CREATE UNIQUE INDEX payments_gateway_payment_unique ON public.payments(gateway,gateway_payment_id) WHERE gateway_payment_id IS NOT NULL;
CREATE OR REPLACE FUNCTION public.needora_create_orders(p_customer_id uuid, p_items jsonb, p_shipping_address jsonb, p_payment_method text, p_request_key uuid, p_coupon_code text DEFAULT ''::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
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
  IF p_payment_method NOT IN ('cod','in_store_pickup','card') THEN
    RAISE EXCEPTION 'Choose payment at delivery or at the store.';
  END IF;
  PERFORM id FROM public.customers WHERE id=p_customer_id AND is_active AND NOT is_deleted FOR NO KEY UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'An active customer account is required.';
  END IF;
  v_hash := encode(sha256(convert_to(p_items::text || p_shipping_address::text || p_payment_method || p_coupon_code, 'UTF8')), 'hex');
  INSERT INTO public.order_checkout_requests(customer_id,request_key,payload_hash)
    VALUES(p_customer_id,p_request_key,v_hash) ON CONFLICT DO NOTHING;
  SELECT * INTO v_request FROM public.order_checkout_requests
    WHERE customer_id=p_customer_id AND request_key=p_request_key FOR UPDATE;
  IF v_request.payload_hash <> v_hash THEN RAISE EXCEPTION 'This checkout key was already used for different items.'; END IF;
  IF v_request.response IS NOT NULL THEN RETURN v_request.response; END IF;

  -- Lock merchant profiles before products, in the same order for every checkout.
  PERFORM retailer.id FROM public.retailer_profiles retailer
    WHERE retailer.id IN (
      SELECT product.retailer_id FROM public.products product
      WHERE product.id IN (SELECT item."productId" FROM jsonb_to_recordset(p_items) AS item("productId" uuid))
    )
    ORDER BY retailer.id FOR NO KEY UPDATE;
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
$function$
;
NOTIFY pgrst,'reload schema';
