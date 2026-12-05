-- Seally Aquarium (Những điều vụn vặt) - Complete Persistence & Security Fixes (Additive Migration)
-- Run this script once in Supabase Dashboard -> SQL Editor on existing databases.

-- ----------------------------------------------------------------------
-- 1. CHARACTER PLAYLIST COLUMN
-- ----------------------------------------------------------------------

ALTER TABLE public.characters
  ADD COLUMN IF NOT EXISTS playlist jsonb NOT NULL DEFAULT '[]'::jsonb;

ALTER TABLE public.characters
  DROP CONSTRAINT IF EXISTS characters_playlist_is_array;

ALTER TABLE public.characters
  ADD CONSTRAINT characters_playlist_is_array CHECK (jsonb_typeof(playlist) = 'array');

-- ----------------------------------------------------------------------
-- 2. GLOBAL VISITOR COUNTER TABLE, GRANTS, RLS & ATOMIC RPC
-- ----------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.site_stats (
  id text PRIMARY KEY CHECK (id = 'main'),
  visitor_count bigint NOT NULL DEFAULT 0 CHECK (visitor_count >= 0 AND visitor_count <= 999999999999),
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.site_stats (id, visitor_count)
VALUES ('main', 0)
ON CONFLICT (id) DO NOTHING;

REVOKE ALL ON TABLE public.site_stats FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.site_stats TO service_role;
GRANT SELECT ON TABLE public.site_stats TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.site_stats TO authenticated;

ALTER TABLE public.site_stats ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "site_stats_public_read" ON public.site_stats;
DROP POLICY IF EXISTS "site_stats_admin_insert" ON public.site_stats;
DROP POLICY IF EXISTS "site_stats_admin_update" ON public.site_stats;
DROP POLICY IF EXISTS "site_stats_admin_delete" ON public.site_stats;

CREATE POLICY "site_stats_public_read" ON public.site_stats
  FOR SELECT TO anon, authenticated
  USING (id = 'main');

CREATE POLICY "site_stats_admin_insert" ON public.site_stats
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.is_admin()));

CREATE POLICY "site_stats_admin_update" ON public.site_stats
  FOR UPDATE TO authenticated
  USING ((SELECT public.is_admin()))
  WITH CHECK ((SELECT public.is_admin()));

CREATE POLICY "site_stats_admin_delete" ON public.site_stats
  FOR DELETE TO authenticated
  USING ((SELECT public.is_admin()));

CREATE OR REPLACE FUNCTION public.increment_visitor_count()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_count bigint;
BEGIN
  INSERT INTO public.site_stats (id, visitor_count, updated_at)
  VALUES ('main', 1, now())
  ON CONFLICT (id) DO UPDATE
  SET visitor_count = LEAST(999999999999::bigint, public.site_stats.visitor_count + 1),
      updated_at = now()
  RETURNING visitor_count INTO v_count;

  RETURN jsonb_build_object('ok', true, 'visitor_count', v_count);
END;
$$;

REVOKE ALL ON FUNCTION public.increment_visitor_count() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.increment_visitor_count() TO anon, authenticated, service_role;

-- ----------------------------------------------------------------------
-- 3. PRIVATE ARTWORK DELETE PIN HASHES & CROSS-DEVICE DELETE RPCs
-- ----------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.artwork_delete_secrets (
  artwork_id text PRIMARY KEY REFERENCES public.artworks(id) ON DELETE CASCADE,
  pin_salt text NOT NULL CHECK (char_length(pin_salt) >= 8),
  pin_hash text NOT NULL CHECK (char_length(pin_hash) = 64),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Strictly private: anon & authenticated never get direct SELECT/INSERT/UPDATE/DELETE privileges.
REVOKE ALL ON TABLE public.artwork_delete_secrets FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.artwork_delete_secrets TO service_role;
ALTER TABLE public.artwork_delete_secrets ENABLE ROW LEVEL SECURITY;

DROP FUNCTION IF EXISTS public.submit_pending_artwork(text, text, text, text, text, jsonb, bigint);
DROP FUNCTION IF EXISTS public.submit_pending_artwork(text, text, text, text, text, jsonb, bigint, text);

CREATE OR REPLACE FUNCTION public.submit_pending_artwork(
  p_id text,
  p_character_name text,
  p_artist_name text,
  p_image_data_url text,
  p_note text DEFAULT NULL,
  p_tags jsonb DEFAULT '[]'::jsonb,
  p_client_created_at bigint DEFAULT (extract(epoch from now()) * 1000)::bigint,
  p_delete_passcode text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_id text := trim(coalesce(p_id, ''));
  v_char_name text := left(coalesce(nullif(trim(p_character_name), ''), 'Nhân vật'), 120);
  v_artist_name text := left(coalesce(nullif(trim(p_artist_name), ''), 'Họa sĩ'), 120);
  v_image text := trim(coalesce(p_image_data_url, ''));
  v_note text := CASE WHEN p_note IS NULL OR trim(p_note) = '' THEN NULL ELSE left(trim(p_note), 1000) END;
  v_pin text := trim(coalesce(p_delete_passcode, ''));
  v_salt text;
  v_hash text;
  v_now_ms bigint := (extract(epoch from clock_timestamp()) * 1000)::bigint;
  v_created_at bigint := LEAST(GREATEST(coalesce(p_client_created_at, v_now_ms), 0), v_now_ms + 60000);
  v_tags jsonb := '[]'::jsonb;
  v_inserted_id text;
BEGIN
  IF v_id !~ '^[A-Za-z0-9_-]{1,128}$'
     OR NOT public.is_valid_artwork_image_url(v_image)
     OR char_length(v_pin) > 100 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Invalid artwork payload');
  END IF;

  SELECT coalesce(jsonb_agg(to_jsonb(t.tag)), '[]'::jsonb)
  INTO v_tags
  FROM (
    SELECT left(trim(elem #>> '{}'), 100) AS tag
    FROM jsonb_array_elements(
      CASE WHEN jsonb_typeof(p_tags) = 'array' THEN p_tags ELSE '[]'::jsonb END
    ) AS elem
    WHERE jsonb_typeof(elem) = 'string'
      AND trim(elem #>> '{}') <> ''
    LIMIT 15
  ) t;

  INSERT INTO public.artworks (
    id, character_name, artist_name, image_data_url, note, tags, status, author_id, client_created_at, created_at, updated_at
  )
  VALUES (
    v_id, v_char_name, v_artist_name, v_image, v_note, v_tags, 'pending', auth.uid(),
    v_created_at, now(), now()
  )
  ON CONFLICT (id) DO NOTHING
  RETURNING id INTO v_inserted_id;

  IF v_inserted_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Duplicate artwork id');
  END IF;

  IF v_pin <> '' THEN
    v_salt := md5(random()::text || clock_timestamp()::text || v_id);
    v_hash := encode(pg_catalog.sha256(convert_to(v_salt || ':' || v_id || ':' || v_pin, 'UTF8')), 'hex');
    INSERT INTO public.artwork_delete_secrets (artwork_id, pin_salt, pin_hash)
    VALUES (v_id, v_salt, v_hash)
    ON CONFLICT (artwork_id) DO UPDATE
    SET pin_salt = EXCLUDED.pin_salt,
        pin_hash = EXCLUDED.pin_hash;
  END IF;

  RETURN jsonb_build_object('ok', true, 'id', v_inserted_id);
END;
$$;

REVOKE ALL ON FUNCTION public.submit_pending_artwork(text, text, text, text, text, jsonb, bigint, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_pending_artwork(text, text, text, text, text, jsonb, bigint, text) TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.set_artwork_delete_pin(
  p_artwork_id text,
  p_passcode text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_id text := trim(coalesce(p_artwork_id, ''));
  v_pin text := trim(coalesce(p_passcode, ''));
  v_salt text;
  v_hash text;
BEGIN
  IF NOT public.is_admin() THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Admin authentication required');
  END IF;

  IF v_id !~ '^[A-Za-z0-9_-]{1,128}$' OR char_length(v_pin) < 1 OR char_length(v_pin) > 100 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Invalid artwork PIN parameters');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.artworks WHERE id = v_id) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Artwork not found');
  END IF;

  v_salt := md5(random()::text || clock_timestamp()::text || v_id);
  v_hash := encode(pg_catalog.sha256(convert_to(v_salt || ':' || v_id || ':' || v_pin, 'UTF8')), 'hex');

  INSERT INTO public.artwork_delete_secrets (artwork_id, pin_salt, pin_hash)
  VALUES (v_id, v_salt, v_hash)
  ON CONFLICT (artwork_id) DO UPDATE
  SET pin_salt = EXCLUDED.pin_salt,
      pin_hash = EXCLUDED.pin_hash;

  RETURN jsonb_build_object('ok', true, 'id', v_id);
END;
$$;

REVOKE ALL ON FUNCTION public.set_artwork_delete_pin(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.set_artwork_delete_pin(text, text) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.delete_own_artwork(
  p_artwork_id text,
  p_artist_name text,
  p_passcode text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_id text := trim(coalesce(p_artwork_id, ''));
  v_artist text := trim(coalesce(p_artist_name, ''));
  v_pin text := trim(coalesce(p_passcode, ''));
  v_stored_artist text;
  v_salt text;
  v_hash text;
  v_candidate_hash text;
BEGIN
  IF v_id !~ '^[A-Za-z0-9_-]{1,128}$'
     OR char_length(v_artist) < 1
     OR char_length(v_pin) < 1
     OR char_length(v_pin) > 100 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Artist name and PIN are required');
  END IF;

  SELECT artist_name
  INTO v_stored_artist
  FROM public.artworks
  WHERE id = v_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Artwork not found');
  END IF;

  IF lower(trim(coalesce(v_stored_artist, ''))) <> lower(v_artist) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Artist name does not match');
  END IF;

  SELECT pin_salt, pin_hash
  INTO v_salt, v_hash
  FROM public.artwork_delete_secrets
  WHERE artwork_id = v_id;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'PIN not configured for this artwork');
  END IF;

  v_candidate_hash := encode(
    pg_catalog.sha256(convert_to(v_salt || ':' || v_id || ':' || v_pin, 'UTF8')),
    'hex'
  );

  IF v_candidate_hash <> v_hash THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Incorrect PIN');
  END IF;

  DELETE FROM public.artworks
  WHERE id = v_id;

  RETURN jsonb_build_object('ok', true, 'id', v_id);
END;
$$;

REVOKE ALL ON FUNCTION public.delete_own_artwork(text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.delete_own_artwork(text, text, text) TO anon, authenticated, service_role;

-- ----------------------------------------------------------------------
-- 4. IDEA LIKE HYDRATION & ATOMIC ADMIN REPLY RPC
-- ----------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.get_voter_liked_idea_ids(p_voter_key text)
RETURNS text[]
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT coalesce(array_agg(r.target_id ORDER BY r.created_at DESC), ARRAY[]::text[])
  FROM public.idea_like_receipts r
  INNER JOIN public.submitted_ideas i ON i.id = r.target_id
  WHERE trim(coalesce(p_voter_key, '')) ~ '^[A-Za-z0-9_-]{4,128}$'
    AND r.voter_key = trim(p_voter_key)
    AND (i.is_public = true OR public.is_admin());
$$;

REVOKE ALL ON FUNCTION public.get_voter_liked_idea_ids(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_voter_liked_idea_ids(text) TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.add_idea_admin_comment(
  p_idea_id text,
  p_comment_id text,
  p_author text,
  p_content text,
  p_created_at bigint DEFAULT (extract(epoch from now()) * 1000)::bigint
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_idea_id text := trim(coalesce(p_idea_id, ''));
  v_cmt_id text := trim(coalesce(p_comment_id, ''));
  v_author text := left(coalesce(nullif(trim(p_author), ''), 'Chủ Web'), 100);
  v_content text := left(trim(coalesce(p_content, '')), 2000);
  v_now_ms bigint := (extract(epoch from clock_timestamp()) * 1000)::bigint;
  v_created_at bigint := LEAST(GREATEST(coalesce(p_created_at, v_now_ms), 0), v_now_ms + 60000);
  v_existing jsonb;
  v_new_item jsonb;
  v_merged jsonb;
BEGIN
  IF NOT public.is_admin() THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Admin authentication required');
  END IF;

  IF v_idea_id !~ '^[A-Za-z0-9_-]{1,128}$'
     OR v_cmt_id !~ '^[A-Za-z0-9_-]{1,128}$'
     OR char_length(v_content) < 1 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Invalid comment input');
  END IF;

  SELECT CASE
    WHEN jsonb_typeof(admin_comments) = 'array' THEN admin_comments
    ELSE '[]'::jsonb
  END
  INTO v_existing
  FROM public.submitted_ideas
  WHERE id = v_idea_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Idea not found');
  END IF;

  v_new_item := jsonb_build_object(
    'id', v_cmt_id,
    'author', v_author,
    'content', v_content,
    'createdAt', v_created_at
  );

  IF EXISTS (
    SELECT 1 FROM jsonb_array_elements(v_existing) elem WHERE elem ->> 'id' = v_cmt_id
  ) THEN
    v_merged := v_existing;
  ELSE
    SELECT coalesce(jsonb_agg(sub.elem ORDER BY sub.ord ASC), '[]'::jsonb)
    INTO v_merged
    FROM (
      SELECT elem, ord
      FROM jsonb_array_elements(v_existing || jsonb_build_array(v_new_item)) WITH ORDINALITY AS t(elem, ord)
      ORDER BY ord DESC
      LIMIT 100
    ) sub;
  END IF;

  UPDATE public.submitted_ideas
  SET admin_comments = v_merged, updated_at = now()
  WHERE id = v_idea_id;

  RETURN jsonb_build_object('ok', true, 'adminComments', v_merged);
END;
$$;

REVOKE ALL ON FUNCTION public.add_idea_admin_comment(text, text, text, text, bigint) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.add_idea_admin_comment(text, text, text, text, bigint) TO authenticated, service_role;

-- ----------------------------------------------------------------------
-- 5. ENABLE REALTIME FOR SITE_STATS
-- ----------------------------------------------------------------------

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    IF NOT EXISTS (
      SELECT 1
      FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime'
        AND schemaname = 'public'
        AND tablename = 'site_stats'
    ) THEN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.site_stats;
    END IF;
  END IF;
END $$;
