ALTER TABLE public.saved_list DROP CONSTRAINT IF EXISTS saved_list_entity_type_check;
ALTER TABLE public.saved_list ADD CONSTRAINT saved_list_entity_type_check
  CHECK (entity_type IN ('product','service','retailer','provider','reel','post'));
NOTIFY pgrst, 'reload schema';
