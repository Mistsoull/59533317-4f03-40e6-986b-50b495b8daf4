-- ============================================================================
-- 007_fix_serve_order_and_bulk_buy.sql
-- 1. serve_restaurant_order içinde OUT parametresi olan service_streak ile
--    home_state.service_streak sütun çakışmasını (42702 ambiguous column) çözer.
-- 2. buy_mall_item RPC'sine toplu adet (p_qty) desteği ekler.
-- ============================================================================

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
    UPDATE public.home_state
    SET service_streak = 0, updated_at = now()
    WHERE id = 'home';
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

GRANT EXECUTE ON FUNCTION public.serve_restaurant_order(uuid, integer, numeric) TO authenticated;
GRANT EXECUTE ON FUNCTION public.buy_mall_item(text, text, integer, integer) TO authenticated;
