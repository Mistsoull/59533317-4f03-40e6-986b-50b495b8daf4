-- ============================================================================
-- 001_initial_schema.sql
-- Tek kalıcı ev ("home"), sabit 2 profil (p1, p2), 3 istasyon, ortak stok/cüzdan
-- ve tarif ilerlemesi.
-- ÖNEMLİ: Oyuncu koordinatları/animasyonu ASLA Postgres'e yazılmaz (sadece Broadcast).
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.profiles (
  id text PRIMARY KEY CHECK (id IN ('p1', 'p2')),
  auth_uid uuid UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL,
  display_name text NOT NULL,
  avatar_color text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.home_state (
  id text PRIMARY KEY DEFAULT 'home' CHECK (id = 'home'),
  coins integer NOT NULL DEFAULT 120 CHECK (coins >= 0),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.home_inventory (
  item_id text PRIMARY KEY,
  stage text NOT NULL CHECK (stage IN ('raw', 'prepped')),
  quantity integer NOT NULL DEFAULT 0 CHECK (quantity >= 0),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.kitchen_stations (
  id text PRIMARY KEY CHECK (id IN ('fridge', 'cutting_board', 'stove')),
  status text NOT NULL DEFAULT 'idle' CHECK (status IN ('idle', 'in_use', 'ready')),
  active_recipe_id text,
  station_payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  locked_by text REFERENCES public.profiles(id) ON DELETE SET NULL,
  lock_expires_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.recipe_progress (
  recipe_id text PRIMARY KEY CHECK (recipe_id IN ('menemen', 'mantarli_makarna', 'pankek')),
  in_game_cook_count integer NOT NULL DEFAULT 0 CHECK (in_game_cook_count >= 0),
  irl_cooked_count integer NOT NULL DEFAULT 0 CHECK (irl_cooked_count >= 0),
  irl_confirmed_p1 boolean NOT NULL DEFAULT false,
  irl_confirmed_p2 boolean NOT NULL DEFAULT false,
  irl_last_cooked_at timestamptz,
  irl_note text,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================================================
-- Row Level Security (RLS)
-- Sadece oturum açmış (ortak PIN ile giriş yapmış 2 sabit kullanıcı) erişebilir.
-- Yazma işlemleri güvenlik ve yarış durumu koruması için atomik RPC'lerle yapılır.
-- ============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.home_state ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.home_inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kitchen_stations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recipe_progress ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "authenticated_read_profiles" ON public.profiles;
CREATE POLICY "authenticated_read_profiles" ON public.profiles
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "authenticated_read_home_state" ON public.home_state;
CREATE POLICY "authenticated_read_home_state" ON public.home_state
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "authenticated_read_home_inventory" ON public.home_inventory;
CREATE POLICY "authenticated_read_home_inventory" ON public.home_inventory
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "authenticated_read_kitchen_stations" ON public.kitchen_stations;
CREATE POLICY "authenticated_read_kitchen_stations" ON public.kitchen_stations
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "authenticated_read_recipe_progress" ON public.recipe_progress;
CREATE POLICY "authenticated_read_recipe_progress" ON public.recipe_progress
  FOR SELECT TO authenticated USING (true);

-- Realtime Postgres Changes yayını
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'home_state'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.home_state;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'home_inventory'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.home_inventory;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'kitchen_stations'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.kitchen_stations;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'recipe_progress'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.recipe_progress;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'profiles'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.profiles;
  END IF;
END $$;


-- ============================================================================
-- 002_rpc_functions.sql
-- Yarış durumunu (race condition) önleyen atomik Postgres RPC fonksiyonları.
-- ============================================================================

-- Yardımcı: aktif JWT kullanıcısının profil kimliğini ('p1' | 'p2') çözer
CREATE OR REPLACE FUNCTION public.current_profile_id()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id FROM public.profiles WHERE auth_uid = auth.uid() LIMIT 1;
$$;

-- 1. Atomik İstasyon Kilidi Alma (TTL destekli)
CREATE OR REPLACE FUNCTION public.acquire_station_lock(
  p_station_id text,
  p_ttl_seconds integer DEFAULT 25
)
RETURNS TABLE(acquired boolean, locked_by text, lock_expires_at timestamptz)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_profile text := public.current_profile_id();
  v_row public.kitchen_stations%ROWTYPE;
BEGIN
  IF v_profile IS NULL THEN
    RAISE EXCEPTION 'Unauthenticated profile';
  END IF;

  UPDATE public.kitchen_stations ks
  SET locked_by = v_profile,
      lock_expires_at = now() + make_interval(secs => GREATEST(10, LEAST(p_ttl_seconds, 60))),
      status = CASE WHEN ks.status = 'idle' THEN 'in_use' ELSE ks.status END,
      updated_at = now()
  WHERE ks.id = p_station_id
    AND (ks.locked_by IS NULL OR ks.locked_by = v_profile OR ks.lock_expires_at < now())
  RETURNING * INTO v_row;

  IF FOUND THEN
    RETURN QUERY SELECT true, v_row.locked_by, v_row.lock_expires_at;
    RETURN;
  END IF;

  SELECT * INTO v_row FROM public.kitchen_stations WHERE id = p_station_id;
  RETURN QUERY SELECT false, v_row.locked_by, v_row.lock_expires_at;
END;
$$;

-- 2. Kilit Süresini Uzatma (Heartbeat)
CREATE OR REPLACE FUNCTION public.heartbeat_station_lock(
  p_station_id text,
  p_ttl_seconds integer DEFAULT 25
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

  UPDATE public.kitchen_stations
  SET lock_expires_at = now() + make_interval(secs => GREATEST(10, LEAST(p_ttl_seconds, 60))),
      updated_at = now()
  WHERE id = p_station_id
    AND locked_by = v_profile;

  RETURN FOUND;
END;
$$;

-- 3. İstasyon Kilidini Bırakma
CREATE OR REPLACE FUNCTION public.release_station_lock(
  p_station_id text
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

  UPDATE public.kitchen_stations
  SET locked_by = NULL,
      lock_expires_at = NULL,
      status = CASE WHEN status = 'in_use' THEN 'idle' ELSE status END,
      active_recipe_id = NULL,
      updated_at = now()
  WHERE id = p_station_id
    AND (locked_by = v_profile OR lock_expires_at < now());

  RETURN FOUND;
END;
$$;

-- 4. Marketten Atomik Malzeme Satın Alma
CREATE OR REPLACE FUNCTION public.buy_ingredient(
  p_item_id text,
  p_qty integer,
  p_unit_price integer
)
RETURNS TABLE(ok boolean, new_coins integer, new_quantity integer, error_code text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_profile text := public.current_profile_id();
  v_total integer;
  v_coins integer;
  v_qty integer;
BEGIN
  IF v_profile IS NULL THEN
    RETURN QUERY SELECT false, 0, 0, 'UNAUTHENTICATED';
    RETURN;
  END IF;

  IF p_qty <= 0 OR p_unit_price < 0 THEN
    RETURN QUERY SELECT false, 0, 0, 'INVALID_ARGS';
    RETURN;
  END IF;

  v_total := p_qty * p_unit_price;

  UPDATE public.home_state
  SET coins = coins - v_total,
      updated_at = now()
  WHERE id = 'home' AND coins >= v_total
  RETURNING coins INTO v_coins;

  IF NOT FOUND THEN
    SELECT coins INTO v_coins FROM public.home_state WHERE id = 'home';
    RETURN QUERY SELECT false, COALESCE(v_coins, 0), 0, 'INSUFFICIENT_COINS';
    RETURN;
  END IF;

  INSERT INTO public.home_inventory (item_id, stage, quantity, updated_at)
  VALUES (p_item_id, 'raw', p_qty, now())
  ON CONFLICT (item_id) DO UPDATE
    SET quantity = public.home_inventory.quantity + EXCLUDED.quantity,
        updated_at = now()
  RETURNING quantity INTO v_qty;

  RETURN QUERY SELECT true, v_coins, v_qty, NULL::text;
END;
$$;

-- 5. Ekonomik Kilitlenme Koruması (Acil Mutfak Destek Paketi)
CREATE OR REPLACE FUNCTION public.claim_pantry_support()
RETURNS TABLE(ok boolean, new_coins integer)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_profile text := public.current_profile_id();
  v_coins integer;
BEGIN
  IF v_profile IS NULL THEN
    RETURN QUERY SELECT false, 0;
    RETURN;
  END IF;

  UPDATE public.home_state
  SET coins = coins + 50,
      updated_at = now()
  WHERE id = 'home' AND coins < 30
  RETURNING coins INTO v_coins;

  IF NOT FOUND THEN
    SELECT coins INTO v_coins FROM public.home_state WHERE id = 'home';
    RETURN QUERY SELECT false, COALESCE(v_coins, 0);
    RETURN;
  END IF;

  RETURN QUERY SELECT true, v_coins;
END;
$$;

-- 6. Kesme Tahtasında Atomik Hazırlık Tamamlama
CREATE OR REPLACE FUNCTION public.complete_prep(
  p_raw_item_id text,
  p_prepped_item_id text
)
RETURNS TABLE(ok boolean, prepped_qty integer, error_code text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_profile text := public.current_profile_id();
  v_qty integer;
BEGIN
  IF v_profile IS NULL THEN
    RETURN QUERY SELECT false, 0, 'UNAUTHENTICATED';
    RETURN;
  END IF;

  -- Kilidi doğrula (boşsa veya kullanıcıdaysa devam)
  IF EXISTS (
    SELECT 1 FROM public.kitchen_stations
    WHERE id = 'cutting_board'
      AND locked_by IS NOT NULL
      AND locked_by <> v_profile
      AND lock_expires_at >= now()
  ) THEN
    RETURN QUERY SELECT false, 0, 'STATION_LOCKED';
    RETURN;
  END IF;

  UPDATE public.home_inventory
  SET quantity = quantity - 1,
      updated_at = now()
  WHERE item_id = p_raw_item_id AND stage = 'raw' AND quantity >= 1;

  IF NOT FOUND THEN
    RETURN QUERY SELECT false, 0, 'MISSING_RAW_ITEM';
    RETURN;
  END IF;

  INSERT INTO public.home_inventory (item_id, stage, quantity, updated_at)
  VALUES (p_prepped_item_id, 'prepped', 1, now())
  ON CONFLICT (item_id) DO UPDATE
    SET quantity = public.home_inventory.quantity + 1,
        updated_at = now()
  RETURNING quantity INTO v_qty;

  UPDATE public.kitchen_stations
  SET locked_by = NULL,
      lock_expires_at = NULL,
      status = 'idle',
      station_payload = jsonb_build_object('lastPrepped', p_prepped_item_id, 'by', v_profile, 'at', now()),
      updated_at = now()
  WHERE id = 'cutting_board';

  RETURN QUERY SELECT true, v_qty, NULL::text;
END;
$$;

-- 7. Ocakta Atomik Pişirme Tamamlama
CREATE OR REPLACE FUNCTION public.complete_cook(
  p_recipe_id text,
  p_required_items jsonb,
  p_reward_coins integer
)
RETURNS TABLE(ok boolean, new_coins integer, cook_count integer, error_code text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_profile text := public.current_profile_id();
  v_item jsonb;
  v_item_id text;
  v_need integer;
  v_coins integer;
  v_count integer;
BEGIN
  IF v_profile IS NULL THEN
    RETURN QUERY SELECT false, 0, 0, 'UNAUTHENTICATED';
    RETURN;
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.kitchen_stations
    WHERE id = 'stove'
      AND locked_by IS NOT NULL
      AND locked_by <> v_profile
      AND lock_expires_at >= now()
  ) THEN
    RETURN QUERY SELECT false, 0, 0, 'STATION_LOCKED';
    RETURN;
  END IF;

  -- Tüm gerekli malzemeleri atomik olarak kontrol et ve düş
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_required_items)
  LOOP
    v_item_id := v_item->>'itemId';
    v_need := (v_item->>'qty')::integer;

    UPDATE public.home_inventory
    SET quantity = quantity - v_need,
        updated_at = now()
    WHERE item_id = v_item_id AND quantity >= v_need;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'MISSING_INGREDIENT:%', v_item_id;
    END IF;
  END LOOP;

  UPDATE public.home_state
  SET coins = coins + GREATEST(0, p_reward_coins),
      updated_at = now()
  WHERE id = 'home'
  RETURNING coins INTO v_coins;

  UPDATE public.recipe_progress
  SET in_game_cook_count = in_game_cook_count + 1,
      updated_at = now()
  WHERE recipe_id = p_recipe_id
  RETURNING in_game_cook_count INTO v_count;

  UPDATE public.kitchen_stations
  SET locked_by = NULL,
      lock_expires_at = NULL,
      status = 'ready',
      active_recipe_id = p_recipe_id,
      station_payload = jsonb_build_object('lastCooked', p_recipe_id, 'by', v_profile, 'at', now()),
      updated_at = now()
  WHERE id = 'stove';

  RETURN QUERY SELECT true, v_coins, v_count, NULL::text;
EXCEPTION
  WHEN OTHERS THEN
    IF SQLERRM LIKE 'MISSING_INGREDIENT:%' THEN
      RETURN QUERY SELECT false, 0, 0, SQLERRM;
    ELSE
      RAISE;
    END IF;
END;
$$;

-- 8. Tarif Defteri: "Gerçekte Yaptık!" Onayı (Tek Kişi & Çift Onay Bonuslu)
CREATE OR REPLACE FUNCTION public.confirm_recipe_irl(
  p_recipe_id text,
  p_note text DEFAULT NULL,
  p_reset_cycle boolean DEFAULT false
)
RETURNS TABLE(ok boolean, new_coins integer, both_confirmed boolean, irl_count integer)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_profile text := public.current_profile_id();
  v_row public.recipe_progress%ROWTYPE;
  v_bonus integer := 0;
  v_coins integer;
BEGIN
  IF v_profile IS NULL THEN
    RETURN QUERY SELECT false, 0, false, 0;
    RETURN;
  END IF;

  SELECT * INTO v_row FROM public.recipe_progress WHERE recipe_id = p_recipe_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN QUERY SELECT false, 0, false, 0;
    RETURN;
  END IF;

  IF p_reset_cycle THEN
    -- İki kişi zaten onaylamışken "Tekrar Yaptık" akışı
    v_row.irl_confirmed_p1 := (v_profile = 'p1');
    v_row.irl_confirmed_p2 := (v_profile = 'p2');
    v_row.irl_cooked_count := v_row.irl_cooked_count + 1;
    v_bonus := 30;
  ELSE
    IF v_profile = 'p1' AND NOT v_row.irl_confirmed_p1 THEN
      v_row.irl_confirmed_p1 := true;
      IF NOT v_row.irl_confirmed_p2 THEN
        v_row.irl_cooked_count := v_row.irl_cooked_count + 1;
        v_bonus := 30;
      ELSE
        v_bonus := 50; -- Çift onayı bonusu!
      END IF;
    ELSIF v_profile = 'p2' AND NOT v_row.irl_confirmed_p2 THEN
      v_row.irl_confirmed_p2 := true;
      IF NOT v_row.irl_confirmed_p1 THEN
        v_row.irl_cooked_count := v_row.irl_cooked_count + 1;
        v_bonus := 30;
      ELSE
        v_bonus := 50; -- Çift onayı bonusu!
      END IF;
    END IF;
  END IF;

  UPDATE public.recipe_progress
  SET irl_cooked_count = v_row.irl_cooked_count,
      irl_confirmed_p1 = v_row.irl_confirmed_p1,
      irl_confirmed_p2 = v_row.irl_confirmed_p2,
      irl_last_cooked_at = now(),
      irl_note = COALESCE(NULLIF(trim(p_note), ''), irl_note),
      updated_at = now()
  WHERE recipe_id = p_recipe_id;

  UPDATE public.home_state
  SET coins = coins + v_bonus,
      updated_at = now()
  WHERE id = 'home'
  RETURNING coins INTO v_coins;

  RETURN QUERY SELECT true, v_coins, (v_row.irl_confirmed_p1 AND v_row.irl_confirmed_p2), v_row.irl_cooked_count;
END;
$$;

-- Yetkilendirme: sadece oturum açmış kullanıcılar RPC çağırabilir
REVOKE ALL ON FUNCTION public.current_profile_id() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.acquire_station_lock(text, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.heartbeat_station_lock(text, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.release_station_lock(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.buy_ingredient(text, integer, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.claim_pantry_support() TO authenticated;
GRANT EXECUTE ON FUNCTION public.complete_prep(text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.complete_cook(text, jsonb, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.confirm_recipe_irl(text, text, boolean) TO authenticated;


-- ============================================================================
-- 003_seed_home.sql
-- Sabit 2 profil, başlangıç cüzdanı, 3 istasyon, 3 tarif ve başlangıç buzdolabı stoğu.
-- NOT: Supabase Dashboard -> Authentication -> Users üzerinden:
--   1) p1@home.local  (Şifre: <ORTAK_PIN>_kitchen_home_v1)
--   2) p2@home.local  (Şifre: <ORTAK_PIN>_kitchen_home_v1)
-- kullanıcılarını oluşturduktan sonra aşağıdaki auth_uid eşlemesini çalıştırın.
-- ============================================================================

INSERT INTO public.profiles (id, display_name, avatar_color)
VALUES
  ('p1', 'Şef 1', '#e07a5f'),
  ('p2', 'Şef 2', '#3d9970')
ON CONFLICT (id) DO NOTHING;

-- Eğer auth.users içinde p1@home.local ve p2@home.local mevcutsa otomatik eşle
UPDATE public.profiles p
SET auth_uid = u.id
FROM auth.users u
WHERE (p.id = 'p1' AND u.email = 'p1@home.local')
   OR (p.id = 'p2' AND u.email = 'p2@home.local');

INSERT INTO public.home_state (id, coins)
VALUES ('home', 120)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.kitchen_stations (id, status)
VALUES
  ('fridge', 'idle'),
  ('cutting_board', 'idle'),
  ('stove', 'idle')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.recipe_progress (recipe_id)
VALUES
  ('menemen'),
  ('mantarli_makarna'),
  ('pankek')
ON CONFLICT (recipe_id) DO NOTHING;

-- 1 Menemen hazırlayabilecek sıcak başlangıç stoğu
INSERT INTO public.home_inventory (item_id, stage, quantity)
VALUES
  ('domates', 'raw', 2),
  ('biber', 'raw', 2),
  ('yumurta', 'raw', 3),
  ('mantar', 'raw', 1),
  ('makarna', 'raw', 1),
  ('krema', 'raw', 1),
  ('cilek', 'raw', 1),
  ('un', 'raw', 1),
  ('sut', 'raw', 1)
ON CONFLICT (item_id) DO NOTHING;


-- ============================================================================
-- 004_profile_character.sql
-- Kullanıcının girişte kendi adını ve karakterini (cat, dog, bubu, dudu) seçmesi.
-- ============================================================================

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS character_id text NOT NULL DEFAULT 'bubu'
  CHECK (character_id IN ('cat', 'dog', 'bubu', 'dudu'));

UPDATE public.profiles SET character_id = 'bubu' WHERE id = 'p1' AND character_id IS NULL;
UPDATE public.profiles SET character_id = 'dudu' WHERE id = 'p2' AND character_id = 'bubu';

CREATE OR REPLACE FUNCTION public.update_my_profile(
  p_display_name text,
  p_character_id text
)
RETURNS TABLE(id text, display_name text, avatar_color text, character_id text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_profile text := public.current_profile_id();
  v_name text := left(trim(COALESCE(p_display_name, '')), 20);
BEGIN
  IF v_profile IS NULL THEN
    RAISE EXCEPTION 'Unauthenticated profile';
  END IF;

  IF p_character_id NOT IN ('cat', 'dog', 'bubu', 'dudu') THEN
    RAISE EXCEPTION 'Invalid character_id';
  END IF;

  IF length(v_name) < 1 THEN
    v_name := CASE WHEN v_profile = 'p1' THEN 'Şef 1' ELSE 'Şef 2' END;
  END IF;

  RETURN QUERY
  UPDATE public.profiles p
  SET display_name = v_name,
      character_id = p_character_id,
      updated_at = now()
  WHERE p.id = v_profile
  RETURNING p.id, p.display_name, p.avatar_color, p.character_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.update_my_profile(text, text) TO authenticated;



-- ============================================================================
-- 005_restaurant_orders.sql
-- Restoran Salonu, Otomatik Garson NPC ('delivering' durumu), zorluk bazlı
-- teslim süreleri, sunucu taraflı cooldown/masa limiti, clock sync ve paket satış.
-- ÖNEMLİ: Müşteri ve Garson koordinatları ASLA Postgres'e yazılmaz.
-- ============================================================================

-- 1. home_inventory: 'cooked' aşaması (hazır tabaklar) desteği
ALTER TABLE public.home_inventory
  DROP CONSTRAINT IF EXISTS home_inventory_stage_check;

ALTER TABLE public.home_inventory
  ADD CONSTRAINT home_inventory_stage_check
  CHECK (stage IN ('raw', 'prepped', 'cooked'));

-- 2. home_state: Restoran açık/kapalı (varsayılan FALSE), servis sayacı, seri ve cooldown
ALTER TABLE public.home_state
  ADD COLUMN IF NOT EXISTS restaurant_open boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS served_orders_count integer NOT NULL DEFAULT 0 CHECK (served_orders_count >= 0),
  ADD COLUMN IF NOT EXISTS service_streak integer NOT NULL DEFAULT 0 CHECK (service_streak >= 0),
  ADD COLUMN IF NOT EXISTS last_order_spawned_at timestamptz;

-- 3. restaurant_orders tablosu
CREATE TABLE IF NOT EXISTS public.restaurant_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  table_id text NOT NULL CHECK (table_id IN ('table_1', 'table_2', 'table_3')),
  recipe_id text NOT NULL REFERENCES public.recipe_progress(recipe_id),
  difficulty text NOT NULL CHECK (difficulty IN ('easy', 'medium', 'hard')),
  customer_name text NOT NULL,
  customer_avatar text NOT NULL CHECK (customer_avatar IN ('cust_fox', 'cust_bunny', 'cust_bear')),
  status text NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting', 'delivering', 'served', 'expired')),
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  delivered_at timestamptz,
  served_by text REFERENCES public.profiles(id) ON DELETE SET NULL,
  reward_coins integer NOT NULL DEFAULT 0 CHECK (reward_coins >= 0),
  tip_coins integer NOT NULL DEFAULT 0 CHECK (tip_coins >= 0),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Aynı masada eşzamanlı birden fazla aktif ('waiting' veya 'delivering') sipariş oluşmasını engelle
CREATE UNIQUE INDEX IF NOT EXISTS ux_active_order_per_table
  ON public.restaurant_orders (table_id)
  WHERE status IN ('waiting', 'delivering');

CREATE INDEX IF NOT EXISTS idx_restaurant_orders_active
  ON public.restaurant_orders (status, expires_at);

ALTER TABLE public.restaurant_orders ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "authenticated_read_restaurant_orders" ON public.restaurant_orders;
CREATE POLICY "authenticated_read_restaurant_orders" ON public.restaurant_orders
  FOR SELECT TO authenticated USING (true);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'restaurant_orders'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.restaurant_orders;
  END IF;
END $$;

-- 4. Sunucu saati (clock skew telafisi için)
CREATE OR REPLACE FUNCTION public.get_server_time()
RETURNS timestamptz
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT now();
$$;

-- 5. Restoran servisini manuel aç / kapat
CREATE OR REPLACE FUNCTION public.set_restaurant_open(
  p_open boolean
)
RETURNS TABLE(ok boolean, restaurant_open boolean, server_now timestamptz)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_profile text := public.current_profile_id();
BEGIN
  IF v_profile IS NULL THEN
    RETURN QUERY SELECT false, false, now();
    RETURN;
  END IF;

  UPDATE public.home_state
  SET restaurant_open = COALESCE(p_open, false),
      last_order_spawned_at = CASE WHEN COALESCE(p_open, false) THEN NULL ELSE last_order_spawned_at END,
      updated_at = now()
  WHERE id = 'home';

  RETURN QUERY SELECT true, COALESCE(p_open, false), now();
END;
$$;

-- 6. Ocak pişirme RPC güncellemesi: artık pişen yemeği 'cooked' stoğuna ekler
CREATE OR REPLACE FUNCTION public.complete_cook(
  p_recipe_id text,
  p_required_items jsonb,
  p_reward_coins integer
)
RETURNS TABLE(ok boolean, new_coins integer, cook_count integer, error_code text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_profile text := public.current_profile_id();
  v_item jsonb;
  v_item_id text;
  v_need integer;
  v_coins integer;
  v_count integer;
  v_cooked_id text := 'dish_' || p_recipe_id;
BEGIN
  IF v_profile IS NULL THEN
    RETURN QUERY SELECT false, 0, 0, 'UNAUTHENTICATED';
    RETURN;
  END IF;

  IF p_recipe_id NOT IN ('menemen', 'mantarli_makarna', 'pankek') THEN
    RETURN QUERY SELECT false, 0, 0, 'INVALID_RECIPE';
    RETURN;
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.kitchen_stations
    WHERE id = 'stove'
      AND locked_by IS NOT NULL
      AND locked_by <> v_profile
      AND lock_expires_at >= now()
  ) THEN
    RETURN QUERY SELECT false, 0, 0, 'STATION_LOCKED';
    RETURN;
  END IF;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_required_items)
  LOOP
    v_item_id := v_item->>'itemId';
    v_need := (v_item->>'qty')::integer;

    UPDATE public.home_inventory
    SET quantity = quantity - v_need,
        updated_at = now()
    WHERE item_id = v_item_id AND quantity >= v_need;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'MISSING_INGREDIENT:%', v_item_id;
    END IF;
  END LOOP;

  -- Pişen yemeği servis/paket için ortak 'cooked' stoğuna ekle
  INSERT INTO public.home_inventory (item_id, stage, quantity, updated_at)
  VALUES (v_cooked_id, 'cooked', 1, now())
  ON CONFLICT (item_id) DO UPDATE
    SET stage = 'cooked',
        quantity = public.home_inventory.quantity + 1,
        updated_at = now();

  SELECT coins INTO v_coins FROM public.home_state WHERE id = 'home';

  UPDATE public.recipe_progress
  SET in_game_cook_count = in_game_cook_count + 1,
      updated_at = now()
  WHERE recipe_id = p_recipe_id
  RETURNING in_game_cook_count INTO v_count;

  UPDATE public.kitchen_stations
  SET locked_by = NULL,
      lock_expires_at = NULL,
      status = 'ready',
      active_recipe_id = p_recipe_id,
      station_payload = jsonb_build_object('lastCooked', p_recipe_id, 'cookedItemId', v_cooked_id, 'by', v_profile, 'at', now()),
      updated_at = now()
  WHERE id = 'stove';

  RETURN QUERY SELECT true, COALESCE(v_coins, 0), COALESCE(v_count, 0), NULL::text;
EXCEPTION
  WHEN OTHERS THEN
    IF SQLERRM LIKE 'MISSING_INGREDIENT:%' THEN
      RETURN QUERY SELECT false, 0, 0, SQLERRM;
    ELSE
      RAISE;
    END IF;
END;
$$;

-- 7. Destek paketi güncellemesi: hazır tabak varken de kilitlenme sayılmaz
CREATE OR REPLACE FUNCTION public.claim_pantry_support()
RETURNS TABLE(ok boolean, new_coins integer)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_profile text := public.current_profile_id();
  v_coins integer;
BEGIN
  IF v_profile IS NULL THEN
    RETURN QUERY SELECT false, 0;
    RETURN;
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.home_inventory
    WHERE stage = 'cooked' AND quantity > 0
  ) THEN
    SELECT coins INTO v_coins FROM public.home_state WHERE id = 'home';
    RETURN QUERY SELECT false, COALESCE(v_coins, 0);
    RETURN;
  END IF;

  UPDATE public.home_state
  SET coins = coins + 50,
      updated_at = now()
  WHERE id = 'home' AND coins < 30
  RETURNING coins INTO v_coins;

  IF NOT FOUND THEN
    SELECT coins INTO v_coins FROM public.home_state WHERE id = 'home';
    RETURN QUERY SELECT false, COALESCE(v_coins, 0);
    RETURN;
  END IF;

  RETURN QUERY SELECT true, v_coins;
END;
$$;

-- 8. Fazla pişen tabakları paket satışla nakde çevirme
CREATE OR REPLACE FUNCTION public.sell_cooked_dish(
  p_cooked_item_id text,
  p_qty integer,
  p_unit_price integer
)
RETURNS TABLE(ok boolean, new_coins integer, new_quantity integer, error_code text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_profile text := public.current_profile_id();
  v_qty integer;
  v_coins integer;
BEGIN
  IF v_profile IS NULL THEN
    RETURN QUERY SELECT false, 0, 0, 'UNAUTHENTICATED';
    RETURN;
  END IF;

  IF p_qty <= 0 OR p_unit_price <= 0 THEN
    RETURN QUERY SELECT false, 0, 0, 'INVALID_ARGS';
    RETURN;
  END IF;

  UPDATE public.home_inventory
  SET quantity = quantity - p_qty,
      updated_at = now()
  WHERE item_id = p_cooked_item_id
    AND stage = 'cooked'
    AND quantity >= p_qty
  RETURNING quantity INTO v_qty;

  IF NOT FOUND THEN
    RETURN QUERY SELECT false, 0, 0, 'MISSING_COOKED_DISH';
    RETURN;
  END IF;

  UPDATE public.home_state
  SET coins = coins + (p_qty * p_unit_price),
      updated_at = now()
  WHERE id = 'home'
  RETURNING coins INTO v_coins;

  RETURN QUERY SELECT true, COALESCE(v_coins, 0), COALESCE(v_qty, 0), NULL::text;
END;
$$;

-- 9. Süresi dolan siparişleri temizleme + eski 'delivering' siparişleri sonlandırma (Cozy Mod: coin cezası yok)
CREATE OR REPLACE FUNCTION public.expire_restaurant_orders()
RETURNS TABLE(expired_count integer, finalized_count integer, service_streak integer, server_now timestamptz)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_profile text := public.current_profile_id();
  v_expired integer := 0;
  v_finalized integer := 0;
  v_streak integer := 0;
BEGIN
  IF v_profile IS NULL THEN
    RETURN QUERY SELECT 0, 0, 0, now();
    RETURN;
  END IF;

  -- Yolda kalan / sayfa yenilemesi sonrası tamamlanmayan teslimatları güvenle 'served' yap
  UPDATE public.restaurant_orders
  SET status = 'served',
      updated_at = now()
  WHERE status = 'delivering'
    AND delivered_at IS NOT NULL
    AND delivered_at < now() - interval '11 seconds';
  GET DIAGNOSTICS v_finalized = ROW_COUNT;

  -- Süresi dolan 'waiting' siparişleri 'expired' yap ('delivering' ASLA zaman aşımına uğramaz!)
  UPDATE public.restaurant_orders
  SET status = 'expired',
      updated_at = now()
  WHERE status = 'waiting'
    AND expires_at <= now();
  GET DIAGNOSTICS v_expired = ROW_COUNT;

  IF v_expired > 0 THEN
    UPDATE public.home_state
    SET service_streak = 0,
        updated_at = now()
    WHERE id = 'home'
    RETURNING public.home_state.service_streak INTO v_streak;
  ELSE
    SELECT hs.service_streak INTO v_streak FROM public.home_state hs WHERE hs.id = 'home';
  END IF;

  RETURN QUERY SELECT v_expired, v_finalized, COALESCE(v_streak, 0), now();
END;
$$;

-- 10. Atomik Müşteri Siparişi Oluşturma (sunucu taraflı cooldown + aktif masa limiti + unique index koruması)
CREATE OR REPLACE FUNCTION public.spawn_restaurant_order(
  p_table_id text,
  p_recipe_id text,
  p_difficulty text,
  p_customer_name text,
  p_customer_avatar text,
  p_duration_seconds integer,
  p_max_active_orders integer DEFAULT 2
)
RETURNS TABLE(ok boolean, order_id uuid, server_now timestamptz, error_code text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_profile text := public.current_profile_id();
  v_home public.home_state%ROWTYPE;
  v_active_count integer;
  v_cap integer := GREATEST(1, LEAST(COALESCE(p_max_active_orders, 2), 3));
  v_duration integer := GREATEST(30, LEAST(COALESCE(p_duration_seconds, 90), 300));
  v_new_id uuid;
BEGIN
  IF v_profile IS NULL THEN
    RETURN QUERY SELECT false, NULL::uuid, now(), 'UNAUTHENTICATED';
    RETURN;
  END IF;

  -- Eşzamanlı spawn yarışlarını engellemek için home_state satırını kilitle
  SELECT * INTO v_home FROM public.home_state WHERE id = 'home' FOR UPDATE;
  IF NOT FOUND OR NOT v_home.restaurant_open THEN
    RETURN QUERY SELECT false, NULL::uuid, now(), 'RESTAURANT_CLOSED';
    RETURN;
  END IF;

  -- Önce eski teslimatları ve süresi dolan bekleyenleri temizle
  PERFORM public.expire_restaurant_orders();

  -- Sunucu taraflı 8 saniye cooldown koruması
  IF v_home.last_order_spawned_at IS NOT NULL
     AND v_home.last_order_spawned_at > now() - interval '8 seconds' THEN
    RETURN QUERY SELECT false, NULL::uuid, now(), 'COOLDOWN';
    RETURN;
  END IF;

  SELECT COUNT(*) INTO v_active_count
  FROM public.restaurant_orders
  WHERE status IN ('waiting', 'delivering');

  IF v_active_count >= v_cap THEN
    RETURN QUERY SELECT false, NULL::uuid, now(), 'TABLE_LIMIT';
    RETURN;
  END IF;

  INSERT INTO public.restaurant_orders (
    table_id,
    recipe_id,
    difficulty,
    customer_name,
    customer_avatar,
    status,
    created_at,
    expires_at,
    updated_at
  ) VALUES (
    p_table_id,
    p_recipe_id,
    p_difficulty,
    left(trim(COALESCE(p_customer_name, 'Misafir')), 28),
    p_customer_avatar,
    'waiting',
    now(),
    now() + make_interval(secs => v_duration),
    now()
  )
  RETURNING id INTO v_new_id;

  UPDATE public.home_state
  SET last_order_spawned_at = now(),
      updated_at = now()
  WHERE id = 'home';

  RETURN QUERY SELECT true, v_new_id, now(), NULL::text;
EXCEPTION
  WHEN unique_violation THEN
    RETURN QUERY SELECT false, NULL::uuid, now(), 'TABLE_OCCUPIED';
END;
$$;

-- 11. Garsona Teslim Et / Hazır Gönder (Süreyi anında durdurur, coin+bahşişi kilitler, 'delivering' yapar)
CREATE OR REPLACE FUNCTION public.serve_restaurant_order(
  p_order_id uuid,
  p_base_reward integer,
  p_tip_rate numeric
)
RETURNS TABLE(
  ok boolean,
  reward_coins integer,
  tip_coins integer,
  new_coins integer,
  service_streak integer,
  server_now timestamptz,
  error_code text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_profile text := public.current_profile_id();
  v_order public.restaurant_orders%ROWTYPE;
  v_cooked_id text;
  v_total numeric;
  v_rem numeric;
  v_ratio numeric;
  v_reward integer;
  v_tip integer;
  v_coins integer;
  v_streak integer;
BEGIN
  IF v_profile IS NULL THEN
    RETURN QUERY SELECT false, 0, 0, 0, 0, now(), 'UNAUTHENTICATED';
    RETURN;
  END IF;

  SELECT * INTO v_order
  FROM public.restaurant_orders
  WHERE id = p_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN QUERY SELECT false, 0, 0, 0, 0, now(), 'ORDER_NOT_FOUND';
    RETURN;
  END IF;

  IF v_order.status <> 'waiting' THEN
    RETURN QUERY SELECT false, 0, 0, 0, 0, now(), 'ORDER_ALREADY_HANDLED';
    RETURN;
  END IF;

  IF v_order.expires_at <= now() THEN
    UPDATE public.restaurant_orders
    SET status = 'expired', updated_at = now()
    WHERE id = p_order_id;
    UPDATE public.home_state SET service_streak = 0, updated_at = now() WHERE id = 'home';
    RETURN QUERY SELECT false, 0, 0, 0, 0, now(), 'ORDER_EXPIRED';
    RETURN;
  END IF;

  v_cooked_id := 'dish_' || v_order.recipe_id;

  UPDATE public.home_inventory
  SET quantity = quantity - 1,
      updated_at = now()
  WHERE item_id = v_cooked_id
    AND stage = 'cooked'
    AND quantity >= 1;

  IF NOT FOUND THEN
    RETURN QUERY SELECT false, 0, 0, 0, 0, now(), 'MISSING_COOKED_DISH';
    RETURN;
  END IF;

  -- Sunucu saatine göre sabır yüzdesi ve bahşiş hesabı
  v_total := GREATEST(1.0, EXTRACT(EPOCH FROM (v_order.expires_at - v_order.created_at)));
  v_rem := GREATEST(0.0, EXTRACT(EPOCH FROM (v_order.expires_at - now())));
  v_ratio := LEAST(1.0, v_rem / v_total);

  IF v_ratio > 0.5 THEN
    v_reward := GREATEST(0, p_base_reward);
    v_tip := ROUND(GREATEST(0, p_base_reward) * GREATEST(0, LEAST(p_tip_rate, 0.5)))::integer;
  ELSIF v_ratio >= 0.2 THEN
    v_reward := GREATEST(0, p_base_reward);
    v_tip := 0;
  ELSE
    v_reward := ROUND(GREATEST(0, p_base_reward) * 0.85)::integer;
    v_tip := 0;
  END IF;

  -- Süreyi anında dondur ve Garson NPC teslimatına geçir ('delivering')
  UPDATE public.restaurant_orders
  SET status = 'delivering',
      delivered_at = now(),
      served_by = v_profile,
      reward_coins = v_reward,
      tip_coins = v_tip,
      updated_at = now()
  WHERE id = p_order_id;

  UPDATE public.home_state
  SET coins = public.home_state.coins + v_reward + v_tip,
      served_orders_count = public.home_state.served_orders_count + 1,
      service_streak = public.home_state.service_streak + 1,
      updated_at = now()
  WHERE public.home_state.id = 'home'
  RETURNING public.home_state.coins, public.home_state.service_streak
  INTO v_coins, v_streak;

  RETURN QUERY SELECT true, v_reward, v_tip, COALESCE(v_coins, 0), COALESCE(v_streak, 0), now(), NULL::text;
END;
$$;

-- 12. Garson masaya bırakıp müşteri ayrıldıktan sonra siparişi 'served' olarak kapatma
CREATE OR REPLACE FUNCTION public.complete_restaurant_order(
  p_order_id uuid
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

  UPDATE public.restaurant_orders
  SET status = 'served',
      updated_at = now()
  WHERE id = p_order_id
    AND status = 'delivering';

  RETURN FOUND;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_server_time() TO authenticated;
GRANT EXECUTE ON FUNCTION public.set_restaurant_open(boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.sell_cooked_dish(text, integer, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.expire_restaurant_orders() TO authenticated;
GRANT EXECUTE ON FUNCTION public.spawn_restaurant_order(text, text, text, text, text, integer, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.serve_restaurant_order(uuid, integer, numeric) TO authenticated;
GRANT EXECUTE ON FUNCTION public.complete_restaurant_order(uuid) TO authenticated;


-- ============================================================================
-- 006_chat_home_mall_outfits.sql
-- v2 Genişleme: Civciv, Tişört, Canlı Sohbet, AVM, Ev Yerleşimi, Konum URL
-- ============================================================================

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


-- ============================================================================
-- 008_multi_stations_and_strict_locks.sql
-- ============================================================================
DO $$
DECLARE
  v_conname text;
BEGIN
  FOR v_conname IN
    SELECT c.conname
    FROM pg_constraint c
    WHERE c.conrelid = 'public.kitchen_stations'::regclass
      AND c.contype = 'c'
      AND pg_get_constraintdef(c.oid) ILIKE '%cutting_board%'
  LOOP
    EXECUTE format('ALTER TABLE public.kitchen_stations DROP CONSTRAINT IF EXISTS %I', v_conname);
  END LOOP;
END $$;

ALTER TABLE public.kitchen_stations
  ADD CONSTRAINT kitchen_stations_id_check
  CHECK (id IN ('fridge', 'cutting_board', 'cutting_board_2', 'stove', 'stove_2'));

INSERT INTO public.kitchen_stations (id, status)
VALUES
  ('cutting_board_2', 'idle'),
  ('stove_2', 'idle')
ON CONFLICT (id) DO NOTHING;

CREATE OR REPLACE FUNCTION public.acquire_station_lock(
  p_station_id text,
  p_ttl_seconds integer DEFAULT 45
)
RETURNS TABLE(acquired boolean, locked_by text, lock_expires_at timestamptz)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_profile text := public.current_profile_id();
  v_row public.kitchen_stations%ROWTYPE;
  v_ttl integer := GREATEST(15, LEAST(COALESCE(p_ttl_seconds, 45), 60));
BEGIN
  IF v_profile IS NULL THEN
    RAISE EXCEPTION 'Unauthenticated profile';
  END IF;

  SELECT * INTO v_row
  FROM public.kitchen_stations ks
  WHERE ks.id = p_station_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN QUERY SELECT false, NULL::text, NULL::timestamptz;
    RETURN;
  END IF;

  IF v_row.locked_by IS NOT NULL
     AND v_row.locked_by <> v_profile
     AND (v_row.lock_expires_at IS NULL OR v_row.lock_expires_at > now()) THEN
    RETURN QUERY SELECT false, v_row.locked_by, v_row.lock_expires_at;
    RETURN;
  END IF;

  UPDATE public.kitchen_stations ks
  SET locked_by = NULL,
      lock_expires_at = NULL,
      status = CASE WHEN ks.status = 'in_use' THEN 'idle' ELSE ks.status END,
      active_recipe_id = NULL,
      updated_at = now()
  WHERE ks.locked_by = v_profile
    AND ks.id <> p_station_id;

  UPDATE public.kitchen_stations ks
  SET locked_by = v_profile,
      lock_expires_at = now() + make_interval(secs => v_ttl),
      status = CASE WHEN ks.status = 'idle' THEN 'in_use' ELSE ks.status END,
      updated_at = now()
  WHERE ks.id = p_station_id
  RETURNING * INTO v_row;

  RETURN QUERY SELECT true, v_row.locked_by, v_row.lock_expires_at;
END;
$$;

CREATE OR REPLACE FUNCTION public.heartbeat_station_lock(
  p_station_id text,
  p_ttl_seconds integer DEFAULT 45
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_profile text := public.current_profile_id();
  v_ttl integer := GREATEST(15, LEAST(COALESCE(p_ttl_seconds, 45), 60));
BEGIN
  IF v_profile IS NULL THEN
    RETURN false;
  END IF;

  UPDATE public.kitchen_stations ks
  SET lock_expires_at = now() + make_interval(secs => v_ttl),
      updated_at = now()
  WHERE ks.id = p_station_id
    AND ks.locked_by = v_profile;

  RETURN FOUND;
END;
$$;

DROP FUNCTION IF EXISTS public.complete_prep(text, text);
DROP FUNCTION IF EXISTS public.complete_prep(text, text, text);

CREATE OR REPLACE FUNCTION public.complete_prep(
  p_raw_item_id text,
  p_prepped_item_id text,
  p_station_id text DEFAULT 'cutting_board'
)
RETURNS TABLE(ok boolean, prepped_qty integer, error_code text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_profile text := public.current_profile_id();
  v_station_id text := COALESCE(NULLIF(trim(p_station_id), ''), 'cutting_board');
  v_station public.kitchen_stations%ROWTYPE;
  v_qty integer;
BEGIN
  IF v_profile IS NULL THEN
    RETURN QUERY SELECT false, 0, 'UNAUTHENTICATED';
    RETURN;
  END IF;

  IF v_station_id NOT IN ('cutting_board', 'cutting_board_2') THEN
    RETURN QUERY SELECT false, 0, 'INVALID_STATION';
    RETURN;
  END IF;

  SELECT * INTO v_station
  FROM public.kitchen_stations ks
  WHERE ks.id = v_station_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN QUERY SELECT false, 0, 'INVALID_STATION';
    RETURN;
  END IF;

  IF v_station.locked_by IS NOT NULL
     AND v_station.locked_by <> v_profile
     AND (v_station.lock_expires_at IS NULL OR v_station.lock_expires_at >= now()) THEN
    RETURN QUERY SELECT false, 0, 'STATION_LOCKED';
    RETURN;
  END IF;

  UPDATE public.home_inventory
  SET quantity = quantity - 1,
      updated_at = now()
  WHERE item_id = p_raw_item_id AND stage = 'raw' AND quantity >= 1;

  IF NOT FOUND THEN
    RETURN QUERY SELECT false, 0, 'MISSING_RAW_ITEM';
    RETURN;
  END IF;

  INSERT INTO public.home_inventory (item_id, stage, quantity, updated_at)
  VALUES (p_prepped_item_id, 'prepped', 1, now())
  ON CONFLICT (item_id) DO UPDATE
    SET quantity = public.home_inventory.quantity + 1,
        updated_at = now()
  RETURNING quantity INTO v_qty;

  UPDATE public.kitchen_stations ks
  SET locked_by = NULL,
      lock_expires_at = NULL,
      status = 'idle',
      station_payload = jsonb_build_object('lastPrepped', p_prepped_item_id, 'by', v_profile, 'at', now()),
      updated_at = now()
  WHERE ks.id = v_station_id;

  RETURN QUERY SELECT true, v_qty, NULL::text;
END;
$$;

DROP FUNCTION IF EXISTS public.complete_cook(text, jsonb, integer);
DROP FUNCTION IF EXISTS public.complete_cook(text, jsonb, integer, text);

CREATE OR REPLACE FUNCTION public.complete_cook(
  p_recipe_id text,
  p_required_items jsonb,
  p_reward_coins integer,
  p_station_id text DEFAULT 'stove'
)
RETURNS TABLE(ok boolean, new_coins integer, cook_count integer, error_code text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_profile text := public.current_profile_id();
  v_station_id text := COALESCE(NULLIF(trim(p_station_id), ''), 'stove');
  v_station public.kitchen_stations%ROWTYPE;
  v_item jsonb;
  v_item_id text;
  v_need integer;
  v_coins integer;
  v_count integer;
  v_cooked_id text := 'dish_' || p_recipe_id;
BEGIN
  IF v_profile IS NULL THEN
    RETURN QUERY SELECT false, 0, 0, 'UNAUTHENTICATED';
    RETURN;
  END IF;

  IF p_recipe_id NOT IN ('menemen', 'mantarli_makarna', 'pankek') THEN
    RETURN QUERY SELECT false, 0, 0, 'INVALID_RECIPE';
    RETURN;
  END IF;

  IF v_station_id NOT IN ('stove', 'stove_2') THEN
    RETURN QUERY SELECT false, 0, 0, 'INVALID_STATION';
    RETURN;
  END IF;

  SELECT * INTO v_station
  FROM public.kitchen_stations ks
  WHERE ks.id = v_station_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN QUERY SELECT false, 0, 0, 'INVALID_STATION';
    RETURN;
  END IF;

  IF v_station.locked_by IS NOT NULL
     AND v_station.locked_by <> v_profile
     AND (v_station.lock_expires_at IS NULL OR v_station.lock_expires_at >= now()) THEN
    RETURN QUERY SELECT false, 0, 0, 'STATION_LOCKED';
    RETURN;
  END IF;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_required_items)
  LOOP
    v_item_id := v_item->>'itemId';
    v_need := (v_item->>'qty')::integer;

    UPDATE public.home_inventory
    SET quantity = quantity - v_need,
        updated_at = now()
    WHERE item_id = v_item_id AND quantity >= v_need;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'MISSING_INGREDIENT:%', v_item_id;
    END IF;
  END LOOP;

  INSERT INTO public.home_inventory (item_id, stage, quantity, updated_at)
  VALUES (v_cooked_id, 'cooked', 1, now())
  ON CONFLICT (item_id) DO UPDATE
    SET stage = 'cooked',
        quantity = public.home_inventory.quantity + 1,
        updated_at = now();

  SELECT hs.coins INTO v_coins FROM public.home_state hs WHERE hs.id = 'home';

  UPDATE public.recipe_progress
  SET in_game_cook_count = in_game_cook_count + 1,
      updated_at = now()
  WHERE recipe_id = p_recipe_id
  RETURNING in_game_cook_count INTO v_count;

  UPDATE public.kitchen_stations ks
  SET locked_by = NULL,
      lock_expires_at = NULL,
      status = 'ready',
      active_recipe_id = p_recipe_id,
      station_payload = jsonb_build_object('lastCooked', p_recipe_id, 'cookedItemId', v_cooked_id, 'by', v_profile, 'at', now()),
      updated_at = now()
  WHERE ks.id = v_station_id;

  RETURN QUERY SELECT true, COALESCE(v_coins, 0), COALESCE(v_count, 0), NULL::text;
EXCEPTION
  WHEN OTHERS THEN
    IF SQLERRM LIKE 'MISSING_INGREDIENT:%' THEN
      RETURN QUERY SELECT false, 0, 0, SQLERRM;
    ELSE
      RAISE;
    END IF;
END;
$$;

GRANT EXECUTE ON FUNCTION public.acquire_station_lock(text, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.heartbeat_station_lock(text, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.complete_prep(text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.complete_cook(text, jsonb, integer, text) TO authenticated;
