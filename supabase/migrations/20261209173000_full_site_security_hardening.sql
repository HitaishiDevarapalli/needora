-- Additive hardening: preserve all application records and geographic calculations.
REVOKE CREATE ON SCHEMA public FROM PUBLIC, anon, authenticated;
REVOKE TRUNCATE, REFERENCES, TRIGGER ON public.user_roles FROM PUBLIC, anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.user_roles FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE ALL ON TABLES FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE EXECUTE ON FUNCTIONS FROM anon, authenticated;

-- These legacy mutation RPCs have no current application callers. Browser mutations use
-- server-authorized account/admin endpoints with active-order and granular RBAC checks.
REVOKE ALL ON FUNCTION public.delete_user_account(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_soft_delete_user(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.check_nearby_service_provider_duplicate(double precision,double precision,uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.delete_user_account(uuid), public.admin_soft_delete_user(uuid), public.check_nearby_service_provider_duplicate(double precision,double precision,uuid) TO service_role;

ALTER FUNCTION public.delete_user_account(uuid) SET search_path = public, extensions, pg_temp;
ALTER FUNCTION public.admin_soft_delete_user(uuid) SET search_path = public, extensions, pg_temp;
ALTER FUNCTION public.check_nearby_service_provider_duplicate(double precision,double precision,uuid) SET search_path = public, extensions, pg_temp;
ALTER FUNCTION public.search_nearby_retailers(double precision,double precision,integer,text) SET search_path = public, extensions, pg_temp;
ALTER FUNCTION public.search_nearby_service_providers(double precision,double precision,integer,text) SET search_path = public, extensions, pg_temp;
ALTER FUNCTION public.notify_appointment_status_change() SET search_path = public, extensions, pg_temp;

-- Admin directory policies distinguish viewing one's identity from assigning privileges.
DROP POLICY IF EXISTS "Administrators can manage admin user accounts." ON public.admin_users;
CREATE POLICY "Admin identities read own or super admin" ON public.admin_users FOR SELECT TO authenticated USING (user_id=(SELECT auth.uid()) OR public.is_super_admin());
CREATE POLICY "Only super admins insert admin identities" ON public.admin_users FOR INSERT TO authenticated WITH CHECK (public.is_super_admin());
CREATE POLICY "Only super admins update admin identities" ON public.admin_users FOR UPDATE TO authenticated USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());
CREATE POLICY "Only super admins delete admin identities" ON public.admin_users FOR DELETE TO authenticated USING (public.is_super_admin());

-- Voice recordings are private; existing objects are retained.
UPDATE storage.buckets SET public=false WHERE id='dora-audio';
DROP POLICY IF EXISTS "Public read storefront and dora audio" ON storage.objects;
CREATE POLICY "Public read storefront media" ON storage.objects FOR SELECT TO public USING (bucket_id='storefront-media');
CREATE POLICY "Owners read private voice recordings" ON storage.objects FOR SELECT TO authenticated USING (bucket_id='dora-audio' AND (storage.foldername(name))[1]=(SELECT auth.uid())::text);

CREATE UNIQUE INDEX IF NOT EXISTS customer_addresses_one_default_per_customer ON public.customer_addresses(customer_id) WHERE is_default;

-- Durable rate limits coordinate all Vercel instances. No raw IPs or account emails stored.
CREATE TABLE public.api_rate_limits (
  bucket text NOT NULL,
  key_hash text NOT NULL CHECK (length(key_hash)=64),
  hits integer NOT NULL CHECK(hits>0),
  expires_at timestamptz NOT NULL,
  PRIMARY KEY(bucket,key_hash)
);
CREATE INDEX api_rate_limits_expiry_idx ON public.api_rate_limits(expires_at);
ALTER TABLE public.api_rate_limits ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.api_rate_limits FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.api_rate_limits TO service_role;
CREATE FUNCTION public.needora_consume_rate_limit(p_bucket text,p_key_hash text,p_limit integer,p_window_seconds integer)
RETURNS TABLE(allowed boolean,retry_after integer,remaining integer)
LANGUAGE plpgsql SECURITY INVOKER SET search_path=public,pg_temp AS $$
DECLARE v_hits integer; v_expiry timestamptz;
BEGIN
  IF length(p_bucket)>100 OR length(p_key_hash)<>64 OR p_limit NOT BETWEEN 1 AND 10000 OR p_window_seconds NOT BETWEEN 1 AND 86400 THEN RAISE EXCEPTION 'Invalid rate-limit policy'; END IF;
  DELETE FROM public.api_rate_limits WHERE (bucket,key_hash) IN (SELECT bucket,key_hash FROM public.api_rate_limits WHERE expires_at<now()-interval '1 day' ORDER BY expires_at LIMIT 100);
  INSERT INTO public.api_rate_limits AS limits(bucket,key_hash,hits,expires_at)
  VALUES(p_bucket,p_key_hash,1,clock_timestamp()+make_interval(secs=>p_window_seconds))
  ON CONFLICT(bucket,key_hash) DO UPDATE SET
    hits=CASE WHEN limits.expires_at<=clock_timestamp() THEN 1 ELSE LEAST(limits.hits+1,p_limit+1) END,
    expires_at=CASE WHEN limits.expires_at<=clock_timestamp() THEN clock_timestamp()+make_interval(secs=>p_window_seconds) ELSE limits.expires_at END
  RETURNING hits,expires_at INTO v_hits,v_expiry;
  RETURN QUERY SELECT v_hits<=p_limit,GREATEST(1,ceil(extract(epoch FROM v_expiry-clock_timestamp()))::integer),GREATEST(0,p_limit-v_hits);
END;
$$;
REVOKE ALL ON FUNCTION public.needora_consume_rate_limit(text,text,integer,integer) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.needora_consume_rate_limit(text,text,integer,integer) TO service_role;

-- Retry IDs and monotonic gateway event times prevent duplicate or regressed subscriptions.
ALTER TABLE public.subscriptions ADD COLUMN IF NOT EXISTS request_key uuid;
ALTER TABLE public.subscriptions ADD COLUMN IF NOT EXISTS last_gateway_event_at bigint;
CREATE UNIQUE INDEX IF NOT EXISTS subscriptions_customer_request_unique ON public.subscriptions(customer_id,request_key) WHERE request_key IS NOT NULL;
CREATE INDEX IF NOT EXISTS subscriptions_owner_role_idx ON public.subscriptions(customer_id,merchant_role,created_at DESC);
NOTIFY pgrst,'reload schema';
