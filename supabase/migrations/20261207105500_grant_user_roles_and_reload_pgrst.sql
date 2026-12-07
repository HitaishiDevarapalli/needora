GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.user_roles TO service_role;
GRANT SELECT, INSERT ON TABLE public.user_roles TO authenticated;
GRANT EXECUTE ON FUNCTION public.search_nearby_needora_merchants(double precision, double precision, double precision, text, text, integer) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_super_admin() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_active_admin() TO authenticated, service_role;
NOTIFY pgrst, 'reload schema';
