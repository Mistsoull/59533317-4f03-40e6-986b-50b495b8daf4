/**
 * Fetches ready-made CC0 .glb models from Polyfork (https://polyfork.dev/cdn/<id>.glb)
 * and CC0 Poly Haven 1K PBR marble & terrazzo floor textures into public/models & public/textures:
 *  - Upgrades Mall catalog items (Smart TV, Gaming PC, Record Player, Floor Lamp, Olive Tree,
 *    Autumn Mums, Clothes Rack, Dressing Mirror, Chest of Drawers, Laptop, Armchair)
 *  - Adds realistic Mall Atrium, 2nd Floor & Decorative Shop assets (Tiered Fountain, Escalator,
 *    Promenade Bench, Lounge Sofa, Gilded Urn Palm, Coffee Kiosk, Pastry Case, Gelato Freezer,
 *    Checkout Counter, Bookshelf, Jewelry Display, Arcade Console, Flower Cart, Planter Box)
 *
 * Strictly enforces: 1 unit = 1 meter, pivot bottom-center y = 0, Draco compression.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, KHRDracoMeshCompression } from '@gltf-transform/extensions';
import { dedup, mergeDocuments, prune } from '@gltf-transform/functions';
import draco3d from 'draco3dgltf';

const MODELS_DIR = path.resolve('public/models');
const TEXTURES_DIR = path.resolve('public/textures');
const CACHE_DIR = path.join(os.tmpdir(), 'cozy_polyfork_cache');
fs.mkdirSync(MODELS_DIR, { recursive: true });
fs.mkdirSync(TEXTURES_DIR, { recursive: true });
fs.mkdirSync(CACHE_DIR, { recursive: true });

const POLYFORK_CDN = 'https://polyfork.dev/cdn/';

const TEXTURE_JOBS = [
  ['mall_marble_diff.jpg', 'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/marble_tiles/marble_tiles_diff_1k.jpg'],
  ['mall_marble_nor.jpg', 'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/marble_tiles/marble_tiles_nor_gl_1k.jpg'],
  ['mall_marble_rough.jpg', 'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/marble_tiles/marble_tiles_rough_1k.jpg'],
  ['mall_terrazzo_diff.jpg', 'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/terrazzo_tiles/terrazzo_tiles_diff_1k.jpg'],
  ['mall_terrazzo_nor.jpg', 'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/terrazzo_tiles/terrazzo_tiles_nor_gl_1k.jpg'],
  ['mall_terrazzo_rough.jpg', 'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/terrazzo_tiles/terrazzo_tiles_rough_1k.jpg'],
];

async function downloadTextures() {
  for (const [outName, url] of TEXTURE_JOBS) {
    const dest = path.join(TEXTURES_DIR, outName);
    if (fs.existsSync(dest) && fs.statSync(dest).size > 1000) {
      continue;
    }
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Failed texture download ${url}: ${res.status}`);
    fs.writeFileSync(dest, Buffer.from(await res.arrayBuffer()));
    console.log(`Downloaded texture ${outName} (${(fs.statSync(dest).size / 1024).toFixed(1)} KB)`);
  }
}

async function fetchPolyforkGlb(id) {
  const cached = path.join(CACHE_DIR, `${id}.glb`);
  if (!fs.existsSync(cached) || fs.statSync(cached).size < 200) {
    const url = `${POLYFORK_CDN}${id}.glb`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Failed Polyfork model ${url}: ${res.status}`);
    fs.writeFileSync(cached, Buffer.from(await res.arrayBuffer()));
  }
  return cached;
}

function applyMat4ToPos(arr, m) {
  for (let i = 0; i < arr.length; i += 3) {
    const x = arr[i];
    const y = arr[i + 1];
    const z = arr[i + 2];
    arr[i] = m[0] * x + m[4] * y + m[8] * z + m[12];
    arr[i + 1] = m[1] * x + m[5] * y + m[9] * z + m[13];
    arr[i + 2] = m[2] * x + m[6] * y + m[10] * z + m[14];
  }
}

function applyMat4ToNormals(arr, m) {
  for (let i = 0; i < arr.length; i += 3) {
    const x = arr[i];
    const y = arr[i + 1];
    const z = arr[i + 2];
    const nx = m[0] * x + m[4] * y + m[8] * z;
    const ny = m[1] * x + m[5] * y + m[9] * z;
    const nz = m[2] * x + m[6] * y + m[10] * z;
    const len = Math.hypot(nx, ny, nz) || 1;
    arr[i] = nx / len;
    arr[i + 1] = ny / len;
    arr[i + 2] = nz / len;
  }
}

async function bakeAndTransformDoc(doc, job) {
  const root = doc.getRoot();

  for (const node of root.listNodes()) {
    const mesh = node.getMesh();
    if (!mesh) continue;
    const uniqueMesh = doc.createMesh(mesh.getName());
    for (const prim of mesh.listPrimitives()) {
      const newPrim = prim.clone();
      const pos = prim.getAttribute('POSITION');
      if (pos) newPrim.setAttribute('POSITION', pos.clone());
      const norm = prim.getAttribute('NORMAL');
      if (norm) newPrim.setAttribute('NORMAL', norm.clone());
      uniqueMesh.addPrimitive(newPrim);
    }
    node.setMesh(uniqueMesh);
  }
  await doc.transform(prune());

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

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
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

  let sx = 1;
  let sy = 1;
  let sz = 1;
  if (job.targetDims) {
    sx = job.targetDims[0] / rawW;
    sy = job.targetDims[1] / rawH;
    sz = job.targetDims[2] / rawD;
  } else if (job.maxDim) {
    const s = job.maxDim / Math.max(rawW, rawH, rawD);
    sx = sy = sz = s;
  } else if (job.targetWidth && job.maxHeight) {
    const s = Math.min(job.targetWidth / rawW, job.maxHeight / rawH);
    sx = sy = sz = s;
  } else if (job.targetHeight) {
    const s = job.targetHeight / rawH;
    sx = sy = sz = s;
  } else if (job.targetWidth) {
    const s = job.targetWidth / rawW;
    sx = sy = sz = s;
  }

  const rotY = job.rotateY ?? 0;
  const cosY = Math.cos(rotY);
  const sinY = Math.sin(rotY);
  const [ox, oy, oz] = job.offset ?? [0, 0, 0];

  for (const mesh of root.listMeshes()) {
    for (const prim of mesh.listPrimitives()) {
      const pos = prim.getAttribute('POSITION');
      if (pos) {
        const arr = new Float32Array(pos.getArray());
        for (let i = 0; i < arr.length; i += 3) {
          const lx = (arr[i] - cx) * sx;
          const ly = (arr[i + 1] - minY) * sy;
          const lz = (arr[i + 2] - cz) * sz;
          arr[i] = lx * cosY + lz * sinY + ox;
          arr[i + 1] = ly + oy;
          arr[i + 2] = -lx * sinY + lz * cosY + oz;
        }
        pos.setArray(arr);
      }
      const norm = prim.getAttribute('NORMAL');
      if (norm && (rotY !== 0 || sx !== sy || sy !== sz)) {
        const narr = new Float32Array(norm.getArray());
        for (let i = 0; i < narr.length; i += 3) {
          const nx = (narr[i] / sx) * cosY + (narr[i + 2] / sz) * sinY;
          const ny = narr[i + 1] / sy;
          const nz = -(narr[i] / sx) * sinY + (narr[i + 2] / sz) * cosY;
          const len = Math.hypot(nx, ny, nz) || 1;
          narr[i] = nx / len;
          narr[i + 1] = ny / len;
          narr[i + 2] = nz / len;
        }
        norm.setArray(narr);
      }
    }
  }

  return doc;
}

function logSizeAndBounds(doc, outName) {
  let minY = Infinity;
  let maxY = -Infinity;
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (const mesh of doc.getRoot().listMeshes()) {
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
  const outPath = path.join(MODELS_DIR, outName);
  const kb = (fs.statSync(outPath).size / 1024).toFixed(1);
  console.log(
    `Saved ${outName} (${kb} KB, Draco) | ${(maxX - minX).toFixed(2)}m W x ${(maxY - minY).toFixed(2)}m H x ${(maxZ - minZ).toFixed(2)}m D | minY=${minY.toFixed(3)}`,
  );
}

async function writeDraco(io, doc, outName) {
  const root = doc.getRoot();
  const scenes = root.listScenes();
  if (scenes.length > 1) {
    const mainScene = scenes[0];
    for (const s of scenes.slice(1)) {
      for (const ch of s.listChildren()) {
        mainScene.addChild(ch);
      }
      s.dispose();
    }
  }
  const buffers = root.listBuffers();
  if (buffers.length > 1) {
    const mainBuf = buffers[0];
    for (const acc of root.listAccessors()) {
      acc.setBuffer(mainBuf);
    }
    for (const b of buffers.slice(1)) {
      b.dispose();
    }
  }
  await doc.transform(prune(), dedup());
  doc
    .createExtension(KHRDracoMeshCompression)
    .setRequired(true)
    .setEncoderOptions({
      method: KHRDracoMeshCompression.EncoderMethod.EDGEBREAKER,
      encodeSpeed: 5,
      decodeSpeed: 5,
    });
  await io.write(path.join(MODELS_DIR, outName), doc);
  logSizeAndBounds(doc, outName);
}

async function exportCompositeMallItems(io) {
  // 1. Smart TV on walnut lowboard cabinet
  const tvCab = await bakeAndTransformDoc(
    await io.read(await fetchPolyforkGlb('under-bench-drawer-cabinet-2d0573')),
    { targetDims: [1.62, 0.52, 0.48] },
  );
  const tvScreen = await bakeAndTransformDoc(
    await io.read(await fetchPolyforkGlb('flat-screen-television-97b1f3')),
    { targetWidth: 1.36, offset: [0, 0.52, -0.02] },
  );
  await mergeDocuments(tvCab, tvScreen);
  await writeDraco(io, tvCab, 'item_smart_tv.glb');

  // 2. Retro Turntable + Party Speaker on pedestal console
  const consoleCab = await bakeAndTransformDoc(
    await io.read(await fetchPolyforkGlb('pedestal-drawer-unit-cbeab3')),
    { targetDims: [0.92, 0.62, 0.48] },
  );
  const turntable = await bakeAndTransformDoc(
    await io.read(await fetchPolyforkGlb('turntable-6415d2')),
    { targetWidth: 0.48, offset: [-0.14, 0.62, 0] },
  );
  const speaker = await bakeAndTransformDoc(
    await io.read(await fetchPolyforkGlb('portable-party-speaker-92cdc1')),
    { targetHeight: 0.34, offset: [0.28, 0.62, 0] },
  );
  await mergeDocuments(consoleCab, turntable);
  await mergeDocuments(consoleCab, speaker);
  await writeDraco(io, consoleCab, 'item_record_player.glb');
}

const SINGLE_JOBS = [
  // Upgraded Realistic Mall Catalog Products (shared across Mall & Home)
  { out: 'item_gaming_pc.glb', id: 'computer-bench-run-lit-87d9cf', targetWidth: 1.42, maxHeight: 1.35 },
  { out: 'item_floor_lamp.glb', id: 'arc-floor-lamp-fa0b5f', targetHeight: 1.78 },
  { out: 'item_ficus_tree.glb', id: 'potted-olive-tree-7eee05', targetHeight: 1.62 },
  { out: 'item_rose_vase.glb', id: 'potted-autumn-mums-08db8c', targetHeight: 0.62 },
  { out: 'item_clothes_rack.glb', id: 'coat-rack-57bbbc', targetHeight: 1.65 },
  { out: 'item_full_mirror.glb', id: 'dressing-mirror-7c0871', targetHeight: 1.68 },
  { out: 'item_dresser.glb', id: 'chest-of-drawers-cbe3e7', targetDims: [1.15, 0.88, 0.48] },
  { out: 'prop_laptop.glb', id: 'laptop-e775ba', maxDim: 0.42 },
  { out: 'prop_lounge_chair.glb', id: 'armchair-980c7c', targetHeight: 0.86 },

  // Realistic Mall Atrium, 2nd Floor & Decorative Shop Assets
  { out: 'mall_fountain.glb', id: 'lobby-tiered-fountain-354424', targetWidth: 2.45, maxHeight: 1.85 },
  { out: 'mall_escalator.glb', id: 'escalator-flight-139f86', targetDims: [1.55, 2.85, 3.1] },
  { out: 'mall_bench.glb', id: 'back-to-back-promenade-8c153b', targetWidth: 1.85 },
  { out: 'mall_sofa.glb', id: 'lounge-sofa-c34b3e', targetWidth: 1.95 },
  { out: 'mall_palm.glb', id: 'gilded-urn-palm-435c00', targetHeight: 2.15 },
  { out: 'mall_coffee_kiosk.glb', id: 'coffee-kiosk-406d3e', targetWidth: 2.1, maxHeight: 2.2 },
  { out: 'mall_pastry_case.glb', id: 'pastry-display-case-8bcce5', targetWidth: 1.35 },
  { out: 'mall_gelato_case.glb', id: 'gelato-display-freezer-07eb8f', targetWidth: 1.45 },
  { out: 'mall_checkout_counter.glb', id: 'cafe-counter-d8b226', targetDims: [1.85, 1.02, 0.72] },
  { out: 'mall_bookshelf.glb', id: 'bookshelf-5e881a', targetHeight: 1.85 },
  { out: 'mall_jewelry_display.glb', id: 'gem-display-cushion-024541', maxDim: 0.48 },
  { out: 'mall_arcade.glb', id: 'arcade-console-ec27c2', targetHeight: 1.65 },
  { out: 'mall_flower_cart.glb', id: 'flower-seller-s-hand-d617f9', targetWidth: 1.45 },
  { out: 'mall_planter_box.glb', id: 'campus-planter-box-10970a', targetWidth: 1.35 },

  // Realistic Cafe, KFC & McDonald's Dining CC0 Models
  { out: 'dining_espresso_machine.glb', id: 'espresso-machine-a2db84', maxDim: 0.58 },
  { out: 'dining_coffee_cup.glb', id: 'coffee-cup-90be67', maxDim: 0.18 },
  { out: 'dining_cake_stand.glb', id: 'cake-stand-ee7396', maxDim: 0.38 },
  { out: 'dining_layer_cake.glb', id: 'layer-cake-45d142', maxDim: 0.28 },
  { out: 'dining_donut.glb', id: 'donut-a82577', maxDim: 0.18 },
  { out: 'dining_diner_booth.glb', id: 'diner-booth-d804ce', targetWidth: 1.55, maxHeight: 1.15 },
  { out: 'dining_velvet_booth.glb', id: 'crescent-velvet-booth-c97ac6', targetWidth: 1.65, maxHeight: 1.1 },
  { out: 'dining_fastfood_counter.glb', id: 'diner-counter-run-d15517', targetDims: [2.35, 1.04, 0.78] },
  { out: 'dining_soda_machine.glb', id: 'soda-vending-machine-4a5347', targetHeight: 1.75 },
  { out: 'dining_burger.glb', id: 'hamburger-060fd6', maxDim: 0.24 },
  { out: 'dining_bar_stool.glb', id: 'bar-stool-0de3c8', targetHeight: 0.74 },
];

async function main() {
  await downloadTextures();

  const io = new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({
      'draco3d.decoder': await draco3d.createDecoderModule(),
      'draco3d.encoder': await draco3d.createEncoderModule(),
    });

  await exportCompositeMallItems(io);

  for (const job of SINGLE_JOBS) {
    const srcPath = await fetchPolyforkGlb(job.id);
    const rawDoc = await io.read(srcPath);
    const doc = await bakeAndTransformDoc(rawDoc, job);
    await writeDraco(io, doc, job.out);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
