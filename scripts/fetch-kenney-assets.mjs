/**
 * Extracts and normalizes CC0 Kenney Food Kit & Furniture Kit .glb models into public/models/:
 *  - Replaces all 9 food_*.glb & 3 dish_*.glb with detailed CC0 Kenney food models
 *  - Builds composite CC0 station_cutting_board.glb (cabinet + cutting board + knife + tomato slice + knife block)
 *  - Builds realistic retail market_dairy.glb, market_pantry.glb & 7 packed multi-fruit wooden Manav crates
 *  - Builds realistic CC0 restaurant_table.glb, restaurant_bar_counter.glb & restaurant_stool.glb
 *  - Upgrades Mall furniture/tech/clothing models with real CC0 Kenney assets + boutique display props
 *
 * Strictly enforces: 1 unit = 1 meter, pivot bottom-center y = 0, Draco compression.
 */
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, KHRDracoMeshCompression } from '@gltf-transform/extensions';
import { dedup, mergeDocuments, prune } from '@gltf-transform/functions';
import draco3d from 'draco3dgltf';

const MODELS_DIR = path.resolve('public/models');
fs.mkdirSync(MODELS_DIR, { recursive: true });

const SCRATCH_BASE =
  'C:/Users/ugur/.gemini/antigravity/brain/0766b74d-3554-42dd-85e9-e27d53562d98/scratch';
const CACHE_BASE = fs.existsSync(path.join(SCRATCH_BASE, 'kenney_food_kit'))
  ? SCRATCH_BASE
  : path.join(os.tmpdir(), 'cozy_kenney_cache');

const FOOD_KIT_DIR = path.join(CACHE_BASE, 'kenney_food_kit', 'Models', 'GLB format');
const FURN_KIT_DIR = path.join(CACHE_BASE, 'kenney_furniture_kit', 'Models', 'GLTF format');

async function ensureKenneyKitsExtracted() {
  if (fs.existsSync(FOOD_KIT_DIR) && fs.existsSync(FURN_KIT_DIR)) {
    return;
  }
  fs.mkdirSync(CACHE_BASE, { recursive: true });
  const kits = [
    ['food-kit', '6173736574732f666f6f642d6b6974', 'kenney_food_kit.zip', 'kenney_food_kit'],
    [
      'furniture-kit',
      '6173736574732f6675726e69747572652d6b6974',
      'kenney_furniture_kit.zip',
      'kenney_furniture_kit',
    ],
  ];
  for (const [slug, id, zipName, folderName] of kits) {
    const zipPath = path.join(CACHE_BASE, zipName);
    if (!fs.existsSync(zipPath)) {
      const r1 = await fetch(`https://kenney.nl/assets/${slug}`);
      const cookie = (r1.headers.get('set-cookie') || '').split(';')[0];
      const r2 = await fetch(`https://kenney.nl/download-link/${id}`, {
        headers: { Referer: `https://kenney.nl/assets/${slug}`, Cookie: cookie },
      });
      const { url } = await r2.json();
      if (!url) throw new Error(`Failed to resolve Kenney download URL for ${slug}`);
      const zr = await fetch(url);
      fs.writeFileSync(zipPath, Buffer.from(await zr.arrayBuffer()));
    }
    const destDir = path.join(CACHE_BASE, folderName);
    execSync(
      `powershell -NoProfile -Command "Expand-Archive -Force -Path '${zipPath}' -DestinationPath '${destDir}'"`,
      { stdio: 'inherit' },
    );
  }
}

function hexToLinearRgb(hex) {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [
    Math.pow(((n >> 16) & 255) / 255, 2.2),
    Math.pow(((n >> 8) & 255) / 255, 2.2),
    Math.pow((n & 255) / 255, 2.2),
  ];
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

  // Give every node with a mesh unique POSITION/NORMAL accessors before baking world transforms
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

  if (job.palette) {
    for (const mat of root.listMaterials()) {
      const key = (mat.getName() || '').trim().toLowerCase();
      let hex = job.palette[key];
      if (!hex) {
        for (const [pk, pv] of Object.entries(job.palette)) {
          if (key.startsWith(pk) || key.includes(pk)) {
            hex = pv;
            break;
          }
        }
      }
      if (hex) {
        const [r, g, b] = hexToLinearRgb(hex);
        const factor = [...mat.getBaseColorFactor()];
        mat.setBaseColorFactor([r, g, b, factor[3] ?? 1]);
      }
    }
  }

  if (job.roughness !== undefined) {
    for (const mat of root.listMaterials()) {
      mat.setRoughnessFactor(job.roughness);
    }
  }

  return doc;
}

function addBoxPartToDoc(doc, name, size, center, hex, roughness = 0.65) {
  const [sx, sy, sz] = size;
  const [cx, cy, cz] = center;
  const hx = sx / 2;
  const hy = sy / 2;
  const hz = sz / 2;

  const faces = [
    { n: [0, 0, 1], v: [[-hx, -hy, hz], [hx, -hy, hz], [hx, hy, hz], [-hx, hy, hz]] },
    { n: [0, 0, -1], v: [[hx, -hy, -hz], [-hx, -hy, -hz], [-hx, hy, -hz], [hx, hy, -hz]] },
    { n: [1, 0, 0], v: [[hx, -hy, hz], [hx, -hy, -hz], [hx, hy, -hz], [hx, hy, hz]] },
    { n: [-1, 0, 0], v: [[-hx, -hy, -hz], [-hx, -hy, hz], [-hx, hy, hz], [-hx, hy, -hz]] },
    { n: [0, 1, 0], v: [[-hx, hy, hz], [hx, hy, hz], [hx, hy, -hz], [-hx, hy, -hz]] },
    { n: [0, -1, 0], v: [[-hx, -hy, -hz], [hx, -hy, -hz], [hx, -hy, hz], [-hx, -hy, hz]] },
  ];

  const positions = [];
  const normals = [];
  const indices = [];
  let base = 0;
  for (const f of faces) {
    for (const [vx, vy, vz] of f.v) {
      positions.push(vx + cx, vy + cy, vz + cz);
      normals.push(f.n[0], f.n[1], f.n[2]);
    }
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
    base += 4;
  }

  const buffer = doc.getRoot().listBuffers()[0] ?? doc.createBuffer();
  const [r, g, b] = hexToLinearRgb(hex);
  const mat = doc
    .createMaterial(name)
    .setBaseColorFactor([r, g, b, 1])
    .setRoughnessFactor(roughness)
    .setMetallicFactor(0.05);

  const prim = doc
    .createPrimitive()
    .setMaterial(mat)
    .setAttribute(
      'POSITION',
      doc.createAccessor().setType('VEC3').setArray(new Float32Array(positions)).setBuffer(buffer),
    )
    .setAttribute(
      'NORMAL',
      doc.createAccessor().setType('VEC3').setArray(new Float32Array(normals)).setBuffer(buffer),
    )
    .setIndices(
      doc.createAccessor().setType('SCALAR').setArray(new Uint16Array(indices)).setBuffer(buffer),
    );

  const mesh = doc.createMesh(name).addPrimitive(prim);
  const node = doc.createNode(name).setMesh(mesh);
  doc.getRoot().listScenes()[0].addChild(node);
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

async function exportCompositeCuttingBoard(io) {
  const baseCab = await bakeAndTransformDoc(
    await io.read(path.join(FURN_KIT_DIR, 'kitchenCabinetDrawer.glb')),
    {
      targetDims: [1.14, 0.88, 0.78],
      palette: { wood: '#e7d5be', wooddark: '#d4b48c', metal: '#cbd5e1' },
    },
  );
  // Quartz countertop topper matching KitchenRoom counters cleanly
  addBoxPartToDoc(baseCab, 'QuartzCounterTop', [1.16, 0.05, 0.84], [0, 0.905, 0.01], '#faf4ea', 0.42);

  const board = await bakeAndTransformDoc(await io.read(path.join(FOOD_KIT_DIR, 'cutting-board.glb')), {
    targetWidth: 0.56,
    rotateY: Math.PI / 2,
    offset: [-0.08, 0.93, 0.05],
  });
  const knife = await bakeAndTransformDoc(
    await io.read(path.join(FOOD_KIT_DIR, 'cooking-knife-chopping.glb')),
    {
      maxDim: 0.3,
      rotateY: 0.45,
      offset: [0.06, 0.96, 0.07],
    },
  );
  const slice = await bakeAndTransformDoc(await io.read(path.join(FOOD_KIT_DIR, 'tomato-slice.glb')), {
    maxDim: 0.14,
    offset: [-0.14, 0.96, 0.04],
  });
  const block = await bakeAndTransformDoc(await io.read(path.join(FOOD_KIT_DIR, 'knife-block.glb')), {
    maxDim: 0.28,
    rotateY: -0.25,
    offset: [0.36, 0.93, -0.15],
  });

  for (const extra of [board, knife, slice, block]) {
    await mergeDocuments(baseCab, extra);
  }
  await writeDraco(io, baseCab, 'station_cutting_board.glb');
}

async function exportMarketShelves(io) {
  // Dairy Cooler: clean crisp white & sky-blue chiller frame around Kenney bookcaseOpen shelves
  const dairyDoc = await bakeAndTransformDoc(await io.read(path.join(FURN_KIT_DIR, 'bookcaseOpen.glb')), {
    targetDims: [1.52, 1.84, 0.62],
    palette: { wood: '#f8fafc' },
    roughness: 0.45,
  });
  addBoxPartToDoc(dairyDoc, 'DairyBackPanel', [1.46, 1.78, 0.04], [0, 0.92, -0.28], '#e0f2fe', 0.4);
  addBoxPartToDoc(dairyDoc, 'DairyCanopyTrim', [1.56, 0.14, 0.66], [0, 1.88, 0], '#38bdf8', 0.38);
  await writeDraco(io, dairyDoc, 'market_dairy.glb');

  // Pantry Shelf: warm natural oak shelving with soft cream back panel
  const pantryDoc = await bakeAndTransformDoc(await io.read(path.join(FURN_KIT_DIR, 'bookcaseOpen.glb')), {
    targetDims: [1.38, 1.84, 0.56],
    palette: { wood: '#c89462' },
    roughness: 0.62,
  });
  addBoxPartToDoc(pantryDoc, 'PantryBackPanel', [1.32, 1.78, 0.04], [0, 0.92, -0.25], '#e9d3b4', 0.72);
  addBoxPartToDoc(pantryDoc, 'PantryCrownTrim', [1.42, 0.1, 0.6], [0, 1.87, 0], '#2d6a4f', 0.55);
  await writeDraco(io, pantryDoc, 'market_pantry.glb');
}

function createWoodenCrateDoc(w = 0.54, h = 0.16, d = 0.36) {
  const doc = new Document();
  doc.createScene('Scene');
  doc.createBuffer();
  const baseThick = 0.022;
  const wallThick = 0.024;
  // Bottom slats + front/back/side slats + corner posts (bottom strictly y=0)
  addBoxPartToDoc(doc, 'CrateFloor', [w - 0.01, baseThick, d - 0.01], [0, baseThick / 2, 0], '#b8834f', 0.78);
  addBoxPartToDoc(doc, 'CrateWallFront', [w, h - baseThick, wallThick], [0, baseThick + (h - baseThick) / 2, d / 2 - wallThick / 2], '#c8945e', 0.76);
  addBoxPartToDoc(doc, 'CrateWallBack', [w, h - baseThick, wallThick], [0, baseThick + (h - baseThick) / 2, -d / 2 + wallThick / 2], '#c8945e', 0.76);
  addBoxPartToDoc(doc, 'CrateWallLeft', [wallThick, h - baseThick, d - wallThick * 2], [-w / 2 + wallThick / 2, baseThick + (h - baseThick) / 2, 0], '#b57e4a', 0.78);
  addBoxPartToDoc(doc, 'CrateWallRight', [wallThick, h - baseThick, d - wallThick * 2], [w / 2 - wallThick / 2, baseThick + (h - baseThick) / 2, 0], '#b57e4a', 0.78);
  const postH = h + 0.012;
  for (const px of [-w / 2 + 0.018, w / 2 - 0.018]) {
    for (const pz of [-d / 2 + 0.018, d / 2 - 0.018]) {
      addBoxPartToDoc(doc, 'CrateCornerPost', [0.032, postH, 0.032], [px, postH / 2, pz], '#9d6b3b', 0.8);
    }
  }
  return doc;
}

async function exportPackedProduceCrates(io) {
  const layouts9 = [
    // Bottom 3x2 grid (6 items)
    [-0.145, 0.024, -0.068, 0.2],
    [0.0, 0.024, -0.072, 1.4],
    [0.145, 0.024, -0.065, 2.3],
    [-0.145, 0.024, 0.068, 0.9],
    [0.0, 0.024, 0.072, -0.7],
    [0.145, 0.024, 0.065, 1.8],
    // Overflowing top mound (3 items)
    [-0.085, 0.095, -0.005, 0.6],
    [0.085, 0.095, 0.008, -1.1],
    [0.0, 0.125, -0.01, 2.1],
  ];

  const crateSpecs = [
    { out: 'crate_tomatoes.glb', srcList: ['tomato.glb'], maxDim: 0.145 },
    { out: 'crate_peppers.glb', srcList: ['paprika.glb'], maxDim: 0.15 },
    { out: 'crate_apples.glb', srcList: ['apple.glb'], maxDim: 0.14 },
    { out: 'crate_oranges.glb', srcList: ['orange.glb'], maxDim: 0.14 },
    { out: 'crate_strawberries.glb', srcList: ['strawberry.glb'], maxDim: 0.135 },
    { out: 'crate_mushrooms.glb', srcList: ['mushroom.glb'], maxDim: 0.145 },
    { out: 'crate_greens.glb', srcList: ['broccoli.glb', 'cabbage.glb', 'carrot.glb'], maxDim: 0.165 },
  ];

  for (const spec of crateSpecs) {
    const crateDoc = createWoodenCrateDoc(0.54, 0.145, 0.36);
    for (let idx = 0; idx < layouts9.length; idx += 1) {
      const [ox, oy, oz, rotY] = layouts9[idx];
      const srcFile = spec.srcList[idx % spec.srcList.length];
      const itemDoc = await bakeAndTransformDoc(await io.read(path.join(FOOD_KIT_DIR, srcFile)), {
        maxDim: spec.maxDim,
        rotateY: rotY,
        offset: [ox, oy, oz],
      });
      await mergeDocuments(crateDoc, itemDoc);
    }
    await writeDraco(io, crateDoc, spec.out);
  }
}

async function exportRestaurantModels(io) {
  // Bistro Table: round draped cloth table + full dinnerware & centerpiece (chairs placed per seatPoint)
  const tableDoc = await bakeAndTransformDoc(
    await io.read(path.join(FURN_KIT_DIR, 'tableCrossCloth.glb')),
    {
      targetDims: [0.98, 0.76, 0.98],
      palette: { wood: '#d4a373', cloth: '#fff8ef', carpet: '#fff8ef' },
      roughness: 0.68,
    },
  );
  const plateA = await bakeAndTransformDoc(await io.read(path.join(FOOD_KIT_DIR, 'plate-dinner.glb')), {
    maxDim: 0.25,
    offset: [-0.22, 0.762, -0.14],
  });
  const plateB = await bakeAndTransformDoc(await io.read(path.join(FOOD_KIT_DIR, 'plate-dinner.glb')), {
    maxDim: 0.25,
    offset: [0.22, 0.762, 0.14],
  });
  const glassA = await bakeAndTransformDoc(await io.read(path.join(FOOD_KIT_DIR, 'glass-wine.glb')), {
    maxDim: 0.15,
    offset: [-0.14, 0.762, -0.26],
  });
  const glassB = await bakeAndTransformDoc(await io.read(path.join(FOOD_KIT_DIR, 'glass-wine.glb')), {
    maxDim: 0.15,
    offset: [0.14, 0.762, 0.26],
  });
  const centerpiece = await bakeAndTransformDoc(await io.read(path.join(FURN_KIT_DIR, 'plantSmall1.glb')), {
    targetHeight: 0.21,
    offset: [0, 0.762, 0],
  });
  for (const extra of [plateA, plateB, glassA, glassB, centerpiece]) {
    await mergeDocuments(tableDoc, extra);
  }
  await writeDraco(io, tableDoc, 'restaurant_table.glb');

  // Matching CC0 Bistro Chair
  const chairDoc = await bakeAndTransformDoc(
    await io.read(path.join(FURN_KIT_DIR, 'chairModernCushion.glb')),
    {
      targetHeight: 0.84,
      palette: { wood: '#8c5a3c', carpet: '#d97706', cushion: '#d97706' },
    },
  );
  await writeDraco(io, chairDoc, 'restaurant_chair.glb');

  // Bistro Service Bar Counter + Espresso Machine & Cups
  const barDoc = await bakeAndTransformDoc(await io.read(path.join(FURN_KIT_DIR, 'kitchenBar.glb')), {
    targetDims: [1.75, 1.02, 0.68],
    palette: { wood: '#a47148', wooddark: '#7f4f24', metal: '#f8fafc' },
  });
  const coffeeMach = await bakeAndTransformDoc(
    await io.read(path.join(FURN_KIT_DIR, 'kitchenCoffeeMachine.glb')),
    {
      maxDim: 0.4,
      rotateY: Math.PI / 2,
      offset: [-0.45, 1.02, -0.05],
      palette: { metal: '#475569', wood: '#e2e8f0', glass: '#7dd3fc' },
    },
  );
  const cup1 = await bakeAndTransformDoc(await io.read(path.join(FOOD_KIT_DIR, 'cup-saucer.glb')), {
    maxDim: 0.16,
    offset: [0.2, 1.02, 0.08],
  });
  const cakeTray = await bakeAndTransformDoc(await io.read(path.join(FOOD_KIT_DIR, 'croissant.glb')), {
    maxDim: 0.2,
    offset: [0.48, 1.02, 0.02],
  });
  for (const extra of [coffeeMach, cup1, cakeTray]) {
    await mergeDocuments(barDoc, extra);
  }
  await writeDraco(io, barDoc, 'restaurant_bar_counter.glb');
}

async function exportMallFurnitureAndProducts(io) {
  // 1. Smart TV & Walnut Lowboard
  const tvCab = await bakeAndTransformDoc(
    await io.read(path.join(FURN_KIT_DIR, 'cabinetTelevisionDoors.glb')),
    {
      targetDims: [1.62, 0.54, 0.5],
      palette: { wood: '#8d5b3e', wooddark: '#5c3a21', metal: '#e2e8f0' },
    },
  );
  const tvScreen = await bakeAndTransformDoc(
    await io.read(path.join(FURN_KIT_DIR, 'televisionModern.glb')),
    {
      targetWidth: 1.32,
      offset: [0, 0.54, -0.02],
    },
  );
  await mergeDocuments(tvCab, tvScreen);
  await writeDraco(io, tvCab, 'item_smart_tv.glb');

  // 2. Computer Desk + Wide Monitor + Keyboard + Mouse + Desk Chair
  const desk = await bakeAndTransformDoc(await io.read(path.join(FURN_KIT_DIR, 'desk.glb')), {
    targetDims: [1.35, 0.76, 0.72],
    palette: { wood: '#d6b28b', metal: '#334155' },
  });
  const monitor = await bakeAndTransformDoc(
    await io.read(path.join(FURN_KIT_DIR, 'computerScreen.glb')),
    {
      targetWidth: 0.62,
      offset: [0, 0.76, -0.14],
    },
  );
  const keyboard = await bakeAndTransformDoc(
    await io.read(path.join(FURN_KIT_DIR, 'computerKeyboard.glb')),
    {
      targetWidth: 0.42,
      offset: [-0.06, 0.76, 0.1],
    },
  );
  const mouse = await bakeAndTransformDoc(
    await io.read(path.join(FURN_KIT_DIR, 'computerMouse.glb')),
    {
      maxDim: 0.11,
      offset: [0.24, 0.76, 0.12],
    },
  );
  const deskChair = await bakeAndTransformDoc(
    await io.read(path.join(FURN_KIT_DIR, 'chairDesk.glb')),
    {
      targetHeight: 0.9,
      rotateY: Math.PI,
      offset: [0, 0, 0.46],
      palette: { metal: '#475569', carpet: '#0ea5e9', cushion: '#0ea5e9' },
    },
  );
  for (const extra of [monitor, keyboard, mouse, deskChair]) {
    await mergeDocuments(desk, extra);
  }
  await writeDraco(io, desk, 'item_gaming_pc.glb');

  // 3. Retro Record Player / Hi-Fi Console & Speakers
  const consoleStand = await bakeAndTransformDoc(
    await io.read(path.join(FURN_KIT_DIR, 'sideTableDrawers.glb')),
    {
      targetDims: [0.92, 0.62, 0.48],
      palette: { wood: '#a47148', metal: '#f59e0b' },
    },
  );
  const playerUnit = await bakeAndTransformDoc(await io.read(path.join(FURN_KIT_DIR, 'radio.glb')), {
    targetWidth: 0.46,
    offset: [0, 0.62, 0],
  });
  const spkL = await bakeAndTransformDoc(
    await io.read(path.join(FURN_KIT_DIR, 'speakerSmall.glb')),
    {
      targetHeight: 0.24,
      offset: [-0.34, 0.62, 0.02],
    },
  );
  const spkR = await bakeAndTransformDoc(
    await io.read(path.join(FURN_KIT_DIR, 'speakerSmall.glb')),
    {
      targetHeight: 0.24,
      offset: [0.34, 0.62, 0.02],
    },
  );
  for (const extra of [playerUnit, spkL, spkR]) {
    await mergeDocuments(consoleStand, extra);
  }
  await writeDraco(io, consoleStand, 'item_record_player.glb');

  // 4. Boutique Wooden Clothes Rack + Hanger Garments
  const rack = await bakeAndTransformDoc(
    await io.read(path.join(FURN_KIT_DIR, 'coatRackStanding.glb')),
    {
      targetDims: [1.14, 1.56, 0.5],
      palette: { wood: '#b5835a', metal: '#e2e8f0' },
    },
  );
  addBoxPartToDoc(rack, 'BoutiqueTeeCoral', [0.24, 0.56, 0.1], [-0.26, 1.06, 0], '#fb7185', 0.72);
  addBoxPartToDoc(rack, 'BoutiqueTeeMint', [0.24, 0.58, 0.1], [0.0, 1.04, 0], '#6ee7b7', 0.72);
  addBoxPartToDoc(rack, 'BoutiqueTeeSky', [0.24, 0.54, 0.1], [0.26, 1.07, 0], '#60a5fa', 0.72);
  await writeDraco(io, rack, 'item_clothes_rack.glb');
}

async function exportDiningMeals(io) {
  // 1. KFC Bucket: classic red/white striped bucket overflowing with golden fried chicken
  const kfcDoc = new Document();
  kfcDoc.createScene('Scene');
  kfcDoc.createBuffer();
  addBoxPartToDoc(kfcDoc, 'BucketBase', [0.22, 0.02, 0.22], [0, 0.01, 0], '#ffffff', 0.5);
  addBoxPartToDoc(kfcDoc, 'BucketBodyLower', [0.24, 0.11, 0.24], [0, 0.075, 0], '#e4002b', 0.45);
  addBoxPartToDoc(kfcDoc, 'BucketBodyMid', [0.26, 0.06, 0.26], [0, 0.16, 0], '#ffffff', 0.45);
  addBoxPartToDoc(kfcDoc, 'BucketRim', [0.27, 0.04, 0.27], [0, 0.21, 0], '#e4002b', 0.45);
  for (const [ox, oy, oz, rotY] of [
    [-0.05, 0.18, 0.02, 0.3],
    [0.06, 0.19, -0.03, -0.8],
    [0.0, 0.22, 0.03, 1.4],
  ]) {
    const ch = await bakeAndTransformDoc(await io.read(path.join(FOOD_KIT_DIR, 'turkey.glb')), {
      maxDim: 0.19,
      rotateY: rotY,
      offset: [ox, oy, oz],
    });
    await mergeDocuments(kfcDoc, ch);
  }
  await writeDraco(io, kfcDoc, 'dining_kfc_bucket.glb');

  // 2. McDonald's Meal Tray: red tray + double burger + crispy fries + tall soda cup
  const mcdDoc = new Document();
  mcdDoc.createScene('Scene');
  mcdDoc.createBuffer();
  addBoxPartToDoc(mcdDoc, 'MealTrayBase', [0.46, 0.022, 0.32], [0, 0.011, 0], '#da291c', 0.42);
  addBoxPartToDoc(mcdDoc, 'MealTrayMat', [0.41, 0.004, 0.27], [0, 0.024, 0], '#fffbeb', 0.8);
  const burger = await bakeAndTransformDoc(await io.read(path.join(FOOD_KIT_DIR, 'burger-double.glb')), {
    maxDim: 0.17,
    offset: [-0.09, 0.026, 0.03],
  });
  const fries = await bakeAndTransformDoc(await io.read(path.join(FOOD_KIT_DIR, 'fries.glb')), {
    maxDim: 0.16,
    rotateY: 0.2,
    offset: [0.09, 0.026, 0.04],
  });
  const soda = await bakeAndTransformDoc(await io.read(path.join(FOOD_KIT_DIR, 'soda-glass.glb')), {
    maxDim: 0.19,
    offset: [0.11, 0.026, -0.07],
  });
  for (const extra of [burger, fries, soda]) {
    await mergeDocuments(mcdDoc, extra);
  }
  await writeDraco(io, mcdDoc, 'dining_mcd_meal.glb');
}

const KENNEY_JOBS = [
  // 9 Core Ingredients (shared across Kitchen & Market)
  { out: 'food_domates.glb', dir: FOOD_KIT_DIR, src: 'tomato.glb', maxDim: 0.24 },
  { out: 'food_biber.glb', dir: FOOD_KIT_DIR, src: 'paprika.glb', maxDim: 0.24 },
  { out: 'food_yumurta.glb', dir: FOOD_KIT_DIR, src: 'egg.glb', maxDim: 0.19 },
  { out: 'food_mantar.glb', dir: FOOD_KIT_DIR, src: 'mushroom.glb', maxDim: 0.22 },
  { out: 'food_makarna.glb', dir: FOOD_KIT_DIR, src: 'bag-flat.glb', maxDim: 0.28 },
  { out: 'food_krema.glb', dir: FOOD_KIT_DIR, src: 'carton-small.glb', maxDim: 0.24 },
  { out: 'food_cilek.glb', dir: FOOD_KIT_DIR, src: 'strawberry.glb', maxDim: 0.21 },
  { out: 'food_un.glb', dir: FOOD_KIT_DIR, src: 'bag.glb', maxDim: 0.28 },
  { out: 'food_sut.glb', dir: FOOD_KIT_DIR, src: 'carton.glb', maxDim: 0.30 },

  // 3 Cooked Dishes (Restaurant & Orders)
  { out: 'dish_pankek.glb', dir: FOOD_KIT_DIR, src: 'pancakes.glb', maxDim: 0.34 },
  { out: 'dish_menemen.glb', dir: FOOD_KIT_DIR, src: 'pan-stew.glb', maxDim: 0.36 },
  { out: 'dish_mantarli_makarna.glb', dir: FOOD_KIT_DIR, src: 'bowl-soup.glb', maxDim: 0.32 },

  // 13 New Kitchen & Market CC0 Accent Props
  { out: 'prop_frying_pan.glb', dir: FOOD_KIT_DIR, src: 'frying-pan.glb', maxDim: 0.46 },
  { out: 'prop_pot_stew.glb', dir: FOOD_KIT_DIR, src: 'pot-stew.glb', maxDim: 0.36 },
  {
    out: 'prop_coffee_machine.glb',
    dir: FURN_KIT_DIR,
    src: 'kitchenCoffeeMachine.glb',
    maxDim: 0.38,
    palette: { metal: '#475569', wood: '#e2e8f0', glass: '#7dd3fc' },
  },
  {
    out: 'prop_blender.glb',
    dir: FURN_KIT_DIR,
    src: 'kitchenBlender.glb',
    maxDim: 0.40,
    palette: { metal: '#e2e8f0', glass: '#bae6fd' },
  },
  { out: 'prop_apple.glb', dir: FOOD_KIT_DIR, src: 'apple.glb', maxDim: 0.20 },
  { out: 'prop_orange.glb', dir: FOOD_KIT_DIR, src: 'orange.glb', maxDim: 0.20 },
  { out: 'prop_banana.glb', dir: FOOD_KIT_DIR, src: 'banana.glb', maxDim: 0.26 },
  { out: 'prop_carrot.glb', dir: FOOD_KIT_DIR, src: 'carrot.glb', maxDim: 0.26 },
  { out: 'prop_broccoli.glb', dir: FOOD_KIT_DIR, src: 'broccoli.glb', maxDim: 0.22 },
  { out: 'prop_cheese.glb', dir: FOOD_KIT_DIR, src: 'cheese.glb', maxDim: 0.24 },
  { out: 'prop_bread.glb', dir: FOOD_KIT_DIR, src: 'loaf-baguette.glb', maxDim: 0.34 },
  { out: 'prop_bottle_oil.glb', dir: FOOD_KIT_DIR, src: 'bottle-oil.glb', maxDim: 0.28 },
  { out: 'prop_honey.glb', dir: FOOD_KIT_DIR, src: 'honey.glb', maxDim: 0.22 },

  // Restaurant & Enterable Mall Shop CC0 Props
  { out: 'restaurant_stool.glb', dir: FURN_KIT_DIR, src: 'stoolBar.glb', targetHeight: 0.72 },
  { out: 'prop_laptop.glb', dir: FURN_KIT_DIR, src: 'laptop.glb', maxDim: 0.42 },
  { out: 'prop_speaker.glb', dir: FURN_KIT_DIR, src: 'speaker.glb', targetHeight: 0.85 },
  { out: 'prop_tv_retro.glb', dir: FURN_KIT_DIR, src: 'televisionVintage.glb', maxDim: 0.48 },
  { out: 'prop_plant_small_1.glb', dir: FURN_KIT_DIR, src: 'plantSmall1.glb', targetHeight: 0.42 },
  { out: 'prop_plant_small_2.glb', dir: FURN_KIT_DIR, src: 'plantSmall2.glb', targetHeight: 0.44 },
  { out: 'prop_plant_small_3.glb', dir: FURN_KIT_DIR, src: 'plantSmall3.glb', targetHeight: 0.46 },
  { out: 'prop_potted_plant.glb', dir: FURN_KIT_DIR, src: 'pottedPlant.glb', targetHeight: 0.92 },
  { out: 'prop_lounge_chair.glb', dir: FURN_KIT_DIR, src: 'loungeChair.glb', targetHeight: 0.82 },
  { out: 'prop_bench_cushion.glb', dir: FURN_KIT_DIR, src: 'benchCushion.glb', targetWidth: 1.25 },
  { out: 'prop_rug_round.glb', dir: FURN_KIT_DIR, src: 'rugRound.glb', targetWidth: 2.2 },
  { out: 'prop_display_table.glb', dir: FURN_KIT_DIR, src: 'table.glb', targetDims: [1.35, 0.76, 0.78] },
  { out: 'prop_low_shelf.glb', dir: FURN_KIT_DIR, src: 'bookcaseOpenLow.glb', targetDims: [1.3, 0.92, 0.48] },

  // Dining Food Models (Cafe, KFC, McDonald's)
  { out: 'dining_fries.glb', dir: FOOD_KIT_DIR, src: 'fries.glb', maxDim: 0.24 },
  { out: 'dining_soda_cup.glb', dir: FOOD_KIT_DIR, src: 'soda-glass.glb', maxDim: 0.24 },
  { out: 'dining_croissant.glb', dir: FOOD_KIT_DIR, src: 'croissant.glb', maxDim: 0.22 },
  { out: 'dining_sundae.glb', dir: FOOD_KIT_DIR, src: 'sundae.glb', maxDim: 0.24 },
];

async function main() {
  await ensureKenneyKitsExtracted();

  const io = new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({
      'draco3d.decoder': await draco3d.createDecoderModule(),
      'draco3d.encoder': await draco3d.createEncoderModule(),
    });

  await exportCompositeCuttingBoard(io);
  await exportMarketShelves(io);
  await exportPackedProduceCrates(io);
  await exportRestaurantModels(io);
  await exportMallFurnitureAndProducts(io);
  await exportDiningMeals(io);

  for (const job of KENNEY_JOBS) {
    const rawDoc = await io.read(path.join(job.dir, job.src));
    const doc = await bakeAndTransformDoc(rawDoc, job);
    await writeDraco(io, doc, job.out);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
