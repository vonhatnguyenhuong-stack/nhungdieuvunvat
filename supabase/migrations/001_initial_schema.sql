-- Seally Aquarium (Những điều vụn vặt) - Supabase PostgreSQL Schema, RLS, Realtime & RPCs
-- Run this complete script once in Supabase Dashboard -> SQL Editor.

-- ----------------------------------------------------------------------
-- 1. TABLES
-- ----------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.admins (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.aquarium_config (
  id text PRIMARY KEY CHECK (id = 'main'),
  announcement text NOT NULL DEFAULT 'Chào mừng bạn đến với cửa tiệm cá cảnh của em Seally 🐚 Khám phá các tệp pastel bên dưới nhé!',
  announcement_history jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(announcement_history) = 'array'),
  default_tags jsonb NOT NULL DEFAULT '["fantasy","hiện đại","GL","Âu cổ"]'::jsonb CHECK (jsonb_typeof(default_tags) = 'array'),
  connect_links jsonb NOT NULL DEFAULT '{"facebook":"","discord":"","forms":"","ngl":""}'::jsonb CHECK (jsonb_typeof(connect_links) = 'object'),
  partners jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(partners) = 'array'),
  site_titles jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(site_titles) = 'object'),
  updated_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.playlists (
  id text PRIMARY KEY CHECK (id = 'webMusic'),
  songs jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(songs) = 'array'),
  updated_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.characters (
  id text PRIMARY KEY CHECK (id ~ '^[A-Za-z0-9_-]{1,128}$'),
  name text NOT NULL CHECK (char_length(name) >= 1 AND char_length(name) <= 120),
  tags jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(tags) = 'array'),
  description text,
  admin_note text,
  image_url text,
  google_ai_url text,
  story_url text,
  story text NOT NULL DEFAULT '',
  likes integer NOT NULL DEFAULT 0 CHECK (likes >= 0 AND likes <= 100000000),
  comments jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(comments) = 'array'),
  playlist jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(playlist) = 'array'),
  is_public boolean NOT NULL DEFAULT true,
  author_id uuid,
  client_created_at bigint NOT NULL DEFAULT (extract(epoch from now()) * 1000)::bigint,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.site_stats (
  id text PRIMARY KEY CHECK (id = 'main'),
  visitor_count bigint NOT NULL DEFAULT 0 CHECK (visitor_count >= 0 AND visitor_count <= 999999999999),
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.site_stats (id, visitor_count)
VALUES ('main', 0)
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.roleplay_scenarios (
  id text PRIMARY KEY CHECK (id ~ '^[A-Za-z0-9_-]{1,128}$'),
  title text NOT NULL CHECK (char_length(title) >= 1 AND char_length(title) <= 200),
  prompt text NOT NULL CHECK (char_length(prompt) >= 1 AND char_length(prompt) <= 5000),
  mood text,
  is_public boolean NOT NULL DEFAULT true,
  author_id uuid,
  client_created_at bigint NOT NULL DEFAULT (extract(epoch from now()) * 1000)::bigint,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.character_notes (
  id text PRIMARY KEY CHECK (id ~ '^[A-Za-z0-9_-]{1,128}$'),
  character_id text NOT NULL CHECK (character_id ~ '^[A-Za-z0-9_-]{1,128}$'),
  character_name text NOT NULL CHECK (char_length(character_name) >= 1 AND char_length(character_name) <= 120),
  topic text CHECK (topic IS NULL OR topic IN ('lore', 'daily', 'funfact')),
  title text NOT NULL CHECK (char_length(title) >= 1 AND char_length(title) <= 200),
  content text NOT NULL CHECK (char_length(content) >= 1 AND char_length(content) <= 15000),
  image_url text,
  is_public boolean NOT NULL DEFAULT true,
  author_id uuid,
  client_created_at bigint NOT NULL DEFAULT (extract(epoch from now()) * 1000)::bigint,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION public.is_valid_artwork_image_url(p_url text)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT p_url IS NOT NULL
    AND char_length(p_url) >= 1
    AND char_length(p_url) <= 900000
    AND (
      p_url ~* '^data:image/(png|jpeg|jpg|webp|gif|avif|bmp|x-icon|vnd\.microsoft\.icon|tiff|heic|heif|apng);base64,[A-Za-z0-9+/=\r\n]+$'
      OR p_url ~* '^https?://[^[:space:]]+$'
      OR p_url = 'about:blank'
      OR (
        p_url ~ '^/[A-Za-z0-9_./-]+$'
        AND left(p_url, 2) <> '//'
        AND p_url NOT LIKE '%..%'
      )
    );
$$;

REVOKE ALL ON FUNCTION public.is_valid_artwork_image_url(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_valid_artwork_image_url(text) TO anon, authenticated, service_role;

CREATE TABLE IF NOT EXISTS public.artworks (
  id text PRIMARY KEY CHECK (id ~ '^[A-Za-z0-9_-]{1,128}$'),
  character_name text NOT NULL CHECK (char_length(character_name) >= 1 AND char_length(character_name) <= 120),
  artist_name text NOT NULL CHECK (char_length(artist_name) >= 1 AND char_length(artist_name) <= 120),
  image_data_url text NOT NULL,
  note text,
  tags jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(tags) = 'array'),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved')),
  author_id uuid,
  client_created_at bigint NOT NULL DEFAULT (extract(epoch from now()) * 1000)::bigint,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT artworks_image_data_url_check CHECK (public.is_valid_artwork_image_url(image_data_url))
);

ALTER TABLE public.artworks
  DROP CONSTRAINT IF EXISTS artworks_image_data_url_check;
ALTER TABLE public.artworks
  ADD CONSTRAINT artworks_image_data_url_check CHECK (public.is_valid_artwork_image_url(image_data_url));

CREATE TABLE IF NOT EXISTS public.artwork_delete_secrets (
  artwork_id text PRIMARY KEY REFERENCES public.artworks(id) ON DELETE CASCADE,
  pin_salt text NOT NULL CHECK (char_length(pin_salt) >= 8),
  pin_hash text NOT NULL CHECK (char_length(pin_hash) = 64),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.submitted_ideas (
  id text PRIMARY KEY CHECK (id ~ '^[A-Za-z0-9_-]{1,128}$'),
  title text NOT NULL CHECK (char_length(title) >= 1 AND char_length(title) <= 200),
  content text NOT NULL CHECK (char_length(content) >= 1 AND char_length(content) <= 5000),
  author text,
  postcard_style text CHECK (postcard_style IS NULL OR postcard_style IN ('classic', 'botanical', 'starlight')),
  likes integer NOT NULL DEFAULT 0 CHECK (likes >= 0 AND likes <= 100000000),
  admin_comments jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(admin_comments) = 'array'),
  is_public boolean NOT NULL DEFAULT true,
  author_id uuid,
  client_created_at bigint NOT NULL DEFAULT (extract(epoch from now()) * 1000)::bigint,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.character_like_receipts (
  target_id text NOT NULL REFERENCES public.characters(id) ON DELETE CASCADE,
  voter_key text NOT NULL CHECK (voter_key ~ '^[A-Za-z0-9_-]{4,128}$'),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (target_id, voter_key)
);

CREATE TABLE IF NOT EXISTS public.idea_like_receipts (
  target_id text NOT NULL REFERENCES public.submitted_ideas(id) ON DELETE CASCADE,
  voter_key text NOT NULL CHECK (voter_key ~ '^[A-Za-z0-9_-]{4,128}$'),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (target_id, voter_key)
);

-- ----------------------------------------------------------------------
-- 2. INDEXES FOR QUERIES, LEADERBOARD & RECEIPT LOOKUPS
-- ----------------------------------------------------------------------

CREATE INDEX IF NOT EXISTS idx_characters_public_created
  ON public.characters (client_created_at DESC)
  WHERE is_public = true;

CREATE INDEX IF NOT EXISTS idx_characters_public_likes
  ON public.characters (likes DESC, client_created_at DESC)
  WHERE is_public = true;

CREATE INDEX IF NOT EXISTS idx_roleplay_scenarios_public_created
  ON public.roleplay_scenarios (client_created_at DESC)
  WHERE is_public = true;

CREATE INDEX IF NOT EXISTS idx_character_notes_public_char_created
  ON public.character_notes (character_id, client_created_at DESC)
  WHERE is_public = true;

CREATE INDEX IF NOT EXISTS idx_artworks_status_created
  ON public.artworks (status, client_created_at DESC);

CREATE INDEX IF NOT EXISTS idx_submitted_ideas_public_created
  ON public.submitted_ideas (client_created_at DESC)
  WHERE is_public = true;

CREATE INDEX IF NOT EXISTS idx_character_like_receipts_voter
  ON public.character_like_receipts (voter_key, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_idea_like_receipts_voter
  ON public.idea_like_receipts (voter_key, created_at DESC);

-- ----------------------------------------------------------------------
-- 3. AUTHORITATIVE ADMIN CHECK HELPER
-- ----------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT (SELECT auth.uid()) IS NOT NULL AND EXISTS (
    SELECT 1
    FROM auth.users u
    WHERE u.id = (SELECT auth.uid())
      AND u.deleted_at IS NULL
      AND (u.banned_until IS NULL OR u.banned_until <= now())
      AND u.email_confirmed_at IS NOT NULL
      AND (
        lower(coalesce(u.email, '')) = 'vonhatnguyenhuong@gmail.com'
        OR EXISTS (
          SELECT 1
          FROM public.admins a
          WHERE a.user_id = u.id
            AND lower(coalesce(a.email, '')) = lower(coalesce(u.email, ''))
        )
      )
  );
$$;

CREATE OR REPLACE FUNCTION public.check_is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT public.is_admin();
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated, service_role;

REVOKE ALL ON FUNCTION public.check_is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.check_is_admin() TO anon, authenticated, service_role;

-- ----------------------------------------------------------------------
-- 4. LEAST-PRIVILEGE POSTGRESQL GRANTS & ROW LEVEL SECURITY (RLS)
-- ----------------------------------------------------------------------

-- Ensure Supabase API roles can resolve objects in public schema.
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

-- Reset privileges explicitly on this application's tables before applying least-privilege grants.
REVOKE ALL ON TABLE
  public.admins,
  public.aquarium_config,
  public.site_stats,
  public.playlists,
  public.characters,
  public.roleplay_scenarios,
  public.character_notes,
  public.artworks,
  public.artwork_delete_secrets,
  public.submitted_ideas,
  public.character_like_receipts,
  public.idea_like_receipts
FROM PUBLIC, anon, authenticated;

-- Service role retains full administrative privileges on application tables.
GRANT ALL ON TABLE
  public.admins,
  public.aquarium_config,
  public.site_stats,
  public.playlists,
  public.characters,
  public.roleplay_scenarios,
  public.character_notes,
  public.artworks,
  public.artwork_delete_secrets,
  public.submitted_ideas,
  public.character_like_receipts,
  public.idea_like_receipts
TO service_role;

-- Public read-only SELECT privileges for anon (strictly scoped by RLS policies below).
-- Protected tables (admins, artwork_delete_secrets, character_like_receipts, idea_like_receipts) have ZERO grants for anon.
GRANT SELECT ON TABLE
  public.aquarium_config,
  public.site_stats,
  public.playlists,
  public.characters,
  public.roleplay_scenarios,
  public.character_notes,
  public.artworks,
  public.submitted_ideas
TO anon;

-- Authenticated role receives CRUD on admin-managed tables (enforced by is_admin() RLS on writes),
-- and SELECT-only on like receipt tables (receipt writes occur atomically via visitor RPCs).
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.admins,
  public.aquarium_config,
  public.site_stats,
  public.playlists,
  public.characters,
  public.roleplay_scenarios,
  public.character_notes,
  public.artworks,
  public.submitted_ideas
TO authenticated;

GRANT SELECT ON TABLE
  public.character_like_receipts,
  public.idea_like_receipts
TO authenticated;

ALTER TABLE public.admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.aquarium_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.playlists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.characters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roleplay_scenarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.character_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.artworks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.artwork_delete_secrets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.submitted_ideas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.character_like_receipts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.idea_like_receipts ENABLE ROW LEVEL SECURITY;

-- admins
DROP POLICY IF EXISTS "admins_select_self_or_admin" ON public.admins;
DROP POLICY IF EXISTS "admins_select_admin_only" ON public.admins;
DROP POLICY IF EXISTS "admins_write_admin_only" ON public.admins;
DROP POLICY IF EXISTS "admins_insert_admin_only" ON public.admins;
DROP POLICY IF EXISTS "admins_update_admin_only" ON public.admins;
DROP POLICY IF EXISTS "admins_delete_admin_only" ON public.admins;

CREATE POLICY "admins_select_admin_only" ON public.admins
  FOR SELECT TO authenticated
  USING ((SELECT public.is_admin()));

CREATE POLICY "admins_insert_admin_only" ON public.admins
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.is_admin()));

CREATE POLICY "admins_update_admin_only" ON public.admins
  FOR UPDATE TO authenticated
  USING ((SELECT public.is_admin()))
  WITH CHECK ((SELECT public.is_admin()));

CREATE POLICY "admins_delete_admin_only" ON public.admins
  FOR DELETE TO authenticated
  USING ((SELECT public.is_admin()));

-- aquarium_config
DROP POLICY IF EXISTS "aquarium_config_public_read" ON public.aquarium_config;
DROP POLICY IF EXISTS "aquarium_config_admin_write" ON public.aquarium_config;
DROP POLICY IF EXISTS "aquarium_config_admin_insert" ON public.aquarium_config;
DROP POLICY IF EXISTS "aquarium_config_admin_update" ON public.aquarium_config;
DROP POLICY IF EXISTS "aquarium_config_admin_delete" ON public.aquarium_config;

CREATE POLICY "aquarium_config_public_read" ON public.aquarium_config
  FOR SELECT TO anon, authenticated
  USING (id = 'main');

CREATE POLICY "aquarium_config_admin_insert" ON public.aquarium_config
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.is_admin()));

CREATE POLICY "aquarium_config_admin_update" ON public.aquarium_config
  FOR UPDATE TO authenticated
  USING ((SELECT public.is_admin()))
  WITH CHECK ((SELECT public.is_admin()));

CREATE POLICY "aquarium_config_admin_delete" ON public.aquarium_config
  FOR DELETE TO authenticated
  USING ((SELECT public.is_admin()));

-- site_stats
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

-- playlists
DROP POLICY IF EXISTS "playlists_public_read" ON public.playlists;
DROP POLICY IF EXISTS "playlists_admin_write" ON public.playlists;
DROP POLICY IF EXISTS "playlists_admin_insert" ON public.playlists;
DROP POLICY IF EXISTS "playlists_admin_update" ON public.playlists;
DROP POLICY IF EXISTS "playlists_admin_delete" ON public.playlists;

CREATE POLICY "playlists_public_read" ON public.playlists
  FOR SELECT TO anon, authenticated
  USING (id = 'webMusic');

CREATE POLICY "playlists_admin_insert" ON public.playlists
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.is_admin()));

CREATE POLICY "playlists_admin_update" ON public.playlists
  FOR UPDATE TO authenticated
  USING ((SELECT public.is_admin()))
  WITH CHECK ((SELECT public.is_admin()));

CREATE POLICY "playlists_admin_delete" ON public.playlists
  FOR DELETE TO authenticated
  USING ((SELECT public.is_admin()));

-- characters
DROP POLICY IF EXISTS "characters_public_or_admin_read" ON public.characters;
DROP POLICY IF EXISTS "characters_admin_write" ON public.characters;
DROP POLICY IF EXISTS "characters_admin_insert" ON public.characters;
DROP POLICY IF EXISTS "characters_admin_update" ON public.characters;
DROP POLICY IF EXISTS "characters_admin_delete" ON public.characters;

CREATE POLICY "characters_public_or_admin_read" ON public.characters
  FOR SELECT TO anon, authenticated
  USING (is_public = true OR (SELECT public.is_admin()));

CREATE POLICY "characters_admin_insert" ON public.characters
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.is_admin()));

CREATE POLICY "characters_admin_update" ON public.characters
  FOR UPDATE TO authenticated
  USING ((SELECT public.is_admin()))
  WITH CHECK ((SELECT public.is_admin()));

CREATE POLICY "characters_admin_delete" ON public.characters
  FOR DELETE TO authenticated
  USING ((SELECT public.is_admin()));

-- roleplay_scenarios
DROP POLICY IF EXISTS "roleplay_scenarios_public_or_admin_read" ON public.roleplay_scenarios;
DROP POLICY IF EXISTS "roleplay_scenarios_admin_write" ON public.roleplay_scenarios;
DROP POLICY IF EXISTS "roleplay_scenarios_admin_insert" ON public.roleplay_scenarios;
DROP POLICY IF EXISTS "roleplay_scenarios_admin_update" ON public.roleplay_scenarios;
DROP POLICY IF EXISTS "roleplay_scenarios_admin_delete" ON public.roleplay_scenarios;

CREATE POLICY "roleplay_scenarios_public_or_admin_read" ON public.roleplay_scenarios
  FOR SELECT TO anon, authenticated
  USING (is_public = true OR (SELECT public.is_admin()));

CREATE POLICY "roleplay_scenarios_admin_insert" ON public.roleplay_scenarios
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.is_admin()));

CREATE POLICY "roleplay_scenarios_admin_update" ON public.roleplay_scenarios
  FOR UPDATE TO authenticated
  USING ((SELECT public.is_admin()))
  WITH CHECK ((SELECT public.is_admin()));

CREATE POLICY "roleplay_scenarios_admin_delete" ON public.roleplay_scenarios
  FOR DELETE TO authenticated
  USING ((SELECT public.is_admin()));

-- character_notes
DROP POLICY IF EXISTS "character_notes_public_or_admin_read" ON public.character_notes;
DROP POLICY IF EXISTS "character_notes_admin_write" ON public.character_notes;
DROP POLICY IF EXISTS "character_notes_admin_insert" ON public.character_notes;
DROP POLICY IF EXISTS "character_notes_admin_update" ON public.character_notes;
DROP POLICY IF EXISTS "character_notes_admin_delete" ON public.character_notes;

CREATE POLICY "character_notes_public_or_admin_read" ON public.character_notes
  FOR SELECT TO anon, authenticated
  USING (is_public = true OR (SELECT public.is_admin()));

CREATE POLICY "character_notes_admin_insert" ON public.character_notes
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.is_admin()));

CREATE POLICY "character_notes_admin_update" ON public.character_notes
  FOR UPDATE TO authenticated
  USING ((SELECT public.is_admin()))
  WITH CHECK ((SELECT public.is_admin()));

CREATE POLICY "character_notes_admin_delete" ON public.character_notes
  FOR DELETE TO authenticated
  USING ((SELECT public.is_admin()));

-- artworks (pending hidden from public, approved visible to everyone)
DROP POLICY IF EXISTS "artworks_approved_or_admin_read" ON public.artworks;
DROP POLICY IF EXISTS "artworks_admin_write" ON public.artworks;
DROP POLICY IF EXISTS "artworks_admin_insert" ON public.artworks;
DROP POLICY IF EXISTS "artworks_admin_update" ON public.artworks;
DROP POLICY IF EXISTS "artworks_admin_delete" ON public.artworks;

CREATE POLICY "artworks_approved_or_admin_read" ON public.artworks
  FOR SELECT TO anon, authenticated
  USING (status = 'approved' OR (SELECT public.is_admin()));

CREATE POLICY "artworks_admin_insert" ON public.artworks
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.is_admin()));

CREATE POLICY "artworks_admin_update" ON public.artworks
  FOR UPDATE TO authenticated
  USING ((SELECT public.is_admin()))
  WITH CHECK ((SELECT public.is_admin()));

CREATE POLICY "artworks_admin_delete" ON public.artworks
  FOR DELETE TO authenticated
  USING ((SELECT public.is_admin()));

-- submitted_ideas
DROP POLICY IF EXISTS "submitted_ideas_public_or_admin_read" ON public.submitted_ideas;
DROP POLICY IF EXISTS "submitted_ideas_admin_write" ON public.submitted_ideas;
DROP POLICY IF EXISTS "submitted_ideas_admin_insert" ON public.submitted_ideas;
DROP POLICY IF EXISTS "submitted_ideas_admin_update" ON public.submitted_ideas;
DROP POLICY IF EXISTS "submitted_ideas_admin_delete" ON public.submitted_ideas;

CREATE POLICY "submitted_ideas_public_or_admin_read" ON public.submitted_ideas
  FOR SELECT TO anon, authenticated
  USING (is_public = true OR (SELECT public.is_admin()));

CREATE POLICY "submitted_ideas_admin_insert" ON public.submitted_ideas
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.is_admin()));

CREATE POLICY "submitted_ideas_admin_update" ON public.submitted_ideas
  FOR UPDATE TO authenticated
  USING ((SELECT public.is_admin()))
  WITH CHECK ((SELECT public.is_admin()));

CREATE POLICY "submitted_ideas_admin_delete" ON public.submitted_ideas
  FOR DELETE TO authenticated
  USING ((SELECT public.is_admin()));

-- like receipt tables: admin read only (mutations happen atomically via visitor RPCs below)
DROP POLICY IF EXISTS "character_like_receipts_admin_read" ON public.character_like_receipts;
CREATE POLICY "character_like_receipts_admin_read" ON public.character_like_receipts
  FOR SELECT TO authenticated
  USING ((SELECT public.is_admin()));

DROP POLICY IF EXISTS "idea_like_receipts_admin_read" ON public.idea_like_receipts;
CREATE POLICY "idea_like_receipts_admin_read" ON public.idea_like_receipts
  FOR SELECT TO authenticated
  USING ((SELECT public.is_admin()));

-- ----------------------------------------------------------------------
-- 5. SAFE PUBLIC / VISITOR RPCs (Atomic, Concurrency-Safe & Validated)
-- ----------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.get_voter_liked_character_ids(p_voter_key text)
RETURNS text[]
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT coalesce(array_agg(r.target_id ORDER BY r.created_at DESC), ARRAY[]::text[])
  FROM public.character_like_receipts r
  INNER JOIN public.characters c ON c.id = r.target_id
  WHERE trim(coalesce(p_voter_key, '')) ~ '^[A-Za-z0-9_-]{4,128}$'
    AND r.voter_key = trim(p_voter_key)
    AND (c.is_public = true OR public.is_admin());
$$;

CREATE OR REPLACE FUNCTION public.toggle_character_like(
  p_character_id text,
  p_voter_key text,
  p_desired_liked boolean DEFAULT true
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_char_id text := trim(coalesce(p_character_id, ''));
  v_voter text := trim(coalesce(p_voter_key, ''));
  v_desired boolean := coalesce(p_desired_liked, true);
  v_changed integer := 0;
  v_likes integer;
BEGIN
  IF v_char_id !~ '^[A-Za-z0-9_-]{1,128}$' OR v_voter !~ '^[A-Za-z0-9_-]{4,128}$' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Invalid parameters');
  END IF;

  -- Serialize all concurrent like/unlike mutations on this character row first.
  -- Under READ COMMITTED, waiting transactions re-read the latest committed likes
  -- once the lock holder commits, and locking parent -> receipt prevents deadlocks.
  SELECT likes
  INTO v_likes
  FROM public.characters
  WHERE id = v_char_id AND is_public = true
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Character not found');
  END IF;

  IF v_desired THEN
    INSERT INTO public.character_like_receipts (target_id, voter_key)
    VALUES (v_char_id, v_voter)
    ON CONFLICT (target_id, voter_key) DO NOTHING;

    GET DIAGNOSTICS v_changed = ROW_COUNT;

    IF v_changed > 0 THEN
      UPDATE public.characters
      SET likes = LEAST(100000000, likes + 1), updated_at = now()
      WHERE id = v_char_id
      RETURNING likes INTO v_likes;
    END IF;

    RETURN jsonb_build_object('ok', true, 'liked', true, 'likes', v_likes);
  ELSE
    DELETE FROM public.character_like_receipts
    WHERE target_id = v_char_id AND voter_key = v_voter;

    GET DIAGNOSTICS v_changed = ROW_COUNT;

    IF v_changed > 0 THEN
      UPDATE public.characters
      SET likes = GREATEST(0, likes - 1), updated_at = now()
      WHERE id = v_char_id
      RETURNING likes INTO v_likes;
    END IF;

    RETURN jsonb_build_object('ok', true, 'liked', false, 'likes', v_likes);
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.add_character_comment(
  p_character_id text,
  p_comment_id text,
  p_author text,
  p_content text,
  p_created_at bigint DEFAULT (extract(epoch from now()) * 1000)::bigint
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_char_id text := trim(coalesce(p_character_id, ''));
  v_cmt_id text := trim(coalesce(p_comment_id, ''));
  v_author text := left(coalesce(nullif(trim(p_author), ''), 'Khách'), 100);
  v_content text := left(trim(coalesce(p_content, '')), 2000);
  v_now_ms bigint := (extract(epoch from clock_timestamp()) * 1000)::bigint;
  v_created_at bigint := LEAST(GREATEST(coalesce(p_created_at, v_now_ms), 0), v_now_ms + 60000);
  v_existing jsonb;
  v_new_item jsonb;
  v_merged jsonb;
BEGIN
  IF v_char_id !~ '^[A-Za-z0-9_-]{1,128}$'
     OR v_cmt_id !~ '^[A-Za-z0-9_-]{1,128}$'
     OR char_length(v_content) < 1 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Invalid comment input');
  END IF;

  SELECT CASE
    WHEN jsonb_typeof(comments) = 'array' THEN comments
    ELSE '[]'::jsonb
  END
  INTO v_existing
  FROM public.characters
  WHERE id = v_char_id AND is_public = true
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Character not found');
  END IF;

  v_new_item := jsonb_build_object(
    'id', v_cmt_id,
    'author', v_author,
    'content', v_content,
    'createdAt', v_created_at
  );

  -- Append idempotently if comment id does not exist yet, keeping newest 100 in insertion order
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

  UPDATE public.characters
  SET comments = v_merged, updated_at = now()
  WHERE id = v_char_id;

  RETURN jsonb_build_object('ok', true, 'comments', v_merged);
END;
$$;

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

  -- Sanitize tags strictly to <= 15 non-empty strings of max 100 chars each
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

CREATE OR REPLACE FUNCTION public.submit_public_idea(
  p_id text,
  p_title text,
  p_content text,
  p_author text DEFAULT NULL,
  p_postcard_style text DEFAULT 'classic',
  p_client_created_at bigint DEFAULT (extract(epoch from now()) * 1000)::bigint
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_id text := trim(coalesce(p_id, ''));
  v_content text := left(trim(coalesce(p_content, '')), 5000);
  v_title text := left(coalesce(nullif(trim(p_title), ''), 'Ý tưởng'), 200);
  v_author text := CASE WHEN p_author IS NULL OR trim(p_author) = '' THEN NULL ELSE left(trim(p_author), 120) END;
  v_style text := CASE WHEN p_postcard_style IN ('classic', 'botanical', 'starlight') THEN p_postcard_style ELSE 'classic' END;
  v_now_ms bigint := (extract(epoch from clock_timestamp()) * 1000)::bigint;
  v_created_at bigint := LEAST(GREATEST(coalesce(p_client_created_at, v_now_ms), 0), v_now_ms + 60000);
  v_inserted_id text;
BEGIN
  IF v_id !~ '^[A-Za-z0-9_-]{1,128}$' OR char_length(v_content) < 1 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Invalid idea content');
  END IF;

  INSERT INTO public.submitted_ideas (
    id, title, content, author, postcard_style, likes, admin_comments, is_public, author_id, client_created_at, created_at, updated_at
  )
  VALUES (
    v_id, v_title, v_content, v_author, v_style, 0, '[]'::jsonb, true, auth.uid(),
    v_created_at, now(), now()
  )
  ON CONFLICT (id) DO NOTHING
  RETURNING id INTO v_inserted_id;

  IF v_inserted_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Duplicate idea id');
  END IF;

  RETURN jsonb_build_object('ok', true, 'id', v_inserted_id);
END;
$$;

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

CREATE OR REPLACE FUNCTION public.toggle_idea_like(
  p_idea_id text,
  p_voter_key text,
  p_desired_liked boolean DEFAULT true
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_idea_id text := trim(coalesce(p_idea_id, ''));
  v_voter text := trim(coalesce(p_voter_key, ''));
  v_desired boolean := coalesce(p_desired_liked, true);
  v_changed integer := 0;
  v_likes integer;
BEGIN
  IF v_idea_id !~ '^[A-Za-z0-9_-]{1,128}$' OR v_voter !~ '^[A-Za-z0-9_-]{4,128}$' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Invalid parameters');
  END IF;

  -- Serialize concurrent like/unlike mutations on this idea row before touching receipts.
  SELECT likes
  INTO v_likes
  FROM public.submitted_ideas
  WHERE id = v_idea_id AND is_public = true
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Idea not found');
  END IF;

  IF v_desired THEN
    INSERT INTO public.idea_like_receipts (target_id, voter_key)
    VALUES (v_idea_id, v_voter)
    ON CONFLICT (target_id, voter_key) DO NOTHING;

    GET DIAGNOSTICS v_changed = ROW_COUNT;

    IF v_changed > 0 THEN
      UPDATE public.submitted_ideas
      SET likes = LEAST(100000000, likes + 1), updated_at = now()
      WHERE id = v_idea_id
      RETURNING likes INTO v_likes;
    END IF;

    RETURN jsonb_build_object('ok', true, 'liked', true, 'likes', v_likes);
  ELSE
    DELETE FROM public.idea_like_receipts
    WHERE target_id = v_idea_id AND voter_key = v_voter;

    GET DIAGNOSTICS v_changed = ROW_COUNT;

    IF v_changed > 0 THEN
      UPDATE public.submitted_ideas
      SET likes = GREATEST(0, likes - 1), updated_at = now()
      WHERE id = v_idea_id
      RETURNING likes INTO v_likes;
    END IF;

    RETURN jsonb_build_object('ok', true, 'liked', false, 'likes', v_likes);
  END IF;
END;
$$;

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

REVOKE ALL ON FUNCTION public.get_voter_liked_character_ids(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_voter_liked_character_ids(text) TO anon, authenticated, service_role;

REVOKE ALL ON FUNCTION public.toggle_character_like(text, text, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.toggle_character_like(text, text, boolean) TO anon, authenticated, service_role;

REVOKE ALL ON FUNCTION public.add_character_comment(text, text, text, text, bigint) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.add_character_comment(text, text, text, text, bigint) TO anon, authenticated, service_role;

REVOKE ALL ON FUNCTION public.submit_pending_artwork(text, text, text, text, text, jsonb, bigint, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_pending_artwork(text, text, text, text, text, jsonb, bigint, text) TO anon, authenticated, service_role;

REVOKE ALL ON FUNCTION public.set_artwork_delete_pin(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.set_artwork_delete_pin(text, text) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.delete_own_artwork(text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.delete_own_artwork(text, text, text) TO anon, authenticated, service_role;

REVOKE ALL ON FUNCTION public.submit_public_idea(text, text, text, text, text, bigint) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_public_idea(text, text, text, text, text, bigint) TO anon, authenticated, service_role;

REVOKE ALL ON FUNCTION public.get_voter_liked_idea_ids(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_voter_liked_idea_ids(text) TO anon, authenticated, service_role;

REVOKE ALL ON FUNCTION public.toggle_idea_like(text, text, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.toggle_idea_like(text, text, boolean) TO anon, authenticated, service_role;

REVOKE ALL ON FUNCTION public.add_idea_admin_comment(text, text, text, text, bigint) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.add_idea_admin_comment(text, text, text, text, bigint) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.increment_visitor_count() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.increment_visitor_count() TO anon, authenticated, service_role;

-- ----------------------------------------------------------------------
-- 6. ENABLE SUPABASE REALTIME FOR MULTI-DEVICE SYNC
-- ----------------------------------------------------------------------

DO $$
DECLARE tbl text;
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    FOREACH tbl IN ARRAY ARRAY[
      'aquarium_config',
      'site_stats',
      'playlists',
      'characters',
      'roleplay_scenarios',
      'character_notes',
      'artworks',
      'submitted_ideas'
    ]
    LOOP
      IF NOT EXISTS (
        SELECT 1
        FROM pg_publication_tables
        WHERE pubname = 'supabase_realtime'
          AND schemaname = 'public'
          AND tablename = tbl
      ) THEN
        EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', tbl);
      END IF;
    END LOOP;
  END IF;
END $$;
