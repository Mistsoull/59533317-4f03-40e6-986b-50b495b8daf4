/**
 * Fetches CC0 Quaternius .glb buildings/props and CC0 Poly Haven 1K PBR textures,
 * bakes node world transforms into vertex buffers, scales to real-world meter units,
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

/** @type {Array<{ out: string; src: string; targetWidth?: number; maxHeight?: number; targetHeight?: number; rotateY?: number }>} */
const MODEL_JOBS = [
  // 8 Unique Street Buildings (zero duplicates)
  { out: 'ext_bldg_home.glb', src: 'buildings_pack_2/House1.glb', targetWidth: 3.6, maxHeight: 4.1 },
  { out: 'ext_bldg_bookstore.glb', src: 'buildings_pack_3/2Story_Balcony_Mat.glb', targetWidth: 2.7, maxHeight: 4.7 },
  { out: 'ext_bldg_cafe.glb', src: 'buildings_pack_3/1Story_RoundRoof_Mat.glb', targetWidth: 2.8, maxHeight: 3.3 },
  { out: 'ext_bldg_restaurant.glb', src: 'buildings_pack_3/2Story_Columns_Mat.glb', targetWidth: 3.9, maxHeight: 5.0 },
  { out: 'ext_bldg_bakery.glb', src: 'buildings_pack_3/1Story_GableRoof_Mat.glb', targetWidth: 2.7, maxHeight: 3.5 },
  { out: 'ext_bldg_market.glb', src: 'buildings_pack_3/2Story_Wide_Mat.glb', targetWidth: 4.0, maxHeight: 4.6 },
  { out: 'ext_bldg_mall.glb', src: 'buildings_pack_3/4Story_Wide_2Doors_Roof_Mat.glb', targetWidth: 6.4, maxHeight: 7.8 },
  { out: 'ext_bldg_pharmacy.glb', src: 'buildings_pack_3/1Story_Sign_Mat.glb', targetWidth: 2.4, maxHeight: 3.0 },

  // 2 End-Cap Neighborhood Buildings
  { out: 'ext_bldg_end_house.glb', src: 'buildings_pack_2/House2.glb', targetWidth: 3.6, maxHeight: 4.1 },
  { out: 'ext_bldg_end_apt.glb', src: 'buildings_pack_3/3Story_Balcony_Mat.glb', targetWidth: 3.4, maxHeight: 5.8 },

  // 6 Real CC0 Street & Nature Props
  { out: 'ext_prop_tree_common.glb', src: 'nature_pack/CommonTree_1.glb', targetHeight: 3.5 },
  { out: 'ext_prop_tree_birch.glb', src: 'nature_pack/BirchTree_1.glb', targetHeight: 3.9 },
  { out: 'ext_prop_bush.glb', src: 'nature_pack/BushBerries_1.glb', targetHeight: 0.78 },
  { out: 'ext_prop_flowers.glb', src: 'nature_pack/Flowers.glb', targetHeight: 0.38 },
  { out: 'ext_prop_streetlight.glb', src: 'street_pack/Streetlight_Single.glb', targetHeight: 3.5 },
  { out: 'ext_prop_traffic_light.glb', src: 'street_pack/TrafficLight.glb', targetHeight: 3.6 },
];

const TEXTURE_JOBS = [
  { polyId: 'asphalt_02', maps: [['Diffuse', 'asphalt_diff.jpg'], ['nor_gl', 'asphalt_nor.jpg'], ['Rough', 'asphalt_rough.jpg']] },
  { polyId: 'pavement_02', maps: [['Diffuse', 'pavement_diff.jpg'], ['nor_gl', 'pavement_nor.jpg'], ['Rough', 'pavement_rough.jpg']] },
  { polyId: 'aerial_grass_rock', maps: [['Diffuse', 'grass_diff.jpg'], ['nor_gl', 'grass_nor.jpg']] },
];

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

  // If any mesh is instanced by multiple nodes, clone it so each node bakes independently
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

  // Bake each node's world transform directly into its mesh attributes, then clear node TRS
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

  // Measure baked bounds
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

  // Re-measure final baked bounds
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
      const url = data?.[mapKey]?.['1k']?.jpg?.url;
      if (!url) throw new Error(`Missing 1k jpg URL for ${texJob.polyId}.${mapKey}`);
      const imgRes = await fetch(url);
      if (!imgRes.ok) throw new Error(`Failed texture download ${url}: ${imgRes.status}`);
      const buf = Buffer.from(await imgRes.arrayBuffer());
      const outPath = path.join(TEXTURES_DIR, outName);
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
