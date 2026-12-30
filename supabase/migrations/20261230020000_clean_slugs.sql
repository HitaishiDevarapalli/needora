-- Short page addresses: /shops/nidamanuru-digital-home-mart instead of a name plus 32 letters.
-- A second listing with the same name becomes name-2. Old addresses keep working in the app.
CREATE OR REPLACE FUNCTION public.needora_assign_catalog_slug() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE base text; candidate text; taken boolean; n int:=1;
BEGIN
  IF NEW.slug IS NULL OR NEW.slug='' THEN
    -- One at a time, so two new listings cannot pick the same name.
    PERFORM pg_advisory_xact_lock(hashtext('needora_catalog_slug'));
    base:=trim(both '-' from left(trim(both '-' from regexp_replace(lower(to_jsonb(NEW)->>TG_ARGV[0]),'[^a-z0-9]+','-','g')),60));
    base:=coalesce(nullif(base,''),TG_ARGV[1]);
    candidate:=base;
    LOOP
      -- Shops and service businesses share /shops/, so a name is taken by either.
      IF TG_TABLE_NAME IN ('retailer_profiles','service_provider_profiles') THEN
        taken:=EXISTS(SELECT 1 FROM public.retailer_profiles WHERE slug=candidate AND id<>NEW.id)
            OR EXISTS(SELECT 1 FROM public.service_provider_profiles WHERE slug=candidate AND id<>NEW.id);
      ELSE
        EXECUTE format('SELECT EXISTS(SELECT 1 FROM public.%I WHERE slug=$1 AND id<>$2)',TG_TABLE_NAME) INTO taken USING candidate,NEW.id;
      END IF;
      EXIT WHEN NOT taken;
      n:=n+1;
      candidate:=base||'-'||n;
    END LOOP;
    NEW.slug:=candidate;
  END IF;
  IF NEW.slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' THEN RAISE EXCEPTION 'Invalid listing slug.'; END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.needora_assign_catalog_slug() FROM PUBLIC,anon,authenticated;

-- Only slugs that carry the listing's own id are replaced.
UPDATE public.retailer_profiles SET slug='' WHERE slug LIKE '%-'||replace(id::text,'-','');
UPDATE public.service_provider_profiles SET slug='' WHERE slug LIKE '%-'||replace(id::text,'-','');
UPDATE public.products SET slug='' WHERE slug LIKE '%-'||replace(id::text,'-','');
UPDATE public.services SET slug='' WHERE slug LIKE '%-'||replace(id::text,'-','');

-- Events ended in eight random letters. A title used twice keeps them.
UPDATE public.events e SET slug=left(e.slug,-9)
 WHERE e.slug ~ '^[a-z0-9].*[a-z0-9]-[0-9a-f]{8}$'
   AND NOT EXISTS(SELECT 1 FROM public.events o WHERE o.id<>e.id AND (o.slug=left(e.slug,-9) OR (o.slug ~ '-[0-9a-f]{8}$' AND left(o.slug,-9)=left(e.slug,-9))));
