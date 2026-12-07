-- Community announcements are distinct from moderated partner video reels.
CREATE TABLE public.community_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  content text NOT NULL CHECK (length(trim(content)) BETWEEN 1 AND 5000),
  image_url text,
  is_active boolean NOT NULL DEFAULT true,
  moderation_status varchar(20) NOT NULL DEFAULT 'approved'
    CHECK (moderation_status IN ('pending','approved','hidden','rejected')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX community_posts_customer_id_idx ON public.community_posts(customer_id);
CREATE INDEX community_posts_feed_idx ON public.community_posts(created_at DESC) WHERE is_active AND moderation_status='approved';

CREATE TABLE public.community_post_likes (
  post_id uuid NOT NULL REFERENCES public.community_posts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(post_id,user_id)
);
CREATE INDEX community_post_likes_user_id_idx ON public.community_post_likes(user_id);

CREATE TABLE public.community_post_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL REFERENCES public.community_posts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  parent_id uuid REFERENCES public.community_post_comments(id) ON DELETE CASCADE,
  comment_text text NOT NULL CHECK (length(trim(comment_text)) BETWEEN 1 AND 2000),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX community_post_comments_post_id_idx ON public.community_post_comments(post_id);
CREATE INDEX community_post_comments_user_id_idx ON public.community_post_comments(user_id);
CREATE INDEX community_post_comments_parent_id_idx ON public.community_post_comments(parent_id);
ALTER TABLE public.reel_comments ADD COLUMN IF NOT EXISTS parent_id uuid REFERENCES public.reel_comments(id) ON DELETE CASCADE;
CREATE INDEX IF NOT EXISTS reel_comments_parent_id_idx ON public.reel_comments(parent_id);

ALTER TABLE public.community_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_post_likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_post_comments ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.community_posts,public.community_post_likes,public.community_post_comments FROM anon,authenticated;
GRANT SELECT,INSERT,UPDATE,DELETE ON public.community_posts,public.community_post_likes,public.community_post_comments TO service_role;

CREATE FUNCTION public.needora_toggle_post_like(p_customer_id uuid,p_post_id uuid,p_kind text)
RETURNS boolean LANGUAGE plpgsql SECURITY INVOKER SET search_path = public, pg_temp AS $$
DECLARE v_exists boolean;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext(p_customer_id::text),hashtext(p_post_id::text));
  IF p_kind='post' THEN
    IF NOT EXISTS(SELECT 1 FROM public.community_posts WHERE id=p_post_id AND is_active AND moderation_status='approved') THEN
      RAISE EXCEPTION 'Post is unavailable.';
    END IF;
    SELECT EXISTS(SELECT 1 FROM public.community_post_likes WHERE post_id=p_post_id AND user_id=p_customer_id) INTO v_exists;
    IF v_exists THEN DELETE FROM public.community_post_likes WHERE post_id=p_post_id AND user_id=p_customer_id;
    ELSE INSERT INTO public.community_post_likes(post_id,user_id) VALUES(p_post_id,p_customer_id); END IF;
  ELSIF p_kind='reel' THEN
    IF NOT EXISTS(SELECT 1 FROM public.product_reels reel
      LEFT JOIN public.retailer_profiles retailer ON retailer.id=reel.retailer_id
      LEFT JOIN public.service_provider_profiles provider ON provider.id=reel.provider_id
      WHERE reel.id=p_post_id AND reel.is_active AND reel.moderation_status IN ('approved','published')
        AND ((retailer.is_active AND retailer.kyc_status='approved') OR (provider.is_active AND provider.approval_status='active'))) THEN
      RAISE EXCEPTION 'Reel is unavailable.';
    END IF;
    SELECT EXISTS(SELECT 1 FROM public.reel_likes WHERE reel_id=p_post_id AND user_id=p_customer_id) INTO v_exists;
    IF v_exists THEN
      DELETE FROM public.reel_likes WHERE reel_id=p_post_id AND user_id=p_customer_id;
      UPDATE public.product_reels SET likes_count=greatest(likes_count-1,0) WHERE id=p_post_id;
    ELSE
      INSERT INTO public.reel_likes(reel_id,user_id) VALUES(p_post_id,p_customer_id);
      UPDATE public.product_reels SET likes_count=likes_count+1 WHERE id=p_post_id;
    END IF;
  ELSE RAISE EXCEPTION 'Invalid post type.';
  END IF;
  RETURN NOT v_exists;
END;
$$;
REVOKE ALL ON FUNCTION public.needora_toggle_post_like(uuid,uuid,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.needora_toggle_post_like(uuid,uuid,text) TO service_role;
NOTIFY pgrst, 'reload schema';
