export type AssetId =
  | 'char_cat'
  | 'char_dog'
  | 'char_bubu'
  | 'char_dudu'
  | 'char_chick'
  | 'station_fridge'
  | 'station_cutting_board'
  | 'station_stove'
  | 'food_domates'
  | 'food_biber'
  | 'food_yumurta'
  | 'food_mantar'
  | 'food_makarna'
  | 'food_krema'
  | 'food_cilek'
  | 'food_un'
  | 'food_sut'
  | 'market_produce'
  | 'market_dairy'
  | 'market_pantry'
  | 'waiter'
  | 'cust_fox'
  | 'cust_bunny'
  | 'cust_bear'
  | 'restaurant_table'
  | 'dish_menemen'
  | 'dish_mantarli_makarna'
  | 'dish_pankek'
  | 'home_double_bed'
  | 'home_wardrobe'
  | 'item_monstera'
  | 'item_rose_vase'
  | 'item_ficus_tree'
  | 'item_orchid'
  | 'item_smart_tv'
  | 'item_gaming_pc'
  | 'item_record_player'
  | 'item_floor_lamp'
  | 'item_clothes_rack'
  | 'item_full_mirror'
  | 'item_dresser'
  | 'ext_bldg_home'
  | 'ext_bldg_bookstore'
  | 'ext_bldg_cafe'
  | 'ext_bldg_restaurant'
  | 'ext_bldg_bakery'
  | 'ext_bldg_market'
  | 'ext_bldg_mall'
  | 'ext_bldg_pharmacy'
  | 'ext_bldg_end_house'
  | 'ext_bldg_end_apt'
  | 'ext_city_tower_a'
  | 'ext_city_tower_b'
  | 'ext_city_block'
  | 'ext_prop_tree_common'
  | 'ext_prop_tree_birch'
  | 'ext_prop_bush'
  | 'ext_prop_flowers'
  | 'ext_prop_streetlight'
  | 'ext_prop_traffic_light'
  | 'ext_prop_car_sedan'
  | 'ext_prop_car_suv'
  | 'ext_prop_bench'
  | 'ext_prop_chair'
  | 'ext_prop_table_round'
  | 'ext_prop_couch'
  | 'kitchen_sink_cabinet'
  | 'kitchen_counter_drawers'
  | 'kitchen_wall_cabinet'
  | 'kitchen_wall_cabinet_wide'
  | 'kitchen_wall_shelf'
  | 'kitchen_stool'
  | 'kitchen_window'
  | 'kitchen_ceiling_lamp'
  | 'kitchen_plate_stack'
  | 'kitchen_trashcan'
  | 'market_shelf_large'
  | 'market_checkout_cabinet'
  | 'market_display_table'
  | 'market_crate'
  | 'market_sack'
  | 'market_window'
  | 'market_plant'
  | 'prop_produce_tomato'
  | 'prop_produce_pumpkin'
  | 'prop_produce_corn'
  | 'prop_produce_lettuce'
  | 'prop_produce_mushroom'
  | 'prop_produce_watermelon'
  | 'prop_frying_pan'
  | 'prop_pot_stew'
  | 'prop_coffee_machine'
  | 'prop_blender'
  | 'prop_apple'
  | 'prop_orange'
  | 'prop_banana'
  | 'prop_carrot'
  | 'prop_broccoli'
  | 'prop_cheese'
  | 'prop_bread'
  | 'prop_bottle_oil'
  | 'prop_honey'
  | 'crate_tomatoes'
  | 'crate_peppers'
  | 'crate_apples'
  | 'crate_oranges'
  | 'crate_strawberries'
  | 'crate_mushrooms'
  | 'crate_greens'
  | 'restaurant_chair'
  | 'restaurant_bar_counter'
  | 'restaurant_stool'
  | 'prop_laptop'
  | 'prop_speaker'
  | 'prop_tv_retro'
  | 'prop_plant_small_1'
  | 'prop_plant_small_2'
  | 'prop_plant_small_3'
  | 'prop_potted_plant'
  | 'prop_lounge_chair'
  | 'prop_bench_cushion'
  | 'prop_rug_round'
  | 'prop_display_table'
  | 'prop_low_shelf'
  | 'mall_fountain'
  | 'mall_escalator'
  | 'mall_bench'
  | 'mall_sofa'
  | 'mall_palm'
  | 'mall_coffee_kiosk'
  | 'mall_pastry_case'
  | 'mall_gelato_case'
  | 'mall_checkout_counter'
  | 'mall_bookshelf'
  | 'mall_jewelry_display'
  | 'mall_arcade'
  | 'mall_flower_cart'
  | 'mall_planter_box'
  | 'dining_espresso_machine'
  | 'dining_coffee_cup'
  | 'dining_cake_stand'
  | 'dining_layer_cake'
  | 'dining_donut'
  | 'dining_diner_booth'
  | 'dining_velvet_booth'
  | 'dining_fastfood_counter'
  | 'dining_soda_machine'
  | 'dining_burger'
  | 'dining_bar_stool'
  | 'dining_fries'
  | 'dining_soda_cup'
  | 'dining_croissant'
  | 'dining_sundae'
  | 'dining_kfc_bucket'
  | 'dining_mcd_meal';

export interface AssetManifestEntry {
  id: AssetId;
  mode: 'placeholder' | 'glb';
  glbFile: string;
  skinned: boolean;
  scale: number;
  clips?: readonly ('Idle' | 'Walk' | 'Interact' | 'Sleep')[];
}

export const DRACO_DECODER_PATH = `${import.meta.env.BASE_URL}draco/`;

export function resolveModelUrl(glbFile: string): string {
  return `${import.meta.env.BASE_URL}models/${glbFile}`;
}

export const ASSET_MANIFEST: Record<AssetId, AssetManifestEntry> = {
  char_cat: { id: 'char_cat', mode: 'glb', glbFile: 'char_cat.glb', skinned: true, scale: 1, clips: ['Idle', 'Walk', 'Interact', 'Sleep'] },
  char_dog: { id: 'char_dog', mode: 'glb', glbFile: 'char_dog.glb', skinned: true, scale: 1, clips: ['Idle', 'Walk', 'Interact', 'Sleep'] },
  char_bubu: { id: 'char_bubu', mode: 'glb', glbFile: 'char_bubu.glb', skinned: true, scale: 1, clips: ['Idle', 'Walk', 'Interact', 'Sleep'] },
  char_dudu: { id: 'char_dudu', mode: 'glb', glbFile: 'char_dudu.glb', skinned: true, scale: 1, clips: ['Idle', 'Walk', 'Interact', 'Sleep'] },
  char_chick: { id: 'char_chick', mode: 'glb', glbFile: 'char_chick.glb', skinned: true, scale: 1, clips: ['Idle', 'Walk', 'Interact', 'Sleep'] },

  station_fridge: { id: 'station_fridge', mode: 'glb', glbFile: 'station_fridge.glb', skinned: false, scale: 1 },
  station_cutting_board: { id: 'station_cutting_board', mode: 'glb', glbFile: 'station_cutting_board.glb', skinned: false, scale: 1 },
  station_stove: { id: 'station_stove', mode: 'glb', glbFile: 'station_stove.glb', skinned: false, scale: 1 },

  food_domates: { id: 'food_domates', mode: 'glb', glbFile: 'food_domates.glb', skinned: false, scale: 1 },
  food_biber: { id: 'food_biber', mode: 'glb', glbFile: 'food_biber.glb', skinned: false, scale: 1 },
  food_yumurta: { id: 'food_yumurta', mode: 'glb', glbFile: 'food_yumurta.glb', skinned: false, scale: 1 },
  food_mantar: { id: 'food_mantar', mode: 'glb', glbFile: 'food_mantar.glb', skinned: false, scale: 1 },
  food_makarna: { id: 'food_makarna', mode: 'glb', glbFile: 'food_makarna.glb', skinned: false, scale: 1 },
  food_krema: { id: 'food_krema', mode: 'glb', glbFile: 'food_krema.glb', skinned: false, scale: 1 },
  food_cilek: { id: 'food_cilek', mode: 'glb', glbFile: 'food_cilek.glb', skinned: false, scale: 1 },
  food_un: { id: 'food_un', mode: 'glb', glbFile: 'food_un.glb', skinned: false, scale: 1 },
  food_sut: { id: 'food_sut', mode: 'glb', glbFile: 'food_sut.glb', skinned: false, scale: 1 },

  market_produce: { id: 'market_produce', mode: 'glb', glbFile: 'market_produce.glb', skinned: false, scale: 1 },
  market_dairy: { id: 'market_dairy', mode: 'glb', glbFile: 'market_dairy.glb', skinned: false, scale: 1 },
  market_pantry: { id: 'market_pantry', mode: 'glb', glbFile: 'market_pantry.glb', skinned: false, scale: 1 },

  waiter: { id: 'waiter', mode: 'glb', glbFile: 'waiter.glb', skinned: true, scale: 1, clips: ['Idle', 'Walk', 'Interact'] },
  cust_fox: { id: 'cust_fox', mode: 'glb', glbFile: 'cust_fox.glb', skinned: true, scale: 0.96, clips: ['Idle', 'Walk', 'Interact'] },
  cust_bunny: { id: 'cust_bunny', mode: 'glb', glbFile: 'cust_bunny.glb', skinned: true, scale: 0.96, clips: ['Idle', 'Walk', 'Interact'] },
  cust_bear: { id: 'cust_bear', mode: 'glb', glbFile: 'cust_bear.glb', skinned: true, scale: 0.98, clips: ['Idle', 'Walk', 'Interact'] },
  restaurant_table: { id: 'restaurant_table', mode: 'glb', glbFile: 'restaurant_table.glb', skinned: false, scale: 1 },
  dish_menemen: { id: 'dish_menemen', mode: 'glb', glbFile: 'dish_menemen.glb', skinned: false, scale: 1 },
  dish_mantarli_makarna: { id: 'dish_mantarli_makarna', mode: 'glb', glbFile: 'dish_mantarli_makarna.glb', skinned: false, scale: 1 },
  dish_pankek: { id: 'dish_pankek', mode: 'glb', glbFile: 'dish_pankek.glb', skinned: false, scale: 1 },

  home_double_bed: { id: 'home_double_bed', mode: 'glb', glbFile: 'home_double_bed.glb', skinned: false, scale: 1 },
  home_wardrobe: { id: 'home_wardrobe', mode: 'glb', glbFile: 'home_wardrobe.glb', skinned: false, scale: 1 },
  item_monstera: { id: 'item_monstera', mode: 'glb', glbFile: 'item_monstera.glb', skinned: false, scale: 1 },
  item_rose_vase: { id: 'item_rose_vase', mode: 'glb', glbFile: 'item_rose_vase.glb', skinned: false, scale: 1 },
  item_ficus_tree: { id: 'item_ficus_tree', mode: 'glb', glbFile: 'item_ficus_tree.glb', skinned: false, scale: 1 },
  item_orchid: { id: 'item_orchid', mode: 'glb', glbFile: 'item_orchid.glb', skinned: false, scale: 1 },
  item_smart_tv: { id: 'item_smart_tv', mode: 'glb', glbFile: 'item_smart_tv.glb', skinned: false, scale: 1 },
  item_gaming_pc: { id: 'item_gaming_pc', mode: 'glb', glbFile: 'item_gaming_pc.glb', skinned: false, scale: 1 },
  item_record_player: { id: 'item_record_player', mode: 'glb', glbFile: 'item_record_player.glb', skinned: false, scale: 1 },
  item_floor_lamp: { id: 'item_floor_lamp', mode: 'glb', glbFile: 'item_floor_lamp.glb', skinned: false, scale: 1 },
  item_clothes_rack: { id: 'item_clothes_rack', mode: 'glb', glbFile: 'item_clothes_rack.glb', skinned: false, scale: 1 },
  item_full_mirror: { id: 'item_full_mirror', mode: 'glb', glbFile: 'item_full_mirror.glb', skinned: false, scale: 1 },
  item_dresser: { id: 'item_dresser', mode: 'glb', glbFile: 'item_dresser.glb', skinned: false, scale: 1 },

  ext_bldg_home: { id: 'ext_bldg_home', mode: 'glb', glbFile: 'ext_bldg_home.glb', skinned: false, scale: 1 },
  ext_bldg_bookstore: { id: 'ext_bldg_bookstore', mode: 'glb', glbFile: 'ext_bldg_bookstore.glb', skinned: false, scale: 1 },
  ext_bldg_cafe: { id: 'ext_bldg_cafe', mode: 'glb', glbFile: 'ext_bldg_cafe.glb', skinned: false, scale: 1 },
  ext_bldg_restaurant: { id: 'ext_bldg_restaurant', mode: 'glb', glbFile: 'ext_bldg_restaurant.glb', skinned: false, scale: 1 },
  ext_bldg_bakery: { id: 'ext_bldg_bakery', mode: 'glb', glbFile: 'ext_bldg_bakery.glb', skinned: false, scale: 1 },
  ext_bldg_market: { id: 'ext_bldg_market', mode: 'glb', glbFile: 'ext_bldg_market.glb', skinned: false, scale: 1 },
  ext_bldg_mall: { id: 'ext_bldg_mall', mode: 'glb', glbFile: 'ext_bldg_mall.glb', skinned: false, scale: 1 },
  ext_bldg_pharmacy: { id: 'ext_bldg_pharmacy', mode: 'glb', glbFile: 'ext_bldg_pharmacy.glb', skinned: false, scale: 1 },
  ext_bldg_end_house: { id: 'ext_bldg_end_house', mode: 'glb', glbFile: 'ext_bldg_end_house.glb', skinned: false, scale: 1 },
  ext_bldg_end_apt: { id: 'ext_bldg_end_apt', mode: 'glb', glbFile: 'ext_bldg_end_apt.glb', skinned: false, scale: 1 },
  ext_city_tower_a: { id: 'ext_city_tower_a', mode: 'glb', glbFile: 'ext_city_tower_a.glb', skinned: false, scale: 1 },
  ext_city_tower_b: { id: 'ext_city_tower_b', mode: 'glb', glbFile: 'ext_city_tower_b.glb', skinned: false, scale: 1 },
  ext_city_block: { id: 'ext_city_block', mode: 'glb', glbFile: 'ext_city_block.glb', skinned: false, scale: 1 },
  ext_prop_tree_common: { id: 'ext_prop_tree_common', mode: 'glb', glbFile: 'ext_prop_tree_common.glb', skinned: false, scale: 1 },
  ext_prop_tree_birch: { id: 'ext_prop_tree_birch', mode: 'glb', glbFile: 'ext_prop_tree_birch.glb', skinned: false, scale: 1 },
  ext_prop_bush: { id: 'ext_prop_bush', mode: 'glb', glbFile: 'ext_prop_bush.glb', skinned: false, scale: 1 },
  ext_prop_flowers: { id: 'ext_prop_flowers', mode: 'glb', glbFile: 'ext_prop_flowers.glb', skinned: false, scale: 1 },
  ext_prop_streetlight: { id: 'ext_prop_streetlight', mode: 'glb', glbFile: 'ext_prop_streetlight.glb', skinned: false, scale: 1 },
  ext_prop_traffic_light: { id: 'ext_prop_traffic_light', mode: 'glb', glbFile: 'ext_prop_traffic_light.glb', skinned: false, scale: 1 },
  ext_prop_car_sedan: { id: 'ext_prop_car_sedan', mode: 'glb', glbFile: 'ext_prop_car_sedan.glb', skinned: false, scale: 1 },
  ext_prop_car_suv: { id: 'ext_prop_car_suv', mode: 'glb', glbFile: 'ext_prop_car_suv.glb', skinned: false, scale: 1 },
  ext_prop_bench: { id: 'ext_prop_bench', mode: 'glb', glbFile: 'ext_prop_bench.glb', skinned: false, scale: 1 },
  ext_prop_chair: { id: 'ext_prop_chair', mode: 'glb', glbFile: 'ext_prop_chair.glb', skinned: false, scale: 1 },
  ext_prop_table_round: { id: 'ext_prop_table_round', mode: 'glb', glbFile: 'ext_prop_table_round.glb', skinned: false, scale: 1 },
  ext_prop_couch: { id: 'ext_prop_couch', mode: 'glb', glbFile: 'ext_prop_couch.glb', skinned: false, scale: 1 },

  kitchen_sink_cabinet: { id: 'kitchen_sink_cabinet', mode: 'glb', glbFile: 'kitchen_sink_cabinet.glb', skinned: false, scale: 1 },
  kitchen_counter_drawers: { id: 'kitchen_counter_drawers', mode: 'glb', glbFile: 'kitchen_counter_drawers.glb', skinned: false, scale: 1 },
  kitchen_wall_cabinet: { id: 'kitchen_wall_cabinet', mode: 'glb', glbFile: 'kitchen_wall_cabinet.glb', skinned: false, scale: 1 },
  kitchen_wall_cabinet_wide: { id: 'kitchen_wall_cabinet_wide', mode: 'glb', glbFile: 'kitchen_wall_cabinet_wide.glb', skinned: false, scale: 1 },
  kitchen_wall_shelf: { id: 'kitchen_wall_shelf', mode: 'glb', glbFile: 'kitchen_wall_shelf.glb', skinned: false, scale: 1 },
  kitchen_stool: { id: 'kitchen_stool', mode: 'glb', glbFile: 'kitchen_stool.glb', skinned: false, scale: 1 },
  kitchen_window: { id: 'kitchen_window', mode: 'glb', glbFile: 'kitchen_window.glb', skinned: false, scale: 1 },
  kitchen_ceiling_lamp: { id: 'kitchen_ceiling_lamp', mode: 'glb', glbFile: 'kitchen_ceiling_lamp.glb', skinned: false, scale: 1 },
  kitchen_plate_stack: { id: 'kitchen_plate_stack', mode: 'glb', glbFile: 'kitchen_plate_stack.glb', skinned: false, scale: 1 },
  kitchen_trashcan: { id: 'kitchen_trashcan', mode: 'glb', glbFile: 'kitchen_trashcan.glb', skinned: false, scale: 1 },

  market_shelf_large: { id: 'market_shelf_large', mode: 'glb', glbFile: 'market_shelf_large.glb', skinned: false, scale: 1 },
  market_checkout_cabinet: { id: 'market_checkout_cabinet', mode: 'glb', glbFile: 'market_checkout_cabinet.glb', skinned: false, scale: 1 },
  market_display_table: { id: 'market_display_table', mode: 'glb', glbFile: 'market_display_table.glb', skinned: false, scale: 1 },
  market_crate: { id: 'market_crate', mode: 'glb', glbFile: 'market_crate.glb', skinned: false, scale: 1 },
  market_sack: { id: 'market_sack', mode: 'glb', glbFile: 'market_sack.glb', skinned: false, scale: 1 },
  market_window: { id: 'market_window', mode: 'glb', glbFile: 'market_window.glb', skinned: false, scale: 1 },
  market_plant: { id: 'market_plant', mode: 'glb', glbFile: 'market_plant.glb', skinned: false, scale: 1 },

  prop_produce_tomato: { id: 'prop_produce_tomato', mode: 'glb', glbFile: 'prop_produce_tomato.glb', skinned: false, scale: 1 },
  prop_produce_pumpkin: { id: 'prop_produce_pumpkin', mode: 'glb', glbFile: 'prop_produce_pumpkin.glb', skinned: false, scale: 1 },
  prop_produce_corn: { id: 'prop_produce_corn', mode: 'glb', glbFile: 'prop_produce_corn.glb', skinned: false, scale: 1 },
  prop_produce_lettuce: { id: 'prop_produce_lettuce', mode: 'glb', glbFile: 'prop_produce_lettuce.glb', skinned: false, scale: 1 },
  prop_produce_mushroom: { id: 'prop_produce_mushroom', mode: 'glb', glbFile: 'prop_produce_mushroom.glb', skinned: false, scale: 1 },
  prop_produce_watermelon: { id: 'prop_produce_watermelon', mode: 'glb', glbFile: 'prop_produce_watermelon.glb', skinned: false, scale: 1 },

  prop_frying_pan: { id: 'prop_frying_pan', mode: 'glb', glbFile: 'prop_frying_pan.glb', skinned: false, scale: 1 },
  prop_pot_stew: { id: 'prop_pot_stew', mode: 'glb', glbFile: 'prop_pot_stew.glb', skinned: false, scale: 1 },
  prop_coffee_machine: { id: 'prop_coffee_machine', mode: 'glb', glbFile: 'prop_coffee_machine.glb', skinned: false, scale: 1 },
  prop_blender: { id: 'prop_blender', mode: 'glb', glbFile: 'prop_blender.glb', skinned: false, scale: 1 },
  prop_apple: { id: 'prop_apple', mode: 'glb', glbFile: 'prop_apple.glb', skinned: false, scale: 1 },
  prop_orange: { id: 'prop_orange', mode: 'glb', glbFile: 'prop_orange.glb', skinned: false, scale: 1 },
  prop_banana: { id: 'prop_banana', mode: 'glb', glbFile: 'prop_banana.glb', skinned: false, scale: 1 },
  prop_carrot: { id: 'prop_carrot', mode: 'glb', glbFile: 'prop_carrot.glb', skinned: false, scale: 1 },
  prop_broccoli: { id: 'prop_broccoli', mode: 'glb', glbFile: 'prop_broccoli.glb', skinned: false, scale: 1 },
  prop_cheese: { id: 'prop_cheese', mode: 'glb', glbFile: 'prop_cheese.glb', skinned: false, scale: 1 },
  prop_bread: { id: 'prop_bread', mode: 'glb', glbFile: 'prop_bread.glb', skinned: false, scale: 1 },
  prop_bottle_oil: { id: 'prop_bottle_oil', mode: 'glb', glbFile: 'prop_bottle_oil.glb', skinned: false, scale: 1 },
  prop_honey: { id: 'prop_honey', mode: 'glb', glbFile: 'prop_honey.glb', skinned: false, scale: 1 },

  crate_tomatoes: { id: 'crate_tomatoes', mode: 'glb', glbFile: 'crate_tomatoes.glb', skinned: false, scale: 1 },
  crate_peppers: { id: 'crate_peppers', mode: 'glb', glbFile: 'crate_peppers.glb', skinned: false, scale: 1 },
  crate_apples: { id: 'crate_apples', mode: 'glb', glbFile: 'crate_apples.glb', skinned: false, scale: 1 },
  crate_oranges: { id: 'crate_oranges', mode: 'glb', glbFile: 'crate_oranges.glb', skinned: false, scale: 1 },
  crate_strawberries: { id: 'crate_strawberries', mode: 'glb', glbFile: 'crate_strawberries.glb', skinned: false, scale: 1 },
  crate_mushrooms: { id: 'crate_mushrooms', mode: 'glb', glbFile: 'crate_mushrooms.glb', skinned: false, scale: 1 },
  crate_greens: { id: 'crate_greens', mode: 'glb', glbFile: 'crate_greens.glb', skinned: false, scale: 1 },

  restaurant_chair: { id: 'restaurant_chair', mode: 'glb', glbFile: 'restaurant_chair.glb', skinned: false, scale: 1 },
  restaurant_bar_counter: { id: 'restaurant_bar_counter', mode: 'glb', glbFile: 'restaurant_bar_counter.glb', skinned: false, scale: 1 },
  restaurant_stool: { id: 'restaurant_stool', mode: 'glb', glbFile: 'restaurant_stool.glb', skinned: false, scale: 1 },
  prop_laptop: { id: 'prop_laptop', mode: 'glb', glbFile: 'prop_laptop.glb', skinned: false, scale: 1 },
  prop_speaker: { id: 'prop_speaker', mode: 'glb', glbFile: 'prop_speaker.glb', skinned: false, scale: 1 },
  prop_tv_retro: { id: 'prop_tv_retro', mode: 'glb', glbFile: 'prop_tv_retro.glb', skinned: false, scale: 1 },
  prop_plant_small_1: { id: 'prop_plant_small_1', mode: 'glb', glbFile: 'prop_plant_small_1.glb', skinned: false, scale: 1 },
  prop_plant_small_2: { id: 'prop_plant_small_2', mode: 'glb', glbFile: 'prop_plant_small_2.glb', skinned: false, scale: 1 },
  prop_plant_small_3: { id: 'prop_plant_small_3', mode: 'glb', glbFile: 'prop_plant_small_3.glb', skinned: false, scale: 1 },
  prop_potted_plant: { id: 'prop_potted_plant', mode: 'glb', glbFile: 'prop_potted_plant.glb', skinned: false, scale: 1 },
  prop_lounge_chair: { id: 'prop_lounge_chair', mode: 'glb', glbFile: 'prop_lounge_chair.glb', skinned: false, scale: 1 },
  prop_bench_cushion: { id: 'prop_bench_cushion', mode: 'glb', glbFile: 'prop_bench_cushion.glb', skinned: false, scale: 1 },
  prop_rug_round: { id: 'prop_rug_round', mode: 'glb', glbFile: 'prop_rug_round.glb', skinned: false, scale: 1 },
  prop_display_table: { id: 'prop_display_table', mode: 'glb', glbFile: 'prop_display_table.glb', skinned: false, scale: 1 },
  prop_low_shelf: { id: 'prop_low_shelf', mode: 'glb', glbFile: 'prop_low_shelf.glb', skinned: false, scale: 1 },

  mall_fountain: { id: 'mall_fountain', mode: 'glb', glbFile: 'mall_fountain.glb', skinned: false, scale: 1 },
  mall_escalator: { id: 'mall_escalator', mode: 'glb', glbFile: 'mall_escalator.glb', skinned: false, scale: 1 },
  mall_bench: { id: 'mall_bench', mode: 'glb', glbFile: 'mall_bench.glb', skinned: false, scale: 1 },
  mall_sofa: { id: 'mall_sofa', mode: 'glb', glbFile: 'mall_sofa.glb', skinned: false, scale: 1 },
  mall_palm: { id: 'mall_palm', mode: 'glb', glbFile: 'mall_palm.glb', skinned: false, scale: 1 },
  mall_coffee_kiosk: { id: 'mall_coffee_kiosk', mode: 'glb', glbFile: 'mall_coffee_kiosk.glb', skinned: false, scale: 1 },
  mall_pastry_case: { id: 'mall_pastry_case', mode: 'glb', glbFile: 'mall_pastry_case.glb', skinned: false, scale: 1 },
  mall_gelato_case: { id: 'mall_gelato_case', mode: 'glb', glbFile: 'mall_gelato_case.glb', skinned: false, scale: 1 },
  mall_checkout_counter: { id: 'mall_checkout_counter', mode: 'glb', glbFile: 'mall_checkout_counter.glb', skinned: false, scale: 1 },
  mall_bookshelf: { id: 'mall_bookshelf', mode: 'glb', glbFile: 'mall_bookshelf.glb', skinned: false, scale: 1 },
  mall_jewelry_display: { id: 'mall_jewelry_display', mode: 'glb', glbFile: 'mall_jewelry_display.glb', skinned: false, scale: 1 },
  mall_arcade: { id: 'mall_arcade', mode: 'glb', glbFile: 'mall_arcade.glb', skinned: false, scale: 1 },
  mall_flower_cart: { id: 'mall_flower_cart', mode: 'glb', glbFile: 'mall_flower_cart.glb', skinned: false, scale: 1 },
  mall_planter_box: { id: 'mall_planter_box', mode: 'glb', glbFile: 'mall_planter_box.glb', skinned: false, scale: 1 },

  dining_espresso_machine: { id: 'dining_espresso_machine', mode: 'glb', glbFile: 'dining_espresso_machine.glb', skinned: false, scale: 1 },
  dining_coffee_cup: { id: 'dining_coffee_cup', mode: 'glb', glbFile: 'dining_coffee_cup.glb', skinned: false, scale: 1 },
  dining_cake_stand: { id: 'dining_cake_stand', mode: 'glb', glbFile: 'dining_cake_stand.glb', skinned: false, scale: 1 },
  dining_layer_cake: { id: 'dining_layer_cake', mode: 'glb', glbFile: 'dining_layer_cake.glb', skinned: false, scale: 1 },
  dining_donut: { id: 'dining_donut', mode: 'glb', glbFile: 'dining_donut.glb', skinned: false, scale: 1 },
  dining_diner_booth: { id: 'dining_diner_booth', mode: 'glb', glbFile: 'dining_diner_booth.glb', skinned: false, scale: 1 },
  dining_velvet_booth: { id: 'dining_velvet_booth', mode: 'glb', glbFile: 'dining_velvet_booth.glb', skinned: false, scale: 1 },
  dining_fastfood_counter: { id: 'dining_fastfood_counter', mode: 'glb', glbFile: 'dining_fastfood_counter.glb', skinned: false, scale: 1 },
  dining_soda_machine: { id: 'dining_soda_machine', mode: 'glb', glbFile: 'dining_soda_machine.glb', skinned: false, scale: 1 },
  dining_burger: { id: 'dining_burger', mode: 'glb', glbFile: 'dining_burger.glb', skinned: false, scale: 1 },
  dining_bar_stool: { id: 'dining_bar_stool', mode: 'glb', glbFile: 'dining_bar_stool.glb', skinned: false, scale: 1 },
  dining_fries: { id: 'dining_fries', mode: 'glb', glbFile: 'dining_fries.glb', skinned: false, scale: 1 },
  dining_soda_cup: { id: 'dining_soda_cup', mode: 'glb', glbFile: 'dining_soda_cup.glb', skinned: false, scale: 1 },
  dining_croissant: { id: 'dining_croissant', mode: 'glb', glbFile: 'dining_croissant.glb', skinned: false, scale: 1 },
  dining_sundae: { id: 'dining_sundae', mode: 'glb', glbFile: 'dining_sundae.glb', skinned: false, scale: 1 },
  dining_kfc_bucket: { id: 'dining_kfc_bucket', mode: 'glb', glbFile: 'dining_kfc_bucket.glb', skinned: false, scale: 1 },
  dining_mcd_meal: { id: 'dining_mcd_meal', mode: 'glb', glbFile: 'dining_mcd_meal.glb', skinned: false, scale: 1 },
};
