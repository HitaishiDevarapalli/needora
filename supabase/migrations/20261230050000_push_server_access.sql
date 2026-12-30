-- New tables in this project are not open to the website's server by themselves.
GRANT ALL ON public.push_keys, public.push_subscriptions TO service_role;
GRANT ALL ON public.website_visit_events TO service_role;
