-- ============================================================================
-- 008_multi_stations_and_strict_locks.sql
-- 1. Mutfak istasyonlarına 2. Kesme Tahtası ('cutting_board_2') ve 2. Ocak
--    ('stove_2') ekler.
-- 2. acquire_station_lock / heartbeat_station_lock / complete_prep / complete_cook
--    fonksiyonlarını SELECT ... FOR UPDATE satır kilidi, tek-oyuncu tek-istasyon
--    garantisi ve istasyon bazlı (p_station_id) sıkı sahiplik kontrolüyle güçlendirir.
-- ============================================================================

-- 1. kitchen_stations CHECK kısıtını güncelle ve yeni istasyonları ekle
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

-- 2. Sıkı Satır Kilitlemeli Atomik İstasyon Kilidi (FOR UPDATE + tek-istasyon garantisi)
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

  -- Bir oyuncu aynı anda yalnızca 1 istasyon kilidi tutabilir (hayalet kilitleri temizle)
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

-- 3. Kilit Süresini Uzatma (Heartbeat) — sahiplik kaybedildiyse false döner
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

-- 4. İstasyon Bazlı Kesme Tahtası Hazırlık Tamamlama (cutting_board / cutting_board_2)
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

-- 5. İstasyon Bazlı Ocak Pişirme Tamamlama (stove / stove_2)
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
