-- ============================================================================
-- 006_chat_home_mall_outfits.sql
-- v2 Genişleme:
--   1. Civciv (chick) karakteri + 3D Tişört seçimi (profiles.tshirt_id)
--   2. Canlı mesajlaşma (chat_messages + send_chat_message RPC + Realtime)
--   3. AVM ortak sahiplik envanteri (home_owned_items + buy_mall_item RPC)
--   4. Ev yerleşim düzeni (home_placements + place/move/remove RPC + Realtime)
--   5. İsteğe bağlı Google Maps canlı konum bağlantısı (profile_locations + RPC)
-- ============================================================================

-- 1. Profiles: 'chick' karakteri + tshirt_id sütunu
DO $$
DECLARE
  v_conname text;
BEGIN
  FOR v_conname IN
    SELECT c.conname
    FROM pg_constraint c
    WHERE c.conrelid = 'public.profiles'::regclass
      AND c.contype = 'c'
      AND pg_get_constraintdef(c.oid) ILIKE '%character_id%'
  LOOP
    EXECUTE format('ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS %I', v_conname);
  END LOOP;
END $$;

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_character_id_check
  CHECK (character_id IN ('cat', 'dog', 'bubu', 'dudu', 'chick'));

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS tshirt_id text NOT NULL DEFAULT 'white_ugurcan';

DO $$
DECLARE
  v_conname text;
BEGIN
  FOR v_conname IN
    SELECT c.conname
    FROM pg_constraint c
    WHERE c.conrelid = 'public.profiles'::regclass
      AND c.contype = 'c'
      AND pg_get_constraintdef(c.oid) ILIKE '%tshirt_id%'
  LOOP
    EXECUTE format('ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS %I', v_conname);
  END LOOP;
END $$;

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_tshirt_id_check
  CHECK (tshirt_id IN ('white_ugurcan', 'plain_black', 'couple_heart', 'mint_oversize', 'chef_gold'));

DROP FUNCTION IF EXISTS public.update_my_profile(text, text);
DROP FUNCTION IF EXISTS public.update_my_profile(text, text, text);

CREATE OR REPLACE FUNCTION public.update_my_profile(
  p_display_name text,
  p_character_id text,
  p_tshirt_id text DEFAULT 'white_ugurcan'
)
RETURNS TABLE(id text, display_name text, avatar_color text, character_id text, tshirt_id text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_profile text := public.current_profile_id();
  v_name text := left(trim(COALESCE(p_display_name, '')), 20);
  v_tshirt text := COALESCE(NULLIF(trim(p_tshirt_id), ''), 'white_ugurcan');
BEGIN
  IF v_profile IS NULL THEN
    RAISE EXCEPTION 'Unauthenticated profile';
  END IF;

  IF p_character_id NOT IN ('cat', 'dog', 'bubu', 'dudu', 'chick') THEN
    RAISE EXCEPTION 'Invalid character_id';
  END IF;

  IF v_tshirt NOT IN ('white_ugurcan', 'plain_black', 'couple_heart', 'mint_oversize', 'chef_gold') THEN
    RAISE EXCEPTION 'Invalid tshirt_id';
  END IF;

  IF v_tshirt NOT IN ('white_ugurcan', 'plain_black') THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.home_owned_items
      WHERE item_id = ('tshirt_' || v_tshirt) AND quantity >= 1
    ) THEN
      v_tshirt := 'white_ugurcan';
    END IF;
  END IF;

  IF length(v_name) < 1 THEN
    v_name := CASE WHEN v_profile = 'p1' THEN 'Şef 1' ELSE 'Şef 2' END;
  END IF;

  RETURN QUERY
  UPDATE public.profiles p
  SET display_name = v_name,
      character_id = p_character_id,
      tshirt_id = v_tshirt,
      updated_at = now()
  WHERE p.id = v_profile
  RETURNING p.id, p.display_name, p.avatar_color, p.character_id, p.tshirt_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.update_my_tshirt(
  p_tshirt_id text
)
RETURNS TABLE(ok boolean, tshirt_id text, error_code text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_profile text := public.current_profile_id();
BEGIN
  IF v_profile IS NULL THEN
    RETURN QUERY SELECT false, 'white_ugurcan'::text, 'UNAUTHENTICATED';
    RETURN;
  END IF;

  IF p_tshirt_id NOT IN ('white_ugurcan', 'plain_black', 'couple_heart', 'mint_oversize', 'chef_gold') THEN
    RETURN QUERY SELECT false, 'white_ugurcan'::text, 'INVALID_TSHIRT';
    RETURN;
  END IF;

  IF p_tshirt_id NOT IN ('white_ugurcan', 'plain_black') THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.home_owned_items
      WHERE item_id = ('tshirt_' || p_tshirt_id) AND quantity >= 1
    ) THEN
      RETURN QUERY SELECT false, 'white_ugurcan'::text, 'NOT_OWNED';
      RETURN;
    END IF;
  END IF;

  UPDATE public.profiles
  SET tshirt_id = p_tshirt_id,
      updated_at = now()
  WHERE id = v_profile;

  RETURN QUERY SELECT true, p_tshirt_id, NULL::text;
END;
$$;

-- 2. Canlı Sohbet Mesajları
CREATE TABLE IF NOT EXISTS public.chat_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id text NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  sender_name text NOT NULL,
  sender_character text NOT NULL,
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 240),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS chat_messages_created_at_idx
  ON public.chat_messages (created_at DESC);

ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "authenticated_read_chat_messages" ON public.chat_messages;
CREATE POLICY "authenticated_read_chat_messages" ON public.chat_messages
  FOR SELECT TO authenticated USING (true);

CREATE OR REPLACE FUNCTION public.send_chat_message(
  p_body text
)
RETURNS TABLE(
  ok boolean,
  id uuid,
  sender_id text,
  sender_name text,
  sender_character text,
  body text,
  created_at timestamptz,
  error_code text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_profile text := public.current_profile_id();
  v_clean text := left(trim(COALESCE(p_body, '')), 240);
  v_prof public.profiles%ROWTYPE;
  v_row public.chat_messages%ROWTYPE;
BEGIN
  IF v_profile IS NULL THEN
    RETURN QUERY SELECT false, NULL::uuid, NULL::text, NULL::text, NULL::text, NULL::text, NULL::timestamptz, 'UNAUTHENTICATED';
    RETURN;
  END IF;

  IF char_length(v_clean) < 1 THEN
    RETURN QUERY SELECT false, NULL::uuid, NULL::text, NULL::text, NULL::text, NULL::text, NULL::timestamptz, 'EMPTY_MESSAGE';
    RETURN;
  END IF;

  SELECT * INTO v_prof FROM public.profiles WHERE public.profiles.id = v_profile;

  INSERT INTO public.chat_messages (sender_id, sender_name, sender_character, body)
  VALUES (
    v_profile,
    COALESCE(v_prof.display_name, v_profile),
    COALESCE(v_prof.character_id, 'bubu'),
    v_clean
  )
  RETURNING * INTO v_row;

  RETURN QUERY SELECT true, v_row.id, v_row.sender_id, v_row.sender_name, v_row.sender_character, v_row.body, v_row.created_at, NULL::text;
END;
$$;

-- 3. Ortak AVM Envanteri
CREATE TABLE IF NOT EXISTS public.home_owned_items (
  item_id text PRIMARY KEY,
  category text NOT NULL CHECK (category IN ('florist', 'tech', 'clothing', 'tshirt')),
  quantity integer NOT NULL DEFAULT 0 CHECK (quantity >= 0),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.home_owned_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "authenticated_read_home_owned_items" ON public.home_owned_items;
CREATE POLICY "authenticated_read_home_owned_items" ON public.home_owned_items
  FOR SELECT TO authenticated USING (true);

DROP FUNCTION IF EXISTS public.buy_mall_item(text, text, integer);
DROP FUNCTION IF EXISTS public.buy_mall_item(text, text, integer, integer);

CREATE OR REPLACE FUNCTION public.buy_mall_item(
  p_item_id text,
  p_category text,
  p_unit_price integer,
  p_qty integer DEFAULT 1
)
RETURNS TABLE(ok boolean, new_coins integer, new_quantity integer, error_code text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_profile text := public.current_profile_id();
  v_req_qty integer := COALESCE(p_qty, 1);
  v_total integer;
  v_coins integer;
  v_qty integer;
BEGIN
  IF v_profile IS NULL THEN
    RETURN QUERY SELECT false, 0, 0, 'UNAUTHENTICATED';
    RETURN;
  END IF;

  IF p_unit_price <= 0 OR v_req_qty < 1 OR v_req_qty > 99 OR p_category NOT IN ('florist', 'tech', 'clothing', 'tshirt') THEN
    RETURN QUERY SELECT false, 0, 0, 'INVALID_ARGS';
    RETURN;
  END IF;

  IF p_category = 'tshirt' THEN
    v_req_qty := 1;
  END IF;

  SELECT coins INTO v_coins FROM public.home_state WHERE id = 'home' FOR UPDATE;
  IF NOT FOUND THEN
    RETURN QUERY SELECT false, 0, 0, 'MISSING_HOME';
    RETURN;
  END IF;

  IF p_category = 'tshirt' THEN
    SELECT quantity INTO v_qty FROM public.home_owned_items WHERE item_id = p_item_id;
    IF COALESCE(v_qty, 0) >= 1 THEN
      RETURN QUERY SELECT false, v_coins, v_qty, 'ALREADY_OWNED';
      RETURN;
    END IF;
  END IF;

  v_total := p_unit_price * v_req_qty;

  IF v_coins < v_total THEN
    RETURN QUERY SELECT false, v_coins, 0, 'INSUFFICIENT_COINS';
    RETURN;
  END IF;

  UPDATE public.home_state
  SET coins = public.home_state.coins - v_total,
      updated_at = now()
  WHERE id = 'home'
  RETURNING coins INTO v_coins;

  INSERT INTO public.home_owned_items (item_id, category, quantity)
  VALUES (p_item_id, p_category, v_req_qty)
  ON CONFLICT (item_id) DO UPDATE
  SET quantity = public.home_owned_items.quantity + EXCLUDED.quantity,
      updated_at = now()
  RETURNING quantity INTO v_qty;

  RETURN QUERY SELECT true, v_coins, v_qty, NULL::text;
END;
$$;

-- 4. Ev Yerleşim Düzeni
CREATE TABLE IF NOT EXISTS public.home_placements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id text NOT NULL,
  grid_x double precision NOT NULL,
  grid_z double precision NOT NULL,
  rotation_deg integer NOT NULL DEFAULT 0 CHECK (rotation_deg IN (0, 90, 180, 270)),
  placed_by text REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.home_placements REPLICA IDENTITY FULL;
ALTER TABLE public.home_placements ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "authenticated_read_home_placements" ON public.home_placements;
CREATE POLICY "authenticated_read_home_placements" ON public.home_placements
  FOR SELECT TO authenticated USING (true);

CREATE OR REPLACE FUNCTION public.place_home_item(
  p_item_id text,
  p_grid_x double precision,
  p_grid_z double precision,
  p_rotation_deg integer DEFAULT 0
)
RETURNS TABLE(ok boolean, placement_id uuid, error_code text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_profile text := public.current_profile_id();
  v_owned integer := 0;
  v_placed integer := 0;
  v_rot integer := COALESCE(p_rotation_deg, 0);
  v_new_id uuid;
BEGIN
  IF v_profile IS NULL THEN
    RETURN QUERY SELECT false, NULL::uuid, 'UNAUTHENTICATED';
    RETURN;
  END IF;

  IF v_rot NOT IN (0, 90, 180, 270) THEN
    RETURN QUERY SELECT false, NULL::uuid, 'INVALID_ROTATION';
    RETURN;
  END IF;

  SELECT quantity INTO v_owned
  FROM public.home_owned_items
  WHERE item_id = p_item_id
  FOR UPDATE;

  IF COALESCE(v_owned, 0) < 1 THEN
    RETURN QUERY SELECT false, NULL::uuid, 'NOT_OWNED';
    RETURN;
  END IF;

  SELECT COUNT(*) INTO v_placed
  FROM public.home_placements
  WHERE item_id = p_item_id;

  IF v_placed >= v_owned THEN
    RETURN QUERY SELECT false, NULL::uuid, 'NONE_AVAILABLE';
    RETURN;
  END IF;

  INSERT INTO public.home_placements (item_id, grid_x, grid_z, rotation_deg, placed_by)
  VALUES (p_item_id, p_grid_x, p_grid_z, v_rot, v_profile)
  RETURNING id INTO v_new_id;

  RETURN QUERY SELECT true, v_new_id, NULL::text;
END;
$$;

CREATE OR REPLACE FUNCTION public.move_home_item(
  p_placement_id uuid,
  p_grid_x double precision,
  p_grid_z double precision,
  p_rotation_deg integer DEFAULT 0
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_profile text := public.current_profile_id();
  v_rot integer := COALESCE(p_rotation_deg, 0);
BEGIN
  IF v_profile IS NULL OR v_rot NOT IN (0, 90, 180, 270) THEN
    RETURN false;
  END IF;

  UPDATE public.home_placements
  SET grid_x = p_grid_x,
      grid_z = p_grid_z,
      rotation_deg = v_rot,
      placed_by = v_profile,
      updated_at = now()
  WHERE id = p_placement_id;

  RETURN FOUND;
END;
$$;

CREATE OR REPLACE FUNCTION public.remove_home_item(
  p_placement_id uuid
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_profile text := public.current_profile_id();
BEGIN
  IF v_profile IS NULL THEN
    RETURN false;
  END IF;

  DELETE FROM public.home_placements
  WHERE id = p_placement_id;

  RETURN FOUND;
END;
$$;

-- 5. Google Maps Konum Linki (DB'de saklanır, arayüzde şimdilik gösterilmez)
CREATE TABLE IF NOT EXISTS public.profile_locations (
  profile_id text PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  lat double precision NOT NULL CHECK (lat BETWEEN -90 AND 90),
  lng double precision NOT NULL CHECK (lng BETWEEN -180 AND 180),
  accuracy double precision,
  google_maps_url text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.profile_locations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "authenticated_read_profile_locations" ON public.profile_locations;
CREATE POLICY "authenticated_read_profile_locations" ON public.profile_locations
  FOR SELECT TO authenticated USING (true);

CREATE OR REPLACE FUNCTION public.update_my_location(
  p_lat double precision,
  p_lng double precision,
  p_accuracy double precision DEFAULT NULL
)
RETURNS TABLE(ok boolean, google_maps_url text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_profile text := public.current_profile_id();
  v_url text;
BEGIN
  IF v_profile IS NULL THEN
    RETURN QUERY SELECT false, NULL::text;
    RETURN;
  END IF;

  IF p_lat IS NULL OR p_lng IS NULL OR p_lat < -90 OR p_lat > 90 OR p_lng < -180 OR p_lng > 180 THEN
    RETURN QUERY SELECT false, NULL::text;
    RETURN;
  END IF;

  v_url := 'https://www.google.com/maps?q='
    || to_char(round(p_lat::numeric, 6), 'FM990.000000')
    || ','
    || to_char(round(p_lng::numeric, 6), 'FM990.000000');

  INSERT INTO public.profile_locations (profile_id, lat, lng, accuracy, google_maps_url, updated_at)
  VALUES (v_profile, p_lat, p_lng, p_accuracy, v_url, now())
  ON CONFLICT (profile_id) DO UPDATE
  SET lat = EXCLUDED.lat,
      lng = EXCLUDED.lng,
      accuracy = EXCLUDED.accuracy,
      google_maps_url = EXCLUDED.google_maps_url,
      updated_at = now();

  RETURN QUERY SELECT true, v_url;
END;
$$;

-- Realtime yayınına ekle
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'chat_messages'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.chat_messages;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'home_owned_items'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.home_owned_items;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'home_placements'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.home_placements;
  END IF;
END $$;

GRANT EXECUTE ON FUNCTION public.update_my_profile(text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.update_my_tshirt(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.send_chat_message(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.buy_mall_item(text, text, integer, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.place_home_item(text, double precision, double precision, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.move_home_item(uuid, double precision, double precision, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.remove_home_item(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.update_my_location(double precision, double precision, double precision) TO authenticated;
