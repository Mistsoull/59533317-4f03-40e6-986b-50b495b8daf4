/**
 * Fetches CC0 Quaternius .glb buildings/props/furniture and CC0 Poly Haven 1K PBR textures,
 * bakes node world transforms into vertex buffers, scales to real-world meter units,
 * applies bright realistic architectural color palettes (eliminating Quaternius dark green),
 * aligns bottom-center pivot to y = 0, and compresses .glb files with Draco.
 */
import fs from 'node:fs';
import path from 'node:path';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, KHRDracoMeshCompression } from '@gltf-transform/extensions';
import draco3d from 'draco3dgltf';

const MODELS_DIR = path.resolve('public/models');
const TEXTURES_DIR = path.resolve('public/textures');
fs.mkdirSync(MODELS_DIR, { recursive: true });
fs.mkdirSync(TEXTURES_DIR, { recursive: true });

const QUATERNIUS_BASE =
  'https://raw.githubusercontent.com/trebeljahr/quaternius-showcase/main/public/glb/';

/** @type {Array<{ out: string; src: string; targetWidth?: number; maxHeight?: number; targetHeight?: number; rotateY?: number; palette?: Record<string, string>; roughness?: number; brightenGreen?: boolean }>} */
const MODEL_JOBS = [
  // 8 Unique Street Buildings (bright sunlit palettes, zero dark green, zero duplicates)
  {
    out: 'ext_bldg_home.glb',
    src: 'buildings_pack_2/House1.glb',
    targetWidth: 3.6,
    maxHeight: 4.1,
    palette: {
      white: '#fffbf2',
      grey: '#d96b4c',
      darkgrey: '#a3462d',
      brown: '#b57c4b',
    },
    brightenGreen: true,
  },
  {
    out: 'ext_bldg_bookstore.glb',
    src: 'buildings_pack_3/2Story_Balcony_Mat.glb',
    targetWidth: 2.7,
    maxHeight: 4.6,
    palette: {
      main: '#f8e6da',
      bricks: '#e2b5a8',
      dark: '#7c2d3b',
      white: '#ffffff',
      light: '#fff8f0',
      glass: '#a8d8f0',
      wood: '#a46940',
      darkwood: '#6b4024',
    },
    brightenGreen: true,
  },
  {
    out: 'ext_bldg_cafe.glb',
    src: 'buildings_pack_3/1Story_RoundRoof_Mat.glb',
    targetWidth: 2.8,
    maxHeight: 3.2,
    palette: {
      main: '#fff4df',
      bricks: '#eccca5',
      dark: '#8c5a34',
      white: '#ffffff',
      light: '#fff9ed',
      glass: '#bae6fd',
      darkwood: '#7a4b2a',
    },
    brightenGreen: true,
  },
  // TRUE 1-STORY BISTRO RESTAURANT (user requested 1-story restaurant!)
  {
    out: 'ext_bldg_restaurant.glb',
    src: 'buildings_pack_3/1Story_Mat.glb',
    targetWidth: 4.2,
    maxHeight: 3.2,
    palette: {
      main: '#fff7eb',
      bricks: '#e78769',
      dark: '#a63d29',
      light: '#ffe9c6',
      wood: '#b07d4f',
      darkwood: '#7a4b2a',
      white: '#ffffff',
      glass: '#fef08a',
      black: '#3f2e24',
    },
    brightenGreen: true,
  },
  {
    out: 'ext_bldg_bakery.glb',
    src: 'buildings_pack_3/1Story_GableRoof_Mat.glb',
    targetWidth: 2.7,
    maxHeight: 3.3,
    palette: {
      main: '#fef5d4',
      bricks: '#f0c078',
      dark: '#c26919',
      white: '#ffffff',
      light: '#fffbeb',
      glass: '#fef08a',
    },
    brightenGreen: true,
  },
  {
    out: 'ext_bldg_market.glb',
    src: 'buildings_pack_3/2Story_Wide_Mat.glb',
    targetWidth: 4.0,
    maxHeight: 4.4,
    palette: {
      main: '#f2fcf5',
      bricks: '#c5f0d3',
      dark: '#1f8a4c',
      white: '#ffffff',
      light: '#f0fdf4',
      glass: '#bae6fd',
    },
    brightenGreen: true,
  },
  {
    out: 'ext_bldg_mall.glb',
    src: 'buildings_pack_3/4Story_Wide_2Doors_Roof_Mat.glb',
    targetWidth: 6.6,
    maxHeight: 7.2,
    palette: {
      main: '#f8fafc',
      bricks: '#e2e8f0',
      dark: '#3b82f6',
      windows: '#bae6fd',
      glass: '#7dd3fc',
      white: '#ffffff',
      light: '#ffffff',
    },
    brightenGreen: true,
  },
  {
    out: 'ext_bldg_pharmacy.glb',
    src: 'buildings_pack_3/1Story_Sign_Mat.glb',
    targetWidth: 2.4,
    maxHeight: 2.8,
    palette: {
      main: '#ffffff',
      bricks: '#f1f5f9',
      dark: '#dc2626',
      light: '#ecfeff',
      white: '#ffffff',
      glass: '#cffafe',
      black: '#475569',
      darkwood: '#64748b',
      darkbrown: '#94a3b8',
    },
    brightenGreen: true,
  },

  // 2 End-Cap Neighborhood Buildings
  {
    out: 'ext_bldg_end_house.glb',
    src: 'buildings_pack_2/House2.glb',
    targetWidth: 3.6,
    maxHeight: 4.1,
    palette: {
      white: '#fff9ed',
      grey: '#6b8eb5',
      darkgrey: '#4b688a',
      brown: '#a97142',
    },
    brightenGreen: true,
  },
  {
    out: 'ext_bldg_end_apt.glb',
    src: 'buildings_pack_3/3Story_Balcony_Mat.glb',
    targetWidth: 3.5,
    maxHeight: 5.6,
    palette: {
      main: '#fef2e4',
      bricks: '#f0cdb0',
      dark: '#b07d56',
      white: '#ffffff',
      light: '#fffaf3',
      glass: '#bae6fd',
    },
    brightenGreen: true,
  },

  // 3 Bright Surrounding City Skyline Buildings
  {
    out: 'ext_city_tower_a.glb',
    src: 'buildings_pack_3/4Story_Center_Mat.glb',
    targetWidth: 4.6,
    maxHeight: 7.6,
    palette: {
      main: '#f7f3eb',
      bricks: '#e7dfd3',
      dark: '#64748b',
      glass: '#93c5fd',
      windows: '#dbeafe',
      white: '#ffffff',
      light: '#f8fafc',
    },
    brightenGreen: true,
  },
  {
    out: 'ext_city_tower_b.glb',
    src: 'buildings_pack_3/6Story_Stack_Mat.glb',
    targetWidth: 5.2,
    maxHeight: 10.5,
    palette: {
      main: '#f1f5f9',
      bricks: '#dbeafe',
      dark: '#475569',
      glass: '#7dd3fc',
      windows: '#bae6fd',
      white: '#ffffff',
      light: '#f8fafc',
    },
    brightenGreen: true,
  },
  {
    out: 'ext_city_block.glb',
    src: 'buildings_pack_2/Building2_Large.glb',
    targetWidth: 5.0,
    maxHeight: 6.8,
    palette: {
      main: '#f9e4d4',
      bricks: '#e8bfa4',
      white: '#ffffff',
      light: '#fff5eb',
      grey: '#cbd5e1',
      darkgrey: '#64748b',
      brown: '#b07d4f',
      dark: '#9c6644',
      glass: '#93c5fd',
    },
    brightenGreen: true,
  },

  // 6 Real CC0 Street & Nature Props
  { out: 'ext_prop_tree_common.glb', src: 'nature_pack/CommonTree_1.glb', targetHeight: 3.5 },
  { out: 'ext_prop_tree_birch.glb', src: 'nature_pack/BirchTree_1.glb', targetHeight: 3.9 },
  { out: 'ext_prop_bush.glb', src: 'nature_pack/BushBerries_1.glb', targetHeight: 0.78 },
  { out: 'ext_prop_flowers.glb', src: 'nature_pack/Flowers.glb', targetHeight: 0.38 },
  { out: 'ext_prop_streetlight.glb', src: 'street_pack/Streetlight_Single.glb', targetHeight: 3.5 },
  { out: 'ext_prop_traffic_light.glb', src: 'street_pack/TrafficLight.glb', targetHeight: 3.6 },

  // Upgraded General Furniture / Product Assets from CC0 Quaternius house_interior_pack
  {
    out: 'home_double_bed.glb',
    src: 'house_interior_pack/Bed_King.glb',
    targetWidth: 2.08,
    maxHeight: 1.15,
    palette: {
      white: '#fffdf7',
      red: '#e07a5f',
      darkred: '#b5563e',
      wood: '#8f5d38',
      grey: '#d6ccc2',
    },
  },
  {
    out: 'station_fridge.glb',
    src: 'house_interior_pack/Kitchen_Fridge.glb',
    targetHeight: 1.92,
    palette: {
      white: '#ffffff',
      black: '#334155',
    },
  },
  { out: 'item_monstera.glb', src: 'house_interior_pack/Houseplant_7.glb', targetWidth: 0.72, maxHeight: 0.95 },
  { out: 'item_ficus_tree.glb', src: 'house_interior_pack/Houseplant_4.glb', targetHeight: 1.55 },
  { out: 'item_rose_vase.glb', src: 'house_interior_pack/Houseplant_2.glb', targetHeight: 0.72 },
  { out: 'item_orchid.glb', src: 'house_interior_pack/Houseplant_6.glb', targetHeight: 0.85 },
  { out: 'item_floor_lamp.glb', src: 'house_interior_pack/Light_Floor1.glb', targetHeight: 1.72 },
  { out: 'item_dresser.glb', src: 'house_interior_pack/Drawer_4.glb', targetWidth: 1.15, maxHeight: 0.92 },
  { out: 'item_full_mirror.glb', src: 'house_interior_pack/Bathroom_Mirror1.glb', targetHeight: 1.65 },
  { out: 'ext_prop_chair.glb', src: 'house_interior_pack/Chair_2.glb', targetHeight: 0.86 },
  { out: 'ext_prop_table_round.glb', src: 'house_interior_pack/Table_RoundSmall.glb', targetHeight: 0.74 },
  { out: 'ext_prop_couch.glb', src: 'house_interior_pack/Couch_Medium1.glb', targetWidth: 1.65, maxHeight: 0.88 },

  // Realistic CC0 Kitchen Interior Upgrades (house_interior_pack)
  {
    out: 'station_stove.glb',
    src: 'house_interior_pack/Kitchen_Oven.glb',
    targetWidth: 1.06,
    maxHeight: 0.98,
    palette: {
      kitchentop: '#f8f1e6',
      kitchen: '#e7d5be',
      white: '#faf8f5',
      lightmetal: '#cbd5e1',
      darkmetal: '#475569',
      glass: '#7dd3fc',
    },
    brightenGreen: true,
  },
  {
    out: 'kitchen_sink_cabinet.glb',
    src: 'house_interior_pack/Kitchen_Sink.glb',
    targetWidth: 1.18,
    maxHeight: 1.15,
    palette: {
      kitchentop: '#f8f1e6',
      kitchen: '#e7d5be',
      white: '#fffdf8',
      lightmetal: '#cbd5e1',
    },
    brightenGreen: true,
  },
  {
    out: 'kitchen_counter_drawers.glb',
    src: 'house_interior_pack/Kitchen_3Drawers.glb',
    targetWidth: 1.04,
    maxHeight: 0.9,
    palette: {
      kitchentop: '#f8f1e6',
      kitchen: '#e7d5be',
      white: '#fffaf2',
    },
    brightenGreen: true,
  },
  {
    out: 'kitchen_wall_cabinet.glb',
    src: 'house_interior_pack/Kitchen_Cabinet1.glb',
    targetWidth: 1.08,
    maxHeight: 0.74,
    palette: {
      kitchen: '#e7d5be',
      white: '#fffaf2',
    },
    brightenGreen: true,
  },
  {
    out: 'kitchen_wall_cabinet_wide.glb',
    src: 'house_interior_pack/Kitchen_Cabinet2.glb',
    targetWidth: 1.38,
    maxHeight: 0.74,
    palette: {
      kitchen: '#e7d5be',
      white: '#fffaf2',
    },
    brightenGreen: true,
  },
  {
    out: 'kitchen_wall_shelf.glb',
    src: 'house_interior_pack/Shelf_Small1.glb',
    targetWidth: 1.35,
    maxHeight: 0.65,
    palette: {
      white: '#e7cfa9',
      wood: '#c49363',
    },
    brightenGreen: true,
  },
  {
    out: 'kitchen_stool.glb',
    src: 'house_interior_pack/Stool.glb',
    targetHeight: 0.58,
    palette: {
      wood: '#c69362',
      white: '#fbf5ec',
      grey: '#e6d8c5',
    },
    brightenGreen: true,
  },
  {
    out: 'kitchen_window.glb',
    src: 'house_interior_pack/Window_Large1.glb',
    targetWidth: 1.78,
    maxHeight: 1.24,
    palette: {
      wood: '#b07d4f',
      white: '#ffffff',
      glass: '#d9f2ff',
    },
    brightenGreen: true,
  },
  {
    out: 'kitchen_ceiling_lamp.glb',
    src: 'house_interior_pack/Light_Ceiling3.glb',
    targetHeight: 0.44,
    palette: {
      white: '#fffdf7',
      grey: '#d4a373',
      black: '#64748b',
    },
    brightenGreen: true,
  },
  {
    out: 'kitchen_plate_stack.glb',
    src: 'house_interior_pack/Plate_1.glb',
    targetWidth: 0.28,
    palette: {
      white: '#ffffff',
      grey: '#f1f5f9',
    },
  },
  {
    out: 'kitchen_trashcan.glb',
    src: 'house_interior_pack/Trashcan_Small1.glb',
    targetHeight: 0.48,
    palette: {
      grey: '#cbd5e1',
      white: '#f8fafc',
      darkgrey: '#64748b',
    },
  },

  // Realistic CC0 Market Interior Upgrades (house_interior_pack + medieval_village_pack)
  {
    out: 'market_shelf_large.glb',
    src: 'house_interior_pack/Shelf_Large.glb',
    targetWidth: 1.38,
    maxHeight: 1.88,
    palette: {
      white: '#d9b589',
      wood: '#c89664',
    },
    brightenGreen: true,
  },
  {
    out: 'market_checkout_cabinet.glb',
    src: 'house_interior_pack/Kitchen_2Drawers.glb',
    targetWidth: 1.06,
    maxHeight: 0.9,
    palette: {
      kitchentop: '#f8efe0',
      kitchen: '#52b788',
      white: '#fffaf2',
    },
    brightenGreen: true,
  },
  {
    out: 'market_display_table.glb',
    src: 'house_interior_pack/Table_RoundLarge.glb',
    targetWidth: 1.48,
    maxHeight: 0.76,
    palette: {
      wood: '#c89462',
      darkwood: '#9c6b3f',
      white: '#f5e6d3',
    },
    brightenGreen: true,
  },
  {
    out: 'market_crate.glb',
    src: 'medieval_village_pack/Crate.glb',
    targetWidth: 0.44,
    maxHeight: 0.34,
    palette: {
      wood: '#d9a76a',
      darkwood: '#b58147',
      brown: '#c8965d',
      dark: '#8c6239',
    },
    brightenGreen: true,
  },
  {
    out: 'market_sack.glb',
    src: 'medieval_village_pack/Bag_Open.glb',
    targetHeight: 0.5,
    palette: {
      bag_inside: '#e8d5b5',
      bag: '#d8b88c',
    },
    brightenGreen: true,
  },
  {
    out: 'market_window.glb',
    src: 'house_interior_pack/Window_Large2.glb',
    targetWidth: 2.15,
    maxHeight: 1.34,
    palette: {
      wood: '#40916c',
      white: '#ffffff',
      glass: '#d9f2ff',
    },
    brightenGreen: true,
  },
  {
    out: 'market_plant.glb',
    src: 'house_interior_pack/Houseplant_8.glb',
    targetHeight: 1.12,
    brightenGreen: true,
  },
  {
    out: 'market_produce.glb',
    src: 'medieval_village_pack/MarketStand_1.glb',
    targetHeight: 1.92,
    rotateY: Math.PI / 2,
    palette: {
      rooftiles_red: '#e07a5f',
      beige: '#fff8ed',
      wood: '#c89462',
      wood_side: '#9e6b3f',
    },
    brightenGreen: true,
  },

  // Ripe CC0 Crops & Produce (crops_pack)
  {
    out: 'prop_produce_tomato.glb',
    src: 'crops_pack/Tomato_4.glb',
    targetWidth: 0.34,
    palette: { red: '#ef4444', green: '#4ade80' },
  },
  {
    out: 'prop_produce_lettuce.glb',
    src: 'crops_pack/Lettuce_4.glb',
    targetWidth: 0.34,
    palette: { darkgreen: '#4ade80' },
  },
  {
    out: 'prop_produce_mushroom.glb',
    src: 'crops_pack/Mushroom_4.glb',
    targetWidth: 0.3,
    palette: { mushroom1: '#fef3c7', red: '#e07a5f' },
  },
  {
    out: 'prop_produce_watermelon.glb',
    src: 'crops_pack/Watermelon_4.glb',
    targetWidth: 0.34,
    palette: { green: '#4ade80', darkgreen: '#16a34a', darkgreen2: '#22c55e' },
  },
  {
    out: 'prop_produce_pumpkin.glb',
    src: 'crops_pack/Pumpkin_4.glb',
    targetWidth: 0.34,
    palette: { orange: '#fb923c', green: '#4ade80' },
  },
  {
    out: 'prop_produce_corn.glb',
    src: 'crops_pack/Corn_4.glb',
    targetWidth: 0.28,
    palette: { yellow: '#facc15', green: '#4ade80' },
  },
];

const TEXTURE_JOBS = [
  { polyId: 'asphalt_02', maps: [['Diffuse', 'asphalt_diff.jpg'], ['nor_gl', 'asphalt_nor.jpg'], ['Rough', 'asphalt_rough.jpg']] },
  { polyId: 'pavement_02', maps: [['Diffuse', 'pavement_diff.jpg'], ['nor_gl', 'pavement_nor.jpg'], ['Rough', 'pavement_rough.jpg']] },
  { polyId: 'aerial_grass_rock', maps: [['Diffuse', 'grass_diff.jpg'], ['nor_gl', 'grass_nor.jpg']] },
  { polyId: 'floor_tiles_04', maps: [['Diffuse', 'kitchen_tile_diff.jpg'], ['nor_gl', 'kitchen_tile_nor.jpg'], ['Rough', 'kitchen_tile_rough.jpg']] },
  { polyId: 'hinoki_planks', maps: [['Diffuse', 'wood_floor_diff.jpg'], ['nor_gl', 'wood_floor_nor.jpg'], ['Rough', 'wood_floor_rough.jpg']] },
];

function hexToLinearRgb(hex) {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [
    Math.pow(((n >> 16) & 255) / 255, 2.2),
    Math.pow(((n >> 8) & 255) / 255, 2.2),
    Math.pow((n & 255) / 255, 2.2),
  ];
}

function recolorDocumentMaterials(doc, job) {
  if (!job.palette && !job.brightenGreen) return;
  const palette = job.palette ?? {};

  for (const mat of doc.getRoot().listMaterials()) {
    const rawName = (mat.getName() || '').trim();
    const key = rawName.toLowerCase();
    const factor = [...mat.getBaseColorFactor()];
    let matchedHex = palette[key];

    if (!matchedHex) {
      for (const [pk, pv] of Object.entries(palette)) {
        if (key.startsWith(pk) || key.includes(pk)) {
          matchedHex = pv;
          break;
        }
      }
    }

    if (matchedHex) {
      const [r, g, b] = hexToLinearRgb(matchedHex);
      mat.setBaseColorFactor([r, g, b, factor[3] ?? 1]);
    } else if (job.brightenGreen) {
      // Eliminate Quaternius default dark-greenish / dim colors
      const [r, g, b, a] = factor;
      if (g > r * 1.15 && g < 0.45) {
        mat.setBaseColorFactor([0.85, 0.72, 0.56, a]);
      } else if (r < 0.16 && g < 0.16 && b < 0.16) {
        mat.setBaseColorFactor([0.42, 0.36, 0.32, a]);
      }
    }

    if (job.roughness !== undefined) {
      mat.setRoughnessFactor(job.roughness);
    }
  }
}

function applyMat4ToPos(arr, m) {
  for (let i = 0; i < arr.length; i += 3) {
    const x = arr[i], y = arr[i + 1], z = arr[i + 2];
    arr[i] = m[0] * x + m[4] * y + m[8] * z + m[12];
    arr[i + 1] = m[1] * x + m[5] * y + m[9] * z + m[13];
    arr[i + 2] = m[2] * x + m[6] * y + m[10] * z + m[14];
  }
}

function applyMat4ToNormals(arr, m) {
  for (let i = 0; i < arr.length; i += 3) {
    const x = arr[i], y = arr[i + 1], z = arr[i + 2];
    const nx = m[0] * x + m[4] * y + m[8] * z;
    const ny = m[1] * x + m[5] * y + m[9] * z;
    const nz = m[2] * x + m[6] * y + m[10] * z;
    const len = Math.hypot(nx, ny, nz) || 1;
    arr[i] = nx / len;
    arr[i + 1] = ny / len;
    arr[i + 2] = nz / len;
  }
}

async function normalizeModel(io, rawBytes, job) {
  const doc = await io.readBinary(new Uint8Array(rawBytes));
  const root = doc.getRoot();

  const seenMeshes = new Set();
  for (const node of root.listNodes()) {
    const mesh = node.getMesh();
    if (!mesh) continue;
    if (seenMeshes.has(mesh)) {
      node.setMesh(mesh.clone());
    } else {
      seenMeshes.add(mesh);
    }
  }

  for (const node of root.listNodes()) {
    const mesh = node.getMesh();
    if (!mesh) continue;
    const m = node.getWorldMatrix();
    for (const prim of mesh.listPrimitives()) {
      const pos = prim.getAttribute('POSITION');
      if (pos) {
        const arr = new Float32Array(pos.getArray());
        applyMat4ToPos(arr, m);
        pos.setArray(arr);
      }
      const norm = prim.getAttribute('NORMAL');
      if (norm) {
        const narr = new Float32Array(norm.getArray());
        applyMat4ToNormals(narr, m);
        norm.setArray(narr);
      }
    }
  }

  for (const node of root.listNodes()) {
    node.setTranslation([0, 0, 0]);
    node.setRotation([0, 0, 0, 1]);
    node.setScale([1, 1, 1]);
  }

  let minX = Infinity, maxX = -Infinity;
  let minY = Infinity, maxY = -Infinity;
  let minZ = Infinity, maxZ = -Infinity;
  for (const mesh of root.listMeshes()) {
    for (const prim of mesh.listPrimitives()) {
      const pos = prim.getAttribute('POSITION');
      if (!pos) continue;
      const arr = pos.getArray();
      for (let i = 0; i < arr.length; i += 3) {
        if (arr[i] < minX) minX = arr[i];
        if (arr[i] > maxX) maxX = arr[i];
        if (arr[i + 1] < minY) minY = arr[i + 1];
        if (arr[i + 1] > maxY) maxY = arr[i + 1];
        if (arr[i + 2] < minZ) minZ = arr[i + 2];
        if (arr[i + 2] > maxZ) maxZ = arr[i + 2];
      }
    }
  }

  const rawW = Math.max(0.01, maxX - minX);
  const rawH = Math.max(0.01, maxY - minY);
  const rawD = Math.max(0.01, maxZ - minZ);
  const cx = (minX + maxX) / 2;
  const cz = (minZ + maxZ) / 2;

  let scale = 1;
  if (job.targetWidth && job.maxHeight) {
    scale = Math.min(job.targetWidth / rawW, job.maxHeight / rawH);
  } else if (job.targetHeight) {
    scale = job.targetHeight / rawH;
  } else if (job.targetWidth) {
    scale = job.targetWidth / rawW;
  }

  const rotY = job.rotateY ?? 0;
  const cosY = Math.cos(rotY);
  const sinY = Math.sin(rotY);

  for (const mesh of root.listMeshes()) {
    for (const prim of mesh.listPrimitives()) {
      const pos = prim.getAttribute('POSITION');
      if (pos) {
        const arr = new Float32Array(pos.getArray());
        for (let i = 0; i < arr.length; i += 3) {
          const lx = (arr[i] - cx) * scale;
          const ly = (arr[i + 1] - minY) * scale;
          const lz = (arr[i + 2] - cz) * scale;
          arr[i] = lx * cosY + lz * sinY;
          arr[i + 1] = ly;
          arr[i + 2] = -lx * sinY + lz * cosY;
        }
        pos.setArray(arr);
      }
      const norm = prim.getAttribute('NORMAL');
      if (norm && rotY !== 0) {
        const narr = new Float32Array(norm.getArray());
        for (let i = 0; i < narr.length; i += 3) {
          const nx = narr[i], ny = narr[i + 1], nz = narr[i + 2];
          narr[i] = nx * cosY + nz * sinY;
          narr[i + 1] = ny;
          narr[i + 2] = -nx * sinY + nz * cosY;
        }
        norm.setArray(narr);
      }
    }
  }

  recolorDocumentMaterials(doc, job);

  let fMinX = Infinity, fMaxX = -Infinity, fMinY = Infinity, fMaxY = -Infinity, fMinZ = Infinity, fMaxZ = -Infinity;
  for (const mesh of root.listMeshes()) {
    for (const prim of mesh.listPrimitives()) {
      const pos = prim.getAttribute('POSITION');
      if (!pos) continue;
      const arr = pos.getArray();
      for (let i = 0; i < arr.length; i += 3) {
        if (arr[i] < fMinX) fMinX = arr[i];
        if (arr[i] > fMaxX) fMaxX = arr[i];
        if (arr[i + 1] < fMinY) fMinY = arr[i + 1];
        if (arr[i + 1] > fMaxY) fMaxY = arr[i + 1];
        if (arr[i + 2] < fMinZ) fMinZ = arr[i + 2];
        if (arr[i + 2] > fMaxZ) fMaxZ = arr[i + 2];
      }
    }
  }

  doc
    .createExtension(KHRDracoMeshCompression)
    .setRequired(true)
    .setEncoderOptions({
      method: KHRDracoMeshCompression.EncoderMethod.EDGEBREAKER,
      encodeSpeed: 5,
      decodeSpeed: 5,
    });

  const outPath = path.join(MODELS_DIR, job.out);
  await io.write(outPath, doc);
  const bytes = fs.statSync(outPath).size;
  console.log(
    `Saved ${job.out} (${(bytes / 1024).toFixed(1)} KB, Draco) | size: ${(fMaxX - fMinX).toFixed(2)}m W x ${(fMaxY - fMinY).toFixed(2)}m H x ${(fMaxZ - fMinZ).toFixed(2)}m D | minY=${fMinY.toFixed(3)} (raw ${(rawW / rawD).toFixed(2)} ratio)`,
  );
}

async function fetchTextures() {
  for (const texJob of TEXTURE_JOBS) {
    const res = await fetch(`https://api.polyhaven.com/files/${texJob.polyId}`);
    if (!res.ok) throw new Error(`Poly Haven API failed for ${texJob.polyId}: ${res.status}`);
    const data = await res.json();
    for (const [mapKey, outName] of texJob.maps) {
      const outPath = path.join(TEXTURES_DIR, outName);
      if (fs.existsSync(outPath) && fs.statSync(outPath).size > 50_000) {
        console.log(`Cached texture ${outName}`);
        continue;
      }
      const url = data?.[mapKey]?.['1k']?.jpg?.url;
      if (!url) throw new Error(`Missing 1k jpg URL for ${texJob.polyId}.${mapKey}`);
      const imgRes = await fetch(url);
      if (!imgRes.ok) throw new Error(`Failed texture download ${url}: ${imgRes.status}`);
      const buf = Buffer.from(await imgRes.arrayBuffer());
      fs.writeFileSync(outPath, buf);
      console.log(`Texture ${outName} (${(buf.length / 1024).toFixed(1)} KB)`);
    }
  }
}

async function main() {
  const io = new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({
      'draco3d.decoder': await draco3d.createDecoderModule(),
      'draco3d.encoder': await draco3d.createEncoderModule(),
    });

  for (const job of MODEL_JOBS) {
    const url = QUATERNIUS_BASE + job.src;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Failed to fetch ${url}: ${res.status}`);
    const buf = await res.arrayBuffer();
    await normalizeModel(io, buf, job);
  }

  await fetchTextures();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
