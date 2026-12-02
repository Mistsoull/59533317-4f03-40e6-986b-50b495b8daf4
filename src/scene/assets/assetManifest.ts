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
  | 'ext_prop_couch';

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
};
