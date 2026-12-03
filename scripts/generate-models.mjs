/**
 * Generates stylized, recognizable low-poly Draco-compressed .glb assets into public/models/:
 *  - 4 SkinnedMesh characters: char_cat.glb (Kedi), char_dog.glb (Köpek),
 *    char_bubu.glb (Bubu), char_dudu.glb (Dudu) — each with Idle, Walk, Interact clips
 *  - 3 Kitchen stations: station_fridge.glb, station_cutting_board.glb, station_stove.glb
 *  - 9 Distinct sculpted 3D food items: food_*.glb (used in Kitchen & 3D Market!)
 *  - 3 Walkable 3D Market stalls: market_produce.glb, market_dairy.glb, market_pantry.glb
 *
 * Strictly enforces: 1 unit = 1 meter, pivot bottom-center y = 0, Draco compression, < 15 MB total.
 */
import fs from 'node:fs';
import path from 'node:path';
import { Document, NodeIO } from '@gltf-transform/core';
import { KHRDracoMeshCompression } from '@gltf-transform/extensions';
import draco3d from 'draco3dgltf';

const MODELS_DIR = path.resolve('public/models');
fs.mkdirSync(MODELS_DIR, { recursive: true });

// Remove legacy chef_p1/p2 files if present so check-assets stays clean
for (const oldFile of ['chef_p1.glb', 'chef_p2.glb']) {
  const p = path.join(MODELS_DIR, oldFile);
  if (fs.existsSync(p)) fs.unlinkSync(p);
}

function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [
    Math.pow(((n >> 16) & 255) / 255, 2.2),
    Math.pow(((n >> 8) & 255) / 255, 2.2),
    Math.pow((n & 255) / 255, 2.2),
    1.0,
  ];
}

function eulerQuat(rx, ry, rz) {
  const cx = Math.cos(rx * 0.5);
  const sx = Math.sin(rx * 0.5);
  const cy = Math.cos(ry * 0.5);
  const sy = Math.sin(ry * 0.5);
  const cz = Math.cos(rz * 0.5);
  const sz = Math.sin(rz * 0.5);
  return [
    sx * cy * cz - cx * sy * sz,
    cx * sy * cz + sx * cy * sz,
    cx * cy * sz - sx * sy * cz,
    cx * cy * cz + sx * sy * sz,
  ];
}

function transformGeom(geom, rx = 0, ry = 0, rz = 0, tx = 0, ty = 0, tz = 0) {
  const cX = Math.cos(rx), sX = Math.sin(rx);
  const cY = Math.cos(ry), sY = Math.sin(ry);
  const cZ = Math.cos(rz), sZ = Math.sin(rz);

  const rotVec = (x, y, z) => {
    // Z -> X -> Y rotation
    const x1 = x * cZ - y * sZ;
    const y1 = x * sZ + y * cZ;
    const z1 = z;
    const x2 = x1;
    const y2 = y1 * cX - z1 * sX;
    const z2 = y1 * sX + z1 * cX;
    return [
      x2 * cY + z2 * sY,
      y2,
      -x2 * sY + z2 * cY,
    ];
  };

  for (let i = 0; i < geom.positions.length; i += 3) {
    const [px, py, pz] = rotVec(geom.positions[i], geom.positions[i + 1], geom.positions[i + 2]);
    geom.positions[i] = px + tx;
    geom.positions[i + 1] = py + ty;
    geom.positions[i + 2] = pz + tz;
    const [nx, ny, nz] = rotVec(geom.normals[i], geom.normals[i + 1], geom.normals[i + 2]);
    const len = Math.hypot(nx, ny, nz) || 1;
    geom.normals[i] = nx / len;
    geom.normals[i + 1] = ny / len;
    geom.normals[i + 2] = nz / len;
  }
  return geom;
}

function buildBox(sx, sy, sz, cx, cy, cz, jointIndex = null) {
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
  const joints = [];
  const weights = [];

  let base = 0;
  for (const face of faces) {
    for (const [vx, vy, vz] of face.v) {
      positions.push(vx + cx, vy + cy, vz + cz);
      normals.push(face.n[0], face.n[1], face.n[2]);
      if (jointIndex !== null) {
        joints.push(jointIndex, 0, 0, 0);
        weights.push(1, 0, 0, 0);
      }
    }
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
    base += 4;
  }

  return { positions, normals, indices, joints, weights };
}

function buildEllipsoid(rx, ry, rz, latSegs, lonSegs, cx, cy, cz, jointIndex = null) {
  const positions = [];
  const normals = [];
  const indices = [];
  const joints = [];
  const weights = [];

  for (let lat = 0; lat <= latSegs; lat += 1) {
    const theta = (lat / latSegs) * Math.PI;
    const sinT = Math.sin(theta);
    const cosT = Math.cos(theta);
    for (let lon = 0; lon <= lonSegs; lon += 1) {
      const phi = (lon / lonSegs) * Math.PI * 2;
      const sinP = Math.sin(phi);
      const cosP = Math.cos(phi);

      const ux = sinT * cosP;
      const uy = cosT;
      const uz = sinT * sinP;

      positions.push(ux * rx + cx, uy * ry + cy, uz * rz + cz);
      const nx = ux / (rx || 1);
      const ny = uy / (ry || 1);
      const nz = uz / (rz || 1);
      const len = Math.hypot(nx, ny, nz) || 1;
      normals.push(nx / len, ny / len, nz / len);

      if (jointIndex !== null) {
        joints.push(jointIndex, 0, 0, 0);
        weights.push(1, 0, 0, 0);
      }
    }
  }

  const ring = lonSegs + 1;
  for (let lat = 0; lat < latSegs; lat += 1) {
    for (let lon = 0; lon < lonSegs; lon += 1) {
      const a = lat * ring + lon;
      const b = a + ring;
      indices.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }

  return { positions, normals, indices, joints, weights };
}

function buildCylinder(rTop, rBot, height, segments, cx, cy, cz, jointIndex = null) {
  const positions = [];
  const normals = [];
  const indices = [];
  const joints = [];
  const weights = [];
  const hy = height / 2;

  const pushVert = (x, y, z, nx, ny, nz) => {
    positions.push(x + cx, y + cy, z + cz);
    normals.push(nx, ny, nz);
    if (jointIndex !== null) {
      joints.push(jointIndex, 0, 0, 0);
      weights.push(1, 0, 0, 0);
    }
  };

  const slope = (rBot - rTop) / (height || 1);
  for (let i = 0; i <= segments; i += 1) {
    const a = (i / segments) * Math.PI * 2;
    const cos = Math.cos(a);
    const sin = Math.sin(a);
    const len = Math.hypot(cos, slope, sin) || 1;
    pushVert(cos * rBot, -hy, sin * rBot, cos / len, slope / len, sin / len);
    pushVert(cos * rTop, hy, sin * rTop, cos / len, slope / len, sin / len);
  }
  for (let i = 0; i < segments; i += 1) {
    const b = i * 2;
    indices.push(b, b + 1, b + 3, b, b + 3, b + 2);
  }

  if (rTop > 0.001) {
    const topCenter = positions.length / 3;
    pushVert(0, hy, 0, 0, 1, 0);
    const topRing = positions.length / 3;
    for (let i = 0; i <= segments; i += 1) {
      const a = (i / segments) * Math.PI * 2;
      pushVert(Math.cos(a) * rTop, hy, Math.sin(a) * rTop, 0, 1, 0);
    }
    for (let i = 0; i < segments; i += 1) {
      indices.push(topCenter, topRing + i + 1, topRing + i);
    }
  }

  if (rBot > 0.001) {
    const botCenter = positions.length / 3;
    pushVert(0, -hy, 0, 0, -1, 0);
    const botRing = positions.length / 3;
    for (let i = 0; i <= segments; i += 1) {
      const a = (i / segments) * Math.PI * 2;
      pushVert(Math.cos(a) * rBot, -hy, Math.sin(a) * rBot, 0, -1, 0);
    }
    for (let i = 0; i < segments; i += 1) {
      indices.push(botCenter, botRing + i, botRing + i + 1);
    }
  }

  return { positions, normals, indices, joints, weights };
}

function buildCone(radius, height, segments, cx, cy, cz, jointIndex = null) {
  return buildCylinder(0.002, radius, height, segments, cx, cy, cz, jointIndex);
}

function mergeGeoms(geoms) {
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];
  const joints = [];
  const weights = [];
  let offset = 0;

  const hasUvs = geoms.some((g) => g.uvs && g.uvs.length > 0);

  for (const g of geoms) {
    const vertCount = g.positions.length / 3;
    for (let i = 0; i < g.positions.length; i += 1) positions.push(g.positions[i]);
    for (let i = 0; i < g.normals.length; i += 1) normals.push(g.normals[i]);
    if (hasUvs) {
      if (g.uvs && g.uvs.length === vertCount * 2) {
        for (let i = 0; i < g.uvs.length; i += 1) uvs.push(g.uvs[i]);
      } else {
        for (let i = 0; i < vertCount; i += 1) uvs.push(0, 0);
      }
    }
    for (let i = 0; i < g.joints.length; i += 1) joints.push(g.joints[i]);
    for (let i = 0; i < g.weights.length; i += 1) weights.push(g.weights[i]);
    for (let i = 0; i < g.indices.length; i += 1) indices.push(g.indices[i] + offset);
    offset += vertCount;
  }

  return { positions, normals, uvs, indices, joints, weights };
}

function sampleTorsoProfile(v, rCollar, rTop, rMid, rBot) {
  if (v <= 0.16) {
    const t = v / 0.16;
    const s = t * t * (3 - 2 * t);
    return rCollar + (rTop - rCollar) * s;
  }
  if (v <= 0.55) {
    const t = (v - 0.16) / 0.39;
    const s = t * t * (3 - 2 * t);
    return rTop + (rMid - rTop) * s;
  }
  const t = (v - 0.55) / 0.45;
  const s = t * t * (3 - 2 * t);
  return rMid + (rBot - rMid) * s;
}

/**
 * Builds a seamless 360-degree crew-neck T-shirt torso mesh that hugs the character body
 * with cylindrical UVs (u=0.5 centered on front +Z chest) and zero floating bib panels.
 */
function buildFittedTshirtTorso({
  rxCollar,
  rxTop,
  rxMid,
  rxBot,
  rzCollar,
  rzTop,
  rzMid,
  rzBot,
  yTop,
  yBot,
  segs = 20,
  rings = 10,
  jointIndex = 1,
}) {
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];
  const joints = [];
  const weights = [];

  const ringCount = rings + 1;
  const colCount = segs + 1;

  for (let row = 0; row <= rings; row += 1) {
    const v = row / rings;
    const y = yTop - v * (yTop - yBot);
    const rx = sampleTorsoProfile(v, rxCollar, rxTop, rxMid, rxBot);
    const rz = sampleTorsoProfile(v, rzCollar, rzTop, rzMid, rzBot);

    const vPrev = Math.max(0, v - 0.02);
    const vNext = Math.min(1, v + 0.02);
    const drx = (sampleTorsoProfile(vNext, rxCollar, rxTop, rxMid, rxBot) - sampleTorsoProfile(vPrev, rxCollar, rxTop, rxMid, rxBot)) / ((vNext - vPrev) * (yTop - yBot));
    const drz = (sampleTorsoProfile(vNext, rzCollar, rzTop, rzMid, rzBot) - sampleTorsoProfile(vPrev, rzCollar, rzTop, rzMid, rzBot)) / ((vNext - vPrev) * (yTop - yBot));
    const slope = (drx + drz) * 0.5;

    for (let col = 0; col <= segs; col += 1) {
      const u = col / segs;
      const theta = -Math.PI + u * Math.PI * 2;
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);
      positions.push(sinT * rx, y, cosT * rz);

      const nx = sinT / Math.max(0.05, rx);
      const nz = cosT / Math.max(0.05, rz);
      const ny = slope;
      const nLen = Math.hypot(nx, ny, nz) || 1;
      normals.push(nx / nLen, ny / nLen, nz / nLen);
      uvs.push(u, v);

      if (jointIndex !== null) {
        joints.push(jointIndex, 0, 0, 0);
        weights.push(1, 0, 0, 0);
      }
    }
  }

  for (let row = 0; row < rings; row += 1) {
    for (let col = 0; col < segs; col += 1) {
      const a = row * colCount + col;
      const b = a + colCount;
      const c = a + 1;
      const d = b + 1;
      indices.push(a, b, d, a, d, c);
    }
  }

  // Close top neckline & bottom waist hem cleanly so shirt has zero hollow interior gaps
  const topCenter = positions.length / 3;
  positions.push(0, yTop, 0);
  normals.push(0, 1, 0);
  uvs.push(0.5, 0);
  if (jointIndex !== null) {
    joints.push(jointIndex, 0, 0, 0);
    weights.push(1, 0, 0, 0);
  }
  for (let col = 0; col < segs; col += 1) {
    indices.push(topCenter, col, col + 1);
  }

  const botRowStart = rings * colCount;
  const botCenter = positions.length / 3;
  positions.push(0, yBot, 0);
  normals.push(0, -1, 0);
  uvs.push(0.5, 1);
  if (jointIndex !== null) {
    joints.push(jointIndex, 0, 0, 0);
    weights.push(1, 0, 0, 0);
  }
  for (let col = 0; col < segs; col += 1) {
    indices.push(botCenter, botRowStart + col + 1, botRowStart + col);
  }

  return { positions, normals, uvs, indices, joints, weights };
}

function buildFittedTshirtSleevesAndCollar({
  collarRx,
  collarRz,
  yTop,
  shoulderX,
  shoulderY,
  shoulderZ,
  sleeveRadius,
  sleeveLength,
}) {
  const collarRing = buildCylinder(collarRx * 1.02, collarRx * 1.1, 0.036, 16, 0, yTop + 0.004, 0, 1);
  // Subtle elliptical scale on collar ring Z if rz differs from rx
  if (Math.abs(collarRz - collarRx) > 0.005) {
    const zRatio = collarRz / Math.max(0.05, collarRx);
    for (let i = 2; i < collarRing.positions.length; i += 3) {
      collarRing.positions[i] *= zRatio;
    }
  }
  const leftSleeve = mergeGeoms([
    buildEllipsoid(sleeveRadius * 1.05, sleeveRadius * 0.95, sleeveRadius * 1.02, 8, 10, -shoulderX, shoulderY, shoulderZ, 3),
    transformGeom(
      buildCylinder(sleeveRadius * 0.92, sleeveRadius * 1.06, sleeveLength, 12, 0, 0, 0, 3),
      0,
      0,
      -0.28,
      -shoulderX - 0.015,
      shoulderY - sleeveLength * 0.35,
      shoulderZ,
    ),
  ]);
  const rightSleeve = mergeGeoms([
    buildEllipsoid(sleeveRadius * 1.05, sleeveRadius * 0.95, sleeveRadius * 1.02, 8, 10, shoulderX, shoulderY, shoulderZ, 4),
    transformGeom(
      buildCylinder(sleeveRadius * 0.92, sleeveRadius * 1.06, sleeveLength, 12, 0, 0, 0, 4),
      0,
      0,
      0.28,
      shoulderX + 0.015,
      shoulderY - sleeveLength * 0.35,
      shoulderZ,
    ),
  ]);
  return mergeGeoms([collarRing, leftSleeve, rightSleeve]);
}

function addPrimitive(doc, buffer, mesh, geom, material) {
  const prim = doc
    .createPrimitive()
    .setMaterial(material)
    .setAttribute(
      'POSITION',
      doc.createAccessor().setType('VEC3').setArray(new Float32Array(geom.positions)).setBuffer(buffer),
    )
    .setAttribute(
      'NORMAL',
      doc.createAccessor().setType('VEC3').setArray(new Float32Array(geom.normals)).setBuffer(buffer),
    )
    .setIndices(
      doc.createAccessor().setType('SCALAR').setArray(new Uint16Array(geom.indices)).setBuffer(buffer),
    );

  if (geom.uvs && geom.uvs.length > 0) {
    prim.setAttribute(
      'TEXCOORD_0',
      doc.createAccessor().setType('VEC2').setArray(new Float32Array(geom.uvs)).setBuffer(buffer),
    );
  }

  if (geom.joints.length > 0) {
    prim
      .setAttribute(
        'JOINTS_0',
        doc.createAccessor().setType('VEC4').setArray(new Uint8Array(geom.joints)).setBuffer(buffer),
      )
      .setAttribute(
        'WEIGHTS_0',
        doc.createAccessor().setType('VEC4').setArray(new Float32Array(geom.weights)).setBuffer(buffer),
      );
  }
  mesh.addPrimitive(prim);
}

function createMat(doc, name, hex, roughness = 0.65, metallic = 0.04) {
  return doc
    .createMaterial(name)
    .setBaseColorFactor(hexToRgb(hex))
    .setRoughnessFactor(roughness)
    .setMetallicFactor(metallic);
}

/* ============================================================================
 * 1. FOUR RIGGED CHARACTERS: Kedi (cat), Köpek (dog), Bubu (bubu), Dudu (dudu)
 * Skeleton joints:
 *  0: Root   [0, 0, 0]
 *  1: Spine  [0, 0.36, 0]
 *  2: Head   [0, 0.44, 0] (world y = 0.80)
 *  3: ArmL   [-0.26, 0.30, 0] (world y = 0.66)
 *  4: ArmR   [0.26, 0.30, 0]  (world y = 0.66)
 *  5: LegL   [-0.12, 0.28, 0] (world y = 0.28)
 *  6: LegR   [0.12, 0.28, 0]  (world y = 0.28)
 *  7: Tail   [0, 0.04, -0.22] (world y = 0.40, z = -0.22)
 * ============================================================================ */
function buildRiggedCharacter(kind) {
  const doc = new Document();
  const buffer = doc.createBuffer();
  const scene = doc.createScene('Scene');

  const rootJoint = doc.createNode('Root').setTranslation([0, 0, 0]);
  const spineJoint = doc.createNode('Spine').setTranslation([0, 0.36, 0]);
  const headJoint = doc.createNode('Head').setTranslation([0, 0.44, 0]);
  const armLJoint = doc.createNode('ArmL').setTranslation([-0.26, 0.3, 0]);
  const armRJoint = doc.createNode('ArmR').setTranslation([0.26, 0.3, 0]);
  const legLJoint = doc.createNode('LegL').setTranslation([-0.12, 0.28, 0]);
  const legRJoint = doc.createNode('LegR').setTranslation([0.12, 0.28, 0]);
  const tailJoint = doc.createNode('Tail').setTranslation([0, 0.04, -0.22]);

  rootJoint.addChild(spineJoint);
  rootJoint.addChild(legLJoint);
  rootJoint.addChild(legRJoint);
  spineJoint.addChild(headJoint);
  spineJoint.addChild(armLJoint);
  spineJoint.addChild(armRJoint);
  spineJoint.addChild(tailJoint);

  const worldPos = [
    [0, 0, 0],
    [0, 0.36, 0],
    [0, 0.8, 0],
    [-0.26, 0.66, 0],
    [0.26, 0.66, 0],
    [-0.12, 0.28, 0],
    [0.12, 0.28, 0],
    [0, 0.4, -0.22],
  ];
  const ibmArray = new Float32Array(worldPos.length * 16);
  worldPos.forEach(([wx, wy, wz], idx) => {
    const o = idx * 16;
    ibmArray[o + 0] = 1;
    ibmArray[o + 5] = 1;
    ibmArray[o + 10] = 1;
    ibmArray[o + 12] = -wx;
    ibmArray[o + 13] = -wy;
    ibmArray[o + 14] = -wz;
    ibmArray[o + 15] = 1;
  });

  const skin = doc
    .createSkin('CharacterSkin')
    .setSkeleton(rootJoint)
    .addJoint(rootJoint)
    .addJoint(spineJoint)
    .addJoint(headJoint)
    .addJoint(armLJoint)
    .addJoint(armRJoint)
    .addJoint(legLJoint)
    .addJoint(legRJoint)
    .addJoint(tailJoint)
    .setInverseBindMatrices(
      doc.createAccessor().setType('MAT4').setArray(ibmArray).setBuffer(buffer),
    );

  const mesh = doc.createMesh(`Char_${kind}`);

  const eyeMat = createMat(doc, 'Eye', '#231f20', 0.18, 0.15);
  const blushMat = createMat(doc, 'Blush', '#ff9ebb', 0.75, 0.02);
  const whiteMat = createMat(doc, 'White', '#ffffff', 0.65, 0.02);

  if (kind === 'cat') {
    // KEDİ — Warm ginger tabby cat with pointed ears, whiskers, upright curved tail, coral apron
    const furMat = createMat(doc, 'CatFur', '#f4a261', 0.72, 0.02);
    const stripeMat = createMat(doc, 'CatStripe', '#c96a2b', 0.75, 0.02);
    const creamMat = createMat(doc, 'CatCream', '#fff6ea', 0.72, 0.02);
    const pinkMat = createMat(doc, 'CatPink', '#f497a9', 0.6, 0.02);
    const apronMat = createMat(doc, 'CatApron', '#e07a5f', 0.62, 0.03);

    // Legs & paws resting strictly at y = 0.00
    addPrimitive(doc, buffer, mesh, mergeGeoms([
      buildEllipsoid(0.085, 0.14, 0.095, 8, 10, -0.11, 0.14, 0.01, 5),
      buildEllipsoid(0.085, 0.14, 0.095, 8, 10, 0.11, 0.14, 0.01, 6),
    ]), furMat);
    addPrimitive(doc, buffer, mesh, mergeGeoms([
      buildEllipsoid(0.075, 0.05, 0.09, 6, 8, -0.11, 0.05, 0.05, 5),
      buildEllipsoid(0.075, 0.05, 0.09, 6, 8, 0.11, 0.05, 0.05, 6),
    ]), creamMat);

    // Chubby body, head, arms, pointed ears, curved tail
    addPrimitive(doc, buffer, mesh, mergeGeoms([
      buildEllipsoid(0.24, 0.28, 0.21, 10, 12, 0, 0.52, 0, 1),
      buildEllipsoid(0.26, 0.23, 0.24, 10, 14, 0, 0.96, 0.01, 2),
      // Arms
      buildEllipsoid(0.075, 0.16, 0.075, 8, 10, -0.26, 0.56, 0.02, 3),
      buildEllipsoid(0.075, 0.16, 0.075, 8, 10, 0.26, 0.56, 0.02, 4),
      // Pointed Cat Ears
      transformGeom(buildCone(0.09, 0.18, 8, 0, 0, 0, 2), 0, 0, 0.28, -0.16, 1.2, 0),
      transformGeom(buildCone(0.09, 0.18, 8, 0, 0, 0, 2), 0, 0, -0.28, 0.16, 1.2, 0),
      // Cute curved upright cat tail
      transformGeom(buildCylinder(0.04, 0.05, 0.34, 8, 0, 0, 0, 7), -0.65, 0, 0, 0, 0.52, -0.32),
      buildEllipsoid(0.05, 0.05, 0.05, 6, 8, 0, 0.67, -0.42, 7),
    ]), furMat);

    // Tabby stripes on forehead & tail tip
    addPrimitive(doc, buffer, mesh, mergeGeoms([
      buildBox(0.03, 0.09, 0.04, 0, 1.11, 0.2, 2),
      buildBox(0.025, 0.07, 0.04, -0.06, 1.1, 0.19, 2),
      buildBox(0.025, 0.07, 0.04, 0.06, 1.1, 0.19, 2),
    ]), stripeMat);

    // Cream belly tucked cleanly below shirt & muzzle
    addPrimitive(doc, buffer, mesh, mergeGeoms([
      buildEllipsoid(0.14, 0.12, 0.08, 8, 10, 0, 0.36, 0.11, 1),
      buildEllipsoid(0.11, 0.07, 0.07, 8, 10, 0, 0.9, 0.21, 2),
    ]), creamMat);

    // Pink inner ears & tiny nose
    addPrimitive(doc, buffer, mesh, mergeGeoms([
      transformGeom(buildCone(0.048, 0.11, 6, 0, 0, 0, 2), 0.1, 0, 0.28, -0.155, 1.19, 0.045),
      transformGeom(buildCone(0.048, 0.11, 6, 0, 0, 0, 2), 0.1, 0, -0.28, 0.155, 1.19, 0.045),
      buildEllipsoid(0.032, 0.024, 0.024, 6, 8, 0, 0.93, 0.26, 2),
    ]), pinkMat);

    // Eyes & Whiskers & Blush
    addPrimitive(doc, buffer, mesh, mergeGeoms([
      buildEllipsoid(0.036, 0.042, 0.028, 8, 8, -0.095, 0.98, 0.215, 2),
      buildEllipsoid(0.036, 0.042, 0.028, 8, 8, 0.095, 0.98, 0.215, 2),
      // Whiskers
      buildBox(0.12, 0.01, 0.01, -0.22, 0.91, 0.18, 2),
      buildBox(0.12, 0.01, 0.01, -0.22, 0.88, 0.18, 2),
      buildBox(0.12, 0.01, 0.01, 0.22, 0.91, 0.18, 2),
      buildBox(0.12, 0.01, 0.01, 0.22, 0.88, 0.18, 2),
    ]), eyeMat);

    addPrimitive(doc, buffer, mesh, mergeGeoms([
      buildEllipsoid(0.04, 0.024, 0.02, 6, 8, -0.15, 0.92, 0.2, 2),
      buildEllipsoid(0.04, 0.024, 0.02, 6, 8, 0.15, 0.92, 0.2, 2),
    ]), blushMat);

    // Seamless fitted 3D T-Shirt (360° torso + crew-neck collar + sleeves)
    const tshirtBase = createMat(doc, 'CharacterTshirtBase', '#fafaf9', 0.72, 0.02);
    const tshirtFront = createMat(doc, 'CharacterTshirtFront', '#fafaf9', 0.72, 0.02);
    addPrimitive(
      doc,
      buffer,
      mesh,
      buildFittedTshirtSleevesAndCollar({
        collarRx: 0.14,
        collarRz: 0.13,
        yTop: 0.695,
        shoulderX: 0.245,
        shoulderY: 0.635,
        shoulderZ: 0.015,
        sleeveRadius: 0.088,
        sleeveLength: 0.135,
      }),
      tshirtBase,
    );
    addPrimitive(
      doc,
      buffer,
      mesh,
      buildFittedTshirtTorso({
        rxCollar: 0.145,
        rxTop: 0.228,
        rxMid: 0.256,
        rxBot: 0.244,
        rzCollar: 0.135,
        rzTop: 0.205,
        rzMid: 0.228,
        rzBot: 0.214,
        yTop: 0.695,
        yBot: 0.355,
      }),
      tshirtFront,
    );
    addPrimitive(doc, buffer, mesh, mergeGeoms([
      buildCylinder(0.09, 0.08, 0.09, 10, 0, 1.22, 0, 2),
      buildEllipsoid(0.11, 0.085, 0.11, 8, 10, 0, 1.3, 0, 2),
    ]), whiteMat);
  } else if (kind === 'dog') {
    // KÖPEK — Friendly golden puppy with floppy hanging ears, protruding snout, wagging tail
    const furMat = createMat(doc, 'DogFur', '#e2a85c', 0.72, 0.02);
    const earMat = createMat(doc, 'DogEar', '#a96a35', 0.75, 0.02);
    const creamMat = createMat(doc, 'DogCream', '#fff5e4', 0.72, 0.02);
    const apronMat = createMat(doc, 'DogApron', '#3d9970', 0.62, 0.03);
    const tongueMat = createMat(doc, 'DogTongue', '#f2789f', 0.55, 0.02);

    // Legs resting strictly at y = 0.00
    addPrimitive(doc, buffer, mesh, mergeGeoms([
      buildEllipsoid(0.088, 0.14, 0.1, 8, 10, -0.115, 0.14, 0.01, 5),
      buildEllipsoid(0.088, 0.14, 0.1, 8, 10, 0.115, 0.14, 0.01, 6),
    ]), furMat);

    // Body, Head, Arms, Tail
    addPrimitive(doc, buffer, mesh, mergeGeoms([
      buildEllipsoid(0.24, 0.28, 0.22, 10, 12, 0, 0.52, 0, 1),
      buildEllipsoid(0.25, 0.24, 0.25, 10, 14, 0, 0.96, 0.01, 2),
      buildEllipsoid(0.08, 0.16, 0.08, 8, 10, -0.26, 0.56, 0.02, 3),
      buildEllipsoid(0.08, 0.16, 0.08, 8, 10, 0.26, 0.56, 0.02, 4),
      transformGeom(buildCylinder(0.035, 0.055, 0.26, 8, 0, 0, 0, 7), -0.8, 0, 0, 0, 0.5, -0.3),
    ]), furMat);

    // Floppy Dog Ears
    addPrimitive(doc, buffer, mesh, mergeGeoms([
      transformGeom(buildEllipsoid(0.07, 0.17, 0.09, 8, 10, 0, 0, 0, 2), 0, 0, 0.22, -0.27, 0.95, 0.01),
      transformGeom(buildEllipsoid(0.07, 0.17, 0.09, 8, 10, 0, 0, 0, 2), 0, 0, -0.22, 0.27, 0.95, 0.01),
    ]), earMat);

    // Cream Snout + Belly tucked cleanly inside/under shirt
    addPrimitive(doc, buffer, mesh, mergeGeoms([
      buildEllipsoid(0.13, 0.095, 0.12, 8, 10, 0, 0.9, 0.22, 2),
      buildEllipsoid(0.14, 0.12, 0.08, 8, 10, 0, 0.36, 0.12, 1),
    ]), creamMat);

    // Happy eyes + Big Puppy Button Nose
    addPrimitive(doc, buffer, mesh, mergeGeoms([
      buildEllipsoid(0.035, 0.04, 0.028, 8, 8, -0.095, 1.0, 0.22, 2),
      buildEllipsoid(0.035, 0.04, 0.028, 8, 8, 0.095, 1.0, 0.22, 2),
      buildEllipsoid(0.05, 0.038, 0.04, 8, 8, 0, 0.94, 0.32, 2),
    ]), eyeMat);

    // Cute tiny tongue + Blush
    addPrimitive(doc, buffer, mesh, buildEllipsoid(0.032, 0.038, 0.02, 6, 8, 0, 0.83, 0.29, 2), tongueMat);
    addPrimitive(doc, buffer, mesh, mergeGeoms([
      buildEllipsoid(0.038, 0.022, 0.02, 6, 8, -0.15, 0.93, 0.2, 2),
      buildEllipsoid(0.038, 0.022, 0.02, 6, 8, 0.15, 0.93, 0.2, 2),
    ]), blushMat);

    // Seamless fitted 3D T-Shirt (360° torso + crew-neck collar + sleeves)
    const tshirtBase = createMat(doc, 'CharacterTshirtBase', '#fafaf9', 0.72, 0.02);
    const tshirtFront = createMat(doc, 'CharacterTshirtFront', '#fafaf9', 0.72, 0.02);
    addPrimitive(
      doc,
      buffer,
      mesh,
      buildFittedTshirtSleevesAndCollar({
        collarRx: 0.145,
        collarRz: 0.138,
        yTop: 0.695,
        shoulderX: 0.248,
        shoulderY: 0.635,
        shoulderZ: 0.015,
        sleeveRadius: 0.09,
        sleeveLength: 0.135,
      }),
      tshirtBase,
    );
    addPrimitive(
      doc,
      buffer,
      mesh,
      buildFittedTshirtTorso({
        rxCollar: 0.15,
        rxTop: 0.23,
        rxMid: 0.258,
        rxBot: 0.245,
        rzCollar: 0.14,
        rzTop: 0.214,
        rzMid: 0.236,
        rzBot: 0.222,
        yTop: 0.695,
        yBot: 0.355,
      }),
      tshirtFront,
    );
    addPrimitive(doc, buffer, mesh, mergeGeoms([
      buildCylinder(0.11, 0.1, 0.1, 10, 0, 1.24, 0, 2),
      buildEllipsoid(0.13, 0.095, 0.13, 8, 10, 0, 1.33, 0, 2),
    ]), whiteMat);
  } else if (kind === 'bubu') {
    // BUBU — Chubby adorable white panda bear with dark charcoal ears, eye patches, limbs & blush!
    const pandaWhite = createMat(doc, 'BubuWhite', '#fffbf7', 0.72, 0.02);
    const pandaDark = createMat(doc, 'BubuDark', '#2e2b30', 0.72, 0.03);
    const apronMat = createMat(doc, 'BubuApron', '#f28482', 0.62, 0.03);

    // Stubby dark legs resting at y = 0.00
    addPrimitive(doc, buffer, mesh, mergeGeoms([
      buildEllipsoid(0.1, 0.13, 0.105, 8, 10, -0.12, 0.13, 0.01, 5),
      buildEllipsoid(0.1, 0.13, 0.105, 8, 10, 0.12, 0.13, 0.01, 6),
      // Dark stubby panda arms
      buildEllipsoid(0.09, 0.155, 0.09, 8, 10, -0.28, 0.54, 0.03, 3),
      buildEllipsoid(0.09, 0.155, 0.09, 8, 10, 0.28, 0.54, 0.03, 4),
      // Round panda ears
      buildEllipsoid(0.095, 0.095, 0.065, 8, 10, -0.22, 1.18, 0, 2),
      buildEllipsoid(0.095, 0.095, 0.065, 8, 10, 0.22, 1.18, 0, 2),
      // Dark eye patches
      transformGeom(buildEllipsoid(0.072, 0.056, 0.03, 8, 10, 0, 0, 0, 2), 0, 0, 0.25, -0.1, 0.99, 0.245),
      transformGeom(buildEllipsoid(0.072, 0.056, 0.03, 8, 10, 0, 0, 0, 2), 0, 0, -0.25, 0.1, 0.99, 0.245),
      // Nose & cute round tail
      buildEllipsoid(0.036, 0.025, 0.028, 6, 8, 0, 0.93, 0.275, 2),
      buildEllipsoid(0.075, 0.075, 0.075, 8, 8, 0, 0.36, -0.25, 7),
    ]), pandaDark);

    // Chubby round white body & oversized kawaii round head
    addPrimitive(doc, buffer, mesh, mergeGeoms([
      buildEllipsoid(0.28, 0.29, 0.25, 10, 14, 0, 0.49, 0, 1),
      buildEllipsoid(0.31, 0.27, 0.27, 12, 14, 0, 0.96, 0, 2),
    ]), pandaWhite);

    // Bright eye sparkles inside eye patches
    addPrimitive(doc, buffer, mesh, mergeGeoms([
      buildEllipsoid(0.024, 0.026, 0.018, 6, 8, -0.095, 1.0, 0.27, 2),
      buildEllipsoid(0.024, 0.026, 0.018, 6, 8, 0.095, 1.0, 0.27, 2),
    ]), whiteMat);

    // Rosy Bubu cheeks
    addPrimitive(doc, buffer, mesh, mergeGeoms([
      buildEllipsoid(0.05, 0.03, 0.022, 6, 8, -0.175, 0.91, 0.23, 2),
      buildEllipsoid(0.05, 0.03, 0.022, 6, 8, 0.175, 0.91, 0.23, 2),
    ]), blushMat);

    // Seamless fitted 3D T-Shirt (360° torso + crew-neck collar + sleeves)
    const tshirtBase = createMat(doc, 'CharacterTshirtBase', '#fafaf9', 0.72, 0.02);
    const tshirtFront = createMat(doc, 'CharacterTshirtFront', '#fafaf9', 0.72, 0.02);
    addPrimitive(
      doc,
      buffer,
      mesh,
      buildFittedTshirtSleevesAndCollar({
        collarRx: 0.165,
        collarRz: 0.155,
        yTop: 0.68,
        shoulderX: 0.278,
        shoulderY: 0.615,
        shoulderZ: 0.02,
        sleeveRadius: 0.098,
        sleeveLength: 0.13,
      }),
      tshirtBase,
    );
    addPrimitive(
      doc,
      buffer,
      mesh,
      buildFittedTshirtTorso({
        rxCollar: 0.17,
        rxTop: 0.265,
        rxMid: 0.296,
        rxBot: 0.282,
        rzCollar: 0.158,
        rzTop: 0.242,
        rzMid: 0.268,
        rzBot: 0.252,
        yTop: 0.68,
        yBot: 0.335,
      }),
      tshirtFront,
    );
  } else if (kind === 'dudu') {
    // DUDU — Chubby adorable warm brown bear with round brown ears, cream muzzle & blush!
    const bearBrown = createMat(doc, 'DuduBrown', '#a47148', 0.72, 0.02);
    const bearEar = createMat(doc, 'DuduDarkBrown', '#835330', 0.72, 0.02);
    const muzzleCream = createMat(doc, 'DuduCream', '#f5e1c8', 0.72, 0.02);
    const apronMat = createMat(doc, 'DuduApron', '#52b788', 0.62, 0.03);

    // Stubby brown legs resting at y = 0.00
    addPrimitive(doc, buffer, mesh, mergeGeoms([
      buildEllipsoid(0.1, 0.13, 0.105, 8, 10, -0.12, 0.13, 0.01, 5),
      buildEllipsoid(0.1, 0.13, 0.105, 8, 10, 0.12, 0.13, 0.01, 6),
      // Chubby round body & oversized round head
      buildEllipsoid(0.28, 0.29, 0.25, 10, 14, 0, 0.49, 0, 1),
      buildEllipsoid(0.31, 0.27, 0.27, 12, 14, 0, 0.96, 0, 2),
      // Arms & cute round bear tail
      buildEllipsoid(0.09, 0.155, 0.09, 8, 10, -0.28, 0.54, 0.03, 3),
      buildEllipsoid(0.09, 0.155, 0.09, 8, 10, 0.28, 0.54, 0.03, 4),
      buildEllipsoid(0.075, 0.075, 0.075, 8, 8, 0, 0.36, -0.25, 7),
    ]), bearBrown);

    // Round brown ears
    addPrimitive(doc, buffer, mesh, mergeGeoms([
      buildEllipsoid(0.095, 0.095, 0.065, 8, 10, -0.22, 1.18, 0, 2),
      buildEllipsoid(0.095, 0.095, 0.065, 8, 10, 0.22, 1.18, 0, 2),
    ]), bearEar);

    // Soft cream muzzle, inner ears & lower belly tucked cleanly under shirt
    addPrimitive(doc, buffer, mesh, mergeGeoms([
      buildEllipsoid(0.115, 0.08, 0.075, 8, 10, 0, 0.91, 0.24, 2),
      buildEllipsoid(0.052, 0.052, 0.03, 6, 8, -0.22, 1.18, 0.045, 2),
      buildEllipsoid(0.052, 0.052, 0.03, 6, 8, 0.22, 1.18, 0.045, 2),
      buildEllipsoid(0.15, 0.12, 0.08, 8, 10, 0, 0.35, 0.14, 1),
    ]), muzzleCream);

    // Eyes & dark bear nose
    addPrimitive(doc, buffer, mesh, mergeGeoms([
      buildEllipsoid(0.034, 0.038, 0.025, 8, 8, -0.1, 1.0, 0.245, 2),
      buildEllipsoid(0.034, 0.038, 0.025, 8, 8, 0.1, 1.0, 0.245, 2),
      buildEllipsoid(0.042, 0.03, 0.03, 6, 8, 0, 0.945, 0.3, 2),
    ]), eyeMat);

    // Rosy Dudu cheeks
    addPrimitive(doc, buffer, mesh, mergeGeoms([
      buildEllipsoid(0.05, 0.03, 0.022, 6, 8, -0.175, 0.91, 0.23, 2),
      buildEllipsoid(0.05, 0.03, 0.022, 6, 8, 0.175, 0.91, 0.23, 2),
    ]), blushMat);

    // Seamless fitted 3D T-Shirt (360° torso + crew-neck collar + sleeves)
    const duduShirtBase = createMat(doc, 'CharacterTshirtBase', '#fafaf9', 0.72, 0.02);
    const duduShirtFront = createMat(doc, 'CharacterTshirtFront', '#fafaf9', 0.72, 0.02);
    addPrimitive(
      doc,
      buffer,
      mesh,
      buildFittedTshirtSleevesAndCollar({
        collarRx: 0.165,
        collarRz: 0.155,
        yTop: 0.68,
        shoulderX: 0.278,
        shoulderY: 0.615,
        shoulderZ: 0.02,
        sleeveRadius: 0.098,
        sleeveLength: 0.13,
      }),
      duduShirtBase,
    );
    addPrimitive(
      doc,
      buffer,
      mesh,
      buildFittedTshirtTorso({
        rxCollar: 0.17,
        rxTop: 0.265,
        rxMid: 0.296,
        rxBot: 0.282,
        rzCollar: 0.158,
        rzTop: 0.242,
        rzMid: 0.268,
        rzBot: 0.252,
        yTop: 0.68,
        yBot: 0.335,
      }),
      duduShirtFront,
    );
  } else if (kind === 'chick') {
    // CİVCİV — Chubby adorable sunny-yellow chick with orange beak, wings, crest tuft & fitted T-shirt!
    const chickYellow = createMat(doc, 'ChickYellow', '#ffd43b', 0.7, 0.02);
    const chickOrange = createMat(doc, 'ChickOrange', '#f77f00', 0.58, 0.03);
    const chickShirtBase = createMat(doc, 'CharacterTshirtBase', '#fafaf9', 0.72, 0.02);
    const chickShirtFront = createMat(doc, 'CharacterTshirtFront', '#fafaf9', 0.72, 0.02);

    addPrimitive(doc, buffer, mesh, mergeGeoms([
      buildEllipsoid(0.085, 0.1, 0.11, 8, 10, -0.11, 0.1, 0.02, 5),
      buildEllipsoid(0.085, 0.1, 0.11, 8, 10, 0.11, 0.1, 0.02, 6),
      transformGeom(buildCone(0.068, 0.12, 8, 0, 0, 0, 2), Math.PI / 2, 0, 0, 0, 0.91, 0.29),
    ]), chickOrange);

    addPrimitive(doc, buffer, mesh, mergeGeoms([
      buildEllipsoid(0.26, 0.28, 0.24, 10, 14, 0, 0.48, 0, 1),
      buildEllipsoid(0.28, 0.25, 0.25, 12, 14, 0, 0.95, 0, 2),
      transformGeom(buildEllipsoid(0.075, 0.15, 0.095, 8, 10, 0, 0, 0, 3), 0, 0, 0.22, -0.29, 0.55, 0.01),
      transformGeom(buildEllipsoid(0.075, 0.15, 0.095, 8, 10, 0, 0, 0, 4), 0, 0, -0.22, 0.29, 0.55, 0.01),
      transformGeom(buildEllipsoid(0.032, 0.08, 0.032, 6, 8, 0, 0, 0, 2), 0.18, 0, 0.22, -0.025, 1.24, 0.01),
      transformGeom(buildEllipsoid(0.028, 0.07, 0.028, 6, 8, 0, 0, 0, 2), -0.1, 0, -0.26, 0.025, 1.23, -0.01),
      transformGeom(buildCone(0.065, 0.14, 6, 0, 0, 0, 7), -1.1, 0, 0, 0, 0.42, -0.28),
    ]), chickYellow);

    addPrimitive(doc, buffer, mesh, mergeGeoms([
      buildEllipsoid(0.036, 0.042, 0.024, 8, 8, -0.1, 0.99, 0.23, 2),
      buildEllipsoid(0.036, 0.042, 0.024, 8, 8, 0.1, 0.99, 0.23, 2),
    ]), eyeMat);
    addPrimitive(doc, buffer, mesh, mergeGeoms([
      buildEllipsoid(0.048, 0.028, 0.02, 6, 8, -0.165, 0.91, 0.21, 2),
      buildEllipsoid(0.048, 0.028, 0.02, 6, 8, 0.165, 0.91, 0.21, 2),
    ]), blushMat);

    addPrimitive(
      doc,
      buffer,
      mesh,
      buildFittedTshirtSleevesAndCollar({
        collarRx: 0.155,
        collarRz: 0.145,
        yTop: 0.665,
        shoulderX: 0.268,
        shoulderY: 0.605,
        shoulderZ: 0.015,
        sleeveRadius: 0.09,
        sleeveLength: 0.125,
      }),
      chickShirtBase,
    );
    addPrimitive(
      doc,
      buffer,
      mesh,
      buildFittedTshirtTorso({
        rxCollar: 0.16,
        rxTop: 0.248,
        rxMid: 0.278,
        rxBot: 0.264,
        rzCollar: 0.15,
        rzTop: 0.23,
        rzMid: 0.256,
        rzBot: 0.24,
        yTop: 0.665,
        yBot: 0.325,
      }),
      chickShirtFront,
    );
  } else if (kind === 'waiter') {
    // WAITER NPC — Charming bistro penguin/bear waiter in crisp white shirt, dark vest, burgundy bow tie & silver tray!
    const darkSuit = createMat(doc, 'WaiterSuit', '#262b36', 0.6, 0.08);
    const shirtWhite = createMat(doc, 'WaiterShirt', '#ffffff', 0.65, 0.02);
    const bowTieRed = createMat(doc, 'WaiterBow', '#c1121f', 0.5, 0.04);
    const skinCream = createMat(doc, 'WaiterFace', '#ffe5cc', 0.72, 0.02);
    const hairBrown = createMat(doc, 'WaiterHair', '#5c3d2e', 0.72, 0.02);
    const traySilver = createMat(doc, 'TraySilver', '#dce4ec', 0.22, 0.82);

    // Dark dress shoes & trousers resting strictly at y = 0.00
    addPrimitive(doc, buffer, mesh, mergeGeoms([
      buildEllipsoid(0.085, 0.14, 0.1, 8, 10, -0.11, 0.14, 0.01, 5),
      buildEllipsoid(0.085, 0.14, 0.1, 8, 10, 0.11, 0.14, 0.01, 6),
      // Tailored vest body
      buildEllipsoid(0.23, 0.28, 0.2, 10, 12, 0, 0.52, 0, 1),
    ]), darkSuit);

    // Crisp white shirt front, sleeves & waist apron
    addPrimitive(doc, buffer, mesh, mergeGeoms([
      buildEllipsoid(0.14, 0.19, 0.08, 8, 10, 0, 0.56, 0.15, 1),
      buildBox(0.26, 0.24, 0.06, 0, 0.36, 0.19, 1),
      buildEllipsoid(0.075, 0.16, 0.075, 8, 10, -0.25, 0.56, 0.02, 3),
      buildEllipsoid(0.075, 0.16, 0.075, 8, 10, 0.25, 0.56, 0.02, 4),
    ]), shirtWhite);

    // Burgundy bow tie
    addPrimitive(doc, buffer, mesh, mergeGeoms([
      buildBox(0.14, 0.055, 0.04, 0, 0.73, 0.2, 1),
      buildEllipsoid(0.032, 0.032, 0.032, 6, 8, 0, 0.73, 0.22, 1),
    ]), bowTieRed);

    // Friendly head + cute little mustache/hair + bistro cap
    addPrimitive(doc, buffer, mesh, buildEllipsoid(0.23, 0.23, 0.22, 10, 14, 0, 0.96, 0, 2), skinCream);
    addPrimitive(doc, buffer, mesh, mergeGeoms([
      buildEllipsoid(0.235, 0.12, 0.225, 10, 12, 0, 1.1, -0.02, 2),
      buildEllipsoid(0.055, 0.022, 0.022, 6, 8, -0.04, 0.89, 0.215, 2),
      buildEllipsoid(0.055, 0.022, 0.022, 6, 8, 0.04, 0.89, 0.215, 2),
    ]), hairBrown);
    addPrimitive(doc, buffer, mesh, mergeGeoms([
      buildCylinder(0.16, 0.15, 0.07, 12, 0, 1.2, 0, 2),
      buildBox(0.2, 0.025, 0.14, 0, 1.17, 0.12, 2),
    ]), darkSuit);

    // Eyes & blush
    addPrimitive(doc, buffer, mesh, mergeGeoms([
      buildEllipsoid(0.03, 0.036, 0.022, 8, 8, -0.085, 0.98, 0.205, 2),
      buildEllipsoid(0.03, 0.036, 0.022, 8, 8, 0.085, 0.98, 0.205, 2),
    ]), eyeMat);
    addPrimitive(doc, buffer, mesh, mergeGeoms([
      buildEllipsoid(0.04, 0.022, 0.02, 6, 8, -0.14, 0.92, 0.19, 2),
      buildEllipsoid(0.04, 0.022, 0.02, 6, 8, 0.14, 0.92, 0.19, 2),
    ]), blushMat);

    // Classic silver waiter tray on right hand (joint 4)
    addPrimitive(doc, buffer, mesh, buildCylinder(0.22, 0.2, 0.025, 14, 0.28, 0.67, 0.24, 4), traySilver);
  } else if (kind === 'cust_fox') {
    // CUSTOMER FOX — Cozy cinnamon fox guest with pointed ears, fluffy tail & cream scarf
    const foxOrange = createMat(doc, 'FoxOrange', '#e76f51', 0.72, 0.02);
    const foxDark = createMat(doc, 'FoxDark', '#3d2b24', 0.75, 0.02);
    const foxCream = createMat(doc, 'FoxCream', '#fff4e6', 0.72, 0.02);
    const scarfMat = createMat(doc, 'FoxScarf', '#2a9d8f', 0.68, 0.02);

    addPrimitive(doc, buffer, mesh, mergeGeoms([
      buildEllipsoid(0.082, 0.135, 0.09, 8, 10, -0.11, 0.135, 0.01, 5),
      buildEllipsoid(0.082, 0.135, 0.09, 8, 10, 0.11, 0.135, 0.01, 6),
      transformGeom(buildCone(0.055, 0.1, 6, 0, 0, 0, 2), 0, 0, 0.24, -0.175, 1.24, 0),
      transformGeom(buildCone(0.055, 0.1, 6, 0, 0, 0, 2), 0, 0, -0.24, 0.175, 1.24, 0),
    ]), foxDark);

    addPrimitive(doc, buffer, mesh, mergeGeoms([
      buildEllipsoid(0.23, 0.27, 0.2, 10, 12, 0, 0.5, 0, 1),
      buildEllipsoid(0.25, 0.22, 0.23, 10, 14, 0, 0.95, 0.01, 2),
      buildEllipsoid(0.072, 0.15, 0.072, 8, 10, -0.25, 0.54, 0.02, 3),
      buildEllipsoid(0.072, 0.15, 0.072, 8, 10, 0.25, 0.54, 0.02, 4),
      transformGeom(buildCone(0.085, 0.18, 8, 0, 0, 0, 2), 0, 0, 0.24, -0.155, 1.18, 0),
      transformGeom(buildCone(0.085, 0.18, 8, 0, 0, 0, 2), 0, 0, -0.24, 0.155, 1.18, 0),
      transformGeom(buildEllipsoid(0.09, 0.18, 0.09, 8, 10, 0, 0, 0, 7), -0.9, 0, 0, 0, 0.44, -0.3),
    ]), foxOrange);

    addPrimitive(doc, buffer, mesh, mergeGeoms([
      buildEllipsoid(0.14, 0.16, 0.09, 8, 10, 0, 0.49, 0.15, 1),
      buildEllipsoid(0.11, 0.075, 0.11, 8, 10, 0, 0.9, 0.21, 2),
      buildEllipsoid(0.075, 0.08, 0.075, 6, 8, 0, 0.52, -0.43, 7),
    ]), foxCream);

    addPrimitive(doc, buffer, mesh, buildCylinder(0.18, 0.19, 0.09, 12, 0, 0.74, 0, 1), scarfMat);

    addPrimitive(doc, buffer, mesh, mergeGeoms([
      buildEllipsoid(0.032, 0.038, 0.024, 8, 8, -0.09, 0.98, 0.21, 2),
      buildEllipsoid(0.032, 0.038, 0.024, 8, 8, 0.09, 0.98, 0.21, 2),
      buildEllipsoid(0.036, 0.026, 0.028, 6, 8, 0, 0.92, 0.3, 2),
    ]), eyeMat);
    addPrimitive(doc, buffer, mesh, mergeGeoms([
      buildEllipsoid(0.04, 0.022, 0.02, 6, 8, -0.14, 0.92, 0.19, 2),
      buildEllipsoid(0.04, 0.022, 0.02, 6, 8, 0.14, 0.92, 0.19, 2),
    ]), blushMat);
  } else if (kind === 'cust_bunny') {
    // CUSTOMER BUNNY — Pastel cream bunny with tall ears, cotton tail & lavender sweater
    const bunnyFur = createMat(doc, 'BunnyFur', '#fdf5ec', 0.72, 0.02);
    const bunnyPink = createMat(doc, 'BunnyPink', '#f4a8b8', 0.65, 0.02);
    const sweaterMat = createMat(doc, 'BunnySweater', '#9b72aa', 0.7, 0.02);

    addPrimitive(doc, buffer, mesh, mergeGeoms([
      buildEllipsoid(0.085, 0.135, 0.1, 8, 10, -0.11, 0.135, 0.01, 5),
      buildEllipsoid(0.085, 0.135, 0.1, 8, 10, 0.11, 0.135, 0.01, 6),
      buildEllipsoid(0.24, 0.22, 0.23, 10, 14, 0, 0.95, 0, 2),
      // Tall cute bunny ears
      transformGeom(buildEllipsoid(0.058, 0.19, 0.045, 8, 10, 0, 0, 0, 2), 0, 0, 0.12, -0.1, 1.3, 0),
      transformGeom(buildEllipsoid(0.058, 0.19, 0.045, 8, 10, 0, 0, 0, 2), 0, 0, -0.12, 0.1, 1.3, 0),
      // Cotton ball tail
      buildEllipsoid(0.085, 0.085, 0.085, 8, 8, 0, 0.36, -0.24, 7),
    ]), bunnyFur);

    addPrimitive(doc, buffer, mesh, mergeGeoms([
      buildEllipsoid(0.24, 0.27, 0.21, 10, 12, 0, 0.5, 0, 1),
      buildEllipsoid(0.075, 0.15, 0.075, 8, 10, -0.25, 0.54, 0.02, 3),
      buildEllipsoid(0.075, 0.15, 0.075, 8, 10, 0.25, 0.54, 0.02, 4),
    ]), sweaterMat);

    addPrimitive(doc, buffer, mesh, mergeGeoms([
      transformGeom(buildEllipsoid(0.032, 0.13, 0.025, 6, 8, 0, 0, 0, 2), 0, 0, 0.12, -0.1, 1.3, 0.035),
      transformGeom(buildEllipsoid(0.032, 0.13, 0.025, 6, 8, 0, 0, 0, 2), 0, 0, -0.12, 0.1, 1.3, 0.035),
      buildEllipsoid(0.032, 0.022, 0.022, 6, 8, 0, 0.93, 0.23, 2),
    ]), bunnyPink);

    addPrimitive(doc, buffer, mesh, mergeGeoms([
      buildEllipsoid(0.032, 0.038, 0.022, 8, 8, -0.09, 0.98, 0.215, 2),
      buildEllipsoid(0.032, 0.038, 0.022, 8, 8, 0.09, 0.98, 0.215, 2),
    ]), eyeMat);
    addPrimitive(doc, buffer, mesh, mergeGeoms([
      buildEllipsoid(0.042, 0.024, 0.02, 6, 8, -0.145, 0.91, 0.2, 2),
      buildEllipsoid(0.042, 0.024, 0.02, 6, 8, 0.145, 0.91, 0.2, 2),
    ]), blushMat);
  } else {
    // CUSTOMER BEAR — Honey bear guest with cozy sage cardigan & round ears
    const honeyFur = createMat(doc, 'HoneyFur', '#c68b59', 0.72, 0.02);
    const honeyCream = createMat(doc, 'HoneyCream', '#faedcd', 0.72, 0.02);
    const cardiganMat = createMat(doc, 'BearCardigan', '#52b788', 0.68, 0.02);

    addPrimitive(doc, buffer, mesh, mergeGeoms([
      buildEllipsoid(0.092, 0.135, 0.1, 8, 10, -0.115, 0.135, 0.01, 5),
      buildEllipsoid(0.092, 0.135, 0.1, 8, 10, 0.115, 0.135, 0.01, 6),
      buildEllipsoid(0.27, 0.25, 0.25, 10, 14, 0, 0.96, 0, 2),
      buildEllipsoid(0.085, 0.085, 0.06, 8, 10, -0.2, 1.16, 0, 2),
      buildEllipsoid(0.085, 0.085, 0.06, 8, 10, 0.2, 1.16, 0, 2),
      buildEllipsoid(0.075, 0.075, 0.075, 8, 8, 0, 0.36, -0.24, 7),
    ]), honeyFur);

    addPrimitive(doc, buffer, mesh, mergeGeoms([
      buildEllipsoid(0.26, 0.28, 0.23, 10, 12, 0, 0.5, 0, 1),
      buildEllipsoid(0.082, 0.15, 0.082, 8, 10, -0.26, 0.54, 0.02, 3),
      buildEllipsoid(0.082, 0.15, 0.082, 8, 10, 0.26, 0.54, 0.02, 4),
    ]), cardiganMat);

    addPrimitive(doc, buffer, mesh, mergeGeoms([
      buildEllipsoid(0.11, 0.08, 0.08, 8, 10, 0, 0.91, 0.22, 2),
      buildEllipsoid(0.13, 0.16, 0.08, 8, 10, 0, 0.5, 0.17, 1),
    ]), honeyCream);

    addPrimitive(doc, buffer, mesh, mergeGeoms([
      buildEllipsoid(0.032, 0.036, 0.022, 8, 8, -0.095, 1.0, 0.23, 2),
      buildEllipsoid(0.032, 0.036, 0.022, 8, 8, 0.095, 1.0, 0.23, 2),
      buildEllipsoid(0.04, 0.028, 0.028, 6, 8, 0, 0.945, 0.28, 2),
    ]), eyeMat);
    addPrimitive(doc, buffer, mesh, mergeGeoms([
      buildEllipsoid(0.045, 0.026, 0.02, 6, 8, -0.155, 0.91, 0.21, 2),
      buildEllipsoid(0.045, 0.026, 0.02, 6, 8, 0.155, 0.91, 0.21, 2),
    ]), blushMat);
  }

  const meshNode = doc.createNode(`Character_${kind}`).setMesh(mesh).setSkin(skin);
  scene.addChild(rootJoint);
  scene.addChild(meshNode);

  // Animation Helpers
  const addRotTrack = (anim, node, times, eulers) => {
    const input = doc.createAccessor().setType('SCALAR').setArray(new Float32Array(times)).setBuffer(buffer);
    const quatFlat = [];
    for (const [rx, ry, rz] of eulers) quatFlat.push(...eulerQuat(rx, ry, rz));
    const output = doc.createAccessor().setType('VEC4').setArray(new Float32Array(quatFlat)).setBuffer(buffer);
    const sampler = doc.createAnimationSampler().setInput(input).setOutput(output).setInterpolation('LINEAR');
    anim.addSampler(sampler).addChannel(
      doc.createAnimationChannel().setTargetNode(node).setTargetPath('rotation').setSampler(sampler),
    );
  };

  const addTransTrack = (anim, node, times, vecs) => {
    const input = doc.createAccessor().setType('SCALAR').setArray(new Float32Array(times)).setBuffer(buffer);
    const flat = [];
    for (const v of vecs) flat.push(v[0], v[1], v[2]);
    const output = doc.createAccessor().setType('VEC3').setArray(new Float32Array(flat)).setBuffer(buffer);
    const sampler = doc.createAnimationSampler().setInput(input).setOutput(output).setInterpolation('LINEAR');
    anim.addSampler(sampler).addChannel(
      doc.createAnimationChannel().setTargetNode(node).setTargetPath('translation').setSampler(sampler),
    );
  };

  // Clip 1: Idle (gentle cozy bounce + tail wag)
  const idleAnim = doc.createAnimation('Idle');
  addTransTrack(idleAnim, spineJoint, [0, 0.7, 1.4], [
    [0, 0.36, 0],
    [0, 0.385, 0],
    [0, 0.36, 0],
  ]);
  addRotTrack(idleAnim, tailJoint, [0, 0.35, 0.7, 1.05, 1.4], [
    [0, 0, 0],
    [0, 0.35, 0],
    [0, 0, 0],
    [0, -0.35, 0],
    [0, 0, 0],
  ]);

  // Clip 2: Walk (bouncy kawaii waddle)
  const walkAnim = doc.createAnimation('Walk');
  const wt = [0, 0.14, 0.28, 0.42, 0.56];
  addRotTrack(walkAnim, legLJoint, wt, [[0, 0, 0], [0.55, 0, 0], [0, 0, 0], [-0.55, 0, 0], [0, 0, 0]]);
  addRotTrack(walkAnim, legRJoint, wt, [[0, 0, 0], [-0.55, 0, 0], [0, 0, 0], [0.55, 0, 0], [0, 0, 0]]);
  addRotTrack(walkAnim, armLJoint, wt, [[0, 0, 0], [-0.5, 0, 0], [0, 0, 0], [0.5, 0, 0], [0, 0, 0]]);
  addRotTrack(walkAnim, armRJoint, wt, [[0, 0, 0], [0.5, 0, 0], [0, 0, 0], [-0.5, 0, 0], [0, 0, 0]]);
  addRotTrack(walkAnim, tailJoint, wt, [[0, 0, 0], [0, 0.45, 0], [0, 0, 0], [0, -0.45, 0], [0, 0, 0]]);
  addTransTrack(walkAnim, spineJoint, wt, [
    [0, 0.36, 0],
    [0, 0.41, 0],
    [0, 0.36, 0],
    [0, 0.41, 0],
    [0, 0.36, 0],
  ]);

  // Clip 3: Interact (happy chopping / cooking arms!)
  const interactAnim = doc.createAnimation('Interact');
  const it = [0, 0.16, 0.32];
  addRotTrack(interactAnim, armLJoint, it, [[-0.85, 0, 0], [-0.6, 0, 0], [-0.85, 0, 0]]);
  addRotTrack(interactAnim, armRJoint, it, [[-1.15, 0, 0], [-0.45, 0, 0], [-1.15, 0, 0]]);
  addRotTrack(interactAnim, headJoint, it, [[0.1, 0, 0], [0.18, 0, 0], [0.1, 0, 0]]);

  // Clip 4: Sleep (for all 5 player characters: lie flat on back with gentle breathing!)
  if (kind === 'cat' || kind === 'dog' || kind === 'bubu' || kind === 'dudu' || kind === 'chick') {
    const sleepAnim = doc.createAnimation('Sleep');
    const st = [0, 1.1, 2.2];
    addRotTrack(sleepAnim, rootJoint, st, [
      [-Math.PI / 2, 0, 0],
      [-Math.PI / 2, 0, 0],
      [-Math.PI / 2, 0, 0],
    ]);
    addTransTrack(sleepAnim, rootJoint, st, [
      [0, 0.23, 0.42],
      [0, 0.23, 0.42],
      [0, 0.23, 0.42],
    ]);
    addTransTrack(sleepAnim, spineJoint, st, [
      [0, 0.36, 0],
      [0, 0.36, 0.025],
      [0, 0.36, 0],
    ]);
    addRotTrack(sleepAnim, armLJoint, st, [[0.15, 0, 0.18], [0.18, 0, 0.22], [0.15, 0, 0.18]]);
    addRotTrack(sleepAnim, armRJoint, st, [[0.15, 0, -0.18], [0.18, 0, -0.22], [0.15, 0, -0.18]]);

    // Clip 5: Sit (for all 5 player characters: seated on chair/booth with legs forward & cozy sipping motion)
    const sitAnim = doc.createAnimation('Sit');
    const sitT = [0, 0.9, 1.8];
    addTransTrack(sitAnim, rootJoint, sitT, [
      [0, -0.12, 0],
      [0, -0.12, 0],
      [0, -0.12, 0],
    ]);
    addRotTrack(sitAnim, legLJoint, sitT, [
      [-1.42, 0, 0.08],
      [-1.42, 0, 0.08],
      [-1.42, 0, 0.08],
    ]);
    addRotTrack(sitAnim, legRJoint, sitT, [
      [-1.42, 0, -0.08],
      [-1.42, 0, -0.08],
      [-1.42, 0, -0.08],
    ]);
    addTransTrack(sitAnim, spineJoint, sitT, [
      [0, 0.36, 0],
      [0, 0.378, 0],
      [0, 0.36, 0],
    ]);
    addRotTrack(sitAnim, armLJoint, sitT, [
      [-0.48, 0, 0.14],
      [-0.44, 0, 0.16],
      [-0.48, 0, 0.14],
    ]);
    addRotTrack(sitAnim, armRJoint, sitT, [
      [-0.52, 0, -0.14],
      [-0.82, 0, -0.1],
      [-0.52, 0, -0.14],
    ]);
    addRotTrack(sitAnim, headJoint, sitT, [
      [0.04, 0, 0],
      [0.1, 0, 0.04],
      [0.04, 0, 0],
    ]);
  }

  return doc;
}

/* ============================================================================
 * 2. SCULPTED RECOGNIZABLE FOOD GEOMETRY BUILDERS (NO PLAIN CYLINDERS!)
 * ============================================================================ */
function buildTomatoParts(scale = 1, ox = 0, oy = 0, oz = 0) {
  const s = scale;
  const body = buildEllipsoid(0.11 * s, 0.095 * s, 0.11 * s, 10, 12, ox, oy + 0.095 * s, oz);
  const leaves = [];
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2;
    leaves.push(
      transformGeom(
        buildCone(0.022 * s, 0.065 * s, 4, 0, 0, 0),
        Math.PI * 0.44,
        a,
        0,
        ox + Math.sin(a) * 0.03 * s,
        oy + 0.185 * s,
        oz + Math.cos(a) * 0.03 * s,
      ),
    );
  }
  leaves.push(buildCylinder(0.01 * s, 0.014 * s, 0.045 * s, 6, ox, oy + 0.21 * s, oz));
  return { red: body, green: mergeGeoms(leaves) };
}

function buildPepperParts(scale = 1, ox = 0, oy = 0, oz = 0) {
  const s = scale;
  const body = mergeGeoms([
    transformGeom(buildEllipsoid(0.045 * s, 0.12 * s, 0.045 * s, 8, 10, 0, 0, 0), 0.18, 0, 0.1, ox, oy + 0.115 * s, oz),
    transformGeom(buildCone(0.042 * s, 0.11 * s, 8, 0, 0, 0), Math.PI - 0.15, 0, -0.1, ox + 0.012 * s, oy + 0.055 * s, oz - 0.012 * s),
  ]);
  const stem = transformGeom(buildCylinder(0.01 * s, 0.016 * s, 0.055 * s, 6, 0, 0, 0), -0.35, 0, 0.2, ox - 0.01 * s, oy + 0.23 * s, oz + 0.02 * s);
  return { green: body, stem };
}

function buildMushroomParts(scale = 1, ox = 0, oy = 0, oz = 0) {
  const s = scale;
  const stem = buildCylinder(0.045 * s, 0.058 * s, 0.11 * s, 10, ox, oy + 0.055 * s, oz);
  const cap = buildEllipsoid(0.115 * s, 0.072 * s, 0.115 * s, 10, 12, ox, oy + 0.135 * s, oz);
  return { stem, cap };
}

function buildStrawberryParts(scale = 1, ox = 0, oy = 0, oz = 0) {
  const s = scale;
  // Inverted plump cone + rounded shoulder = unmistakable strawberry shape!
  const body = mergeGeoms([
    transformGeom(buildCone(0.088 * s, 0.145 * s, 10, 0, 0, 0), Math.PI, 0, 0, ox, oy + 0.073 * s, oz),
    buildEllipsoid(0.088 * s, 0.055 * s, 0.088 * s, 8, 10, ox, oy + 0.135 * s, oz),
  ]);
  const leaves = [];
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2;
    leaves.push(
      transformGeom(
        buildCone(0.026 * s, 0.065 * s, 4, 0, 0, 0),
        Math.PI * 0.42,
        a,
        0,
        ox + Math.sin(a) * 0.03 * s,
        oy + 0.18 * s,
        oz + Math.cos(a) * 0.03 * s,
      ),
    );
  }
  return { red: body, green: mergeGeoms(leaves) };
}

function buildFoodDocument(foodId) {
  const doc = new Document();
  const buffer = doc.createBuffer();
  const scene = doc.createScene('Scene');
  const mesh = doc.createMesh(`Food_${foodId}`);

  if (foodId === 'domates') {
    const p = buildTomatoParts(1.15);
    addPrimitive(doc, buffer, mesh, p.red, createMat(doc, 'TomatoRed', '#e63946', 0.35, 0.05));
    addPrimitive(doc, buffer, mesh, p.green, createMat(doc, 'LeafGreen', '#2d6a4f', 0.6, 0.02));
  } else if (foodId === 'biber') {
    const p = buildPepperParts(1.15);
    addPrimitive(doc, buffer, mesh, p.green, createMat(doc, 'PepperGreen', '#40916c', 0.35, 0.05));
    addPrimitive(doc, buffer, mesh, p.stem, createMat(doc, 'StemDark', '#2d5a3c', 0.65, 0.02));
  } else if (foodId === 'mantar') {
    const p = buildMushroomParts(1.15);
    addPrimitive(doc, buffer, mesh, p.stem, createMat(doc, 'MushStem', '#f5ebe0', 0.78, 0.02));
    addPrimitive(doc, buffer, mesh, p.cap, createMat(doc, 'MushCap', '#c9a684', 0.68, 0.02));
  } else if (foodId === 'cilek') {
    const p = buildStrawberryParts(1.15);
    addPrimitive(doc, buffer, mesh, p.red, createMat(doc, 'BerryRed', '#d62828', 0.38, 0.05));
    addPrimitive(doc, buffer, mesh, p.green, createMat(doc, 'BerryLeaf', '#40916c', 0.6, 0.02));
  } else if (foodId === 'yumurta') {
    // 6-egg molded carton tray!
    addPrimitive(doc, buffer, mesh, buildBox(0.28, 0.06, 0.19, 0, 0.03, 0), createMat(doc, 'Carton', '#d4b895', 0.85, 0.02));
    const eggs = [];
    for (const ex of [-0.085, 0, 0.085]) {
      for (const ez of [-0.045, 0.045]) {
        eggs.push(buildEllipsoid(0.034, 0.046, 0.034, 8, 10, ex, 0.082, ez));
      }
    }
    addPrimitive(doc, buffer, mesh, mergeGeoms(eggs), createMat(doc, 'EggShell', '#fff8ee', 0.45, 0.04));
  } else if (foodId === 'makarna') {
    // Pasta box with golden spaghetti sticks peeking out!
    addPrimitive(doc, buffer, mesh, buildBox(0.16, 0.24, 0.09, 0, 0.12, 0), createMat(doc, 'PastaBox', '#2b50aa', 0.55, 0.04));
    addPrimitive(doc, buffer, mesh, buildBox(0.11, 0.1, 0.094, 0, 0.13, 0), createMat(doc, 'PastaWindow', '#f4d35e', 0.45, 0.05));
    const strands = [];
    for (let i = -3; i <= 3; i += 1) {
      strands.push(transformGeom(buildCylinder(0.008, 0.008, 0.12, 6, 0, 0, 0), 0, 0, i * 0.06, i * 0.015, 0.27, 0));
    }
    addPrimitive(doc, buffer, mesh, mergeGeoms(strands), createMat(doc, 'Spaghetti', '#f2c14e', 0.6, 0.02));
  } else if (foodId === 'krema') {
    // Gable-top dairy cream carton!
    addPrimitive(doc, buffer, mesh, buildBox(0.13, 0.2, 0.13, 0, 0.1, 0), createMat(doc, 'CreamBox', '#fffdf8', 0.45, 0.04));
    addPrimitive(doc, buffer, mesh, buildBox(0.134, 0.06, 0.134, 0, 0.11, 0), createMat(doc, 'CreamBand', '#f2cc8f', 0.5, 0.04));
    addPrimitive(doc, buffer, mesh, mergeGeoms([
      transformGeom(buildBox(0.13, 0.075, 0.09, 0, 0, 0), 0.65, 0, 0, 0, 0.225, -0.026),
      transformGeom(buildBox(0.13, 0.075, 0.09, 0, 0, 0), -0.65, 0, 0, 0, 0.225, 0.026),
      buildBox(0.13, 0.024, 0.018, 0, 0.265, 0),
    ]), createMat(doc, 'CreamTop', '#fffdf8', 0.45, 0.04));
    addPrimitive(doc, buffer, mesh, buildCylinder(0.018, 0.018, 0.024, 8, 0.025, 0.24, 0.036), createMat(doc, 'CreamCap', '#e07a5f', 0.4, 0.05));
  } else if (foodId === 'un') {
    // Plump rustic flour sack with tied top!
    addPrimitive(doc, buffer, mesh, mergeGeoms([
      buildEllipsoid(0.115, 0.12, 0.095, 8, 10, 0, 0.12, 0),
      buildCylinder(0.085, 0.05, 0.075, 8, 0, 0.255, 0),
    ]), createMat(doc, 'FlourSack', '#f3e5d0', 0.85, 0.02));
    addPrimitive(doc, buffer, mesh, buildCylinder(0.058, 0.058, 0.022, 8, 0, 0.225, 0), createMat(doc, 'SackTie', '#d4a373', 0.8, 0.02));
    addPrimitive(doc, buffer, mesh, buildBox(0.09, 0.07, 0.02, 0, 0.12, 0.092), createMat(doc, 'WheatLabel', '#e9c46a', 0.7, 0.02));
  } else if (foodId === 'sut') {
    // Classic glass milk bottle with sky-blue label & cap!
    addPrimitive(doc, buffer, mesh, mergeGeoms([
      buildCylinder(0.068, 0.072, 0.16, 12, 0, 0.08, 0),
      buildCylinder(0.034, 0.068, 0.07, 12, 0, 0.195, 0),
      buildCylinder(0.036, 0.034, 0.05, 12, 0, 0.255, 0),
    ]), createMat(doc, 'MilkGlass', '#f8fdff', 0.25, 0.08));
    addPrimitive(doc, buffer, mesh, buildCylinder(0.072, 0.072, 0.07, 12, 0, 0.09, 0), createMat(doc, 'MilkLabel', '#5aa9e6', 0.45, 0.04));
    addPrimitive(doc, buffer, mesh, buildCylinder(0.04, 0.04, 0.024, 12, 0, 0.29, 0), createMat(doc, 'MilkCap', '#3a86ff', 0.35, 0.1));
  }

  scene.addChild(doc.createNode(`FoodNode_${foodId}`).setMesh(mesh));
  return doc;
}

/* ============================================================================
 * 3. KITCHEN STATIONS & 3D MARKET STALLS (ALL DRACO, y = 0 BOTTOM PIVOT)
 * ============================================================================ */
function buildFridgeDocument() {
  const doc = new Document();
  const buffer = doc.createBuffer();
  const scene = doc.createScene('Scene');
  const mesh = doc.createMesh('FridgeMesh');

  const bodyMat = createMat(doc, 'FridgeBody', '#c7ece0', 0.34, 0.1);
  const doorMat = createMat(doc, 'FridgeDoor', '#dff6ee', 0.28, 0.08);
  const chromeMat = createMat(doc, 'Chrome', '#d0d9de', 0.2, 0.85);
  const accentMat = createMat(doc, 'MagnetCoral', '#e07a5f', 0.5, 0.05);
  const noteMat = createMat(doc, 'StickyNote', '#fde49c', 0.8, 0.02);

  addPrimitive(doc, buffer, mesh, buildBox(0.96, 1.96, 0.84, 0, 0.98, 0), bodyMat);
  addPrimitive(doc, buffer, mesh, mergeGeoms([
    buildBox(0.88, 0.66, 0.06, 0, 1.57, 0.44),
    buildBox(0.88, 1.12, 0.06, 0, 0.62, 0.44),
  ]), doorMat);
  addPrimitive(doc, buffer, mesh, mergeGeoms([
    buildCylinder(0.024, 0.024, 0.28, 8, -0.32, 1.52, 0.5),
    buildCylinder(0.024, 0.024, 0.38, 8, -0.32, 0.84, 0.5),
  ]), chromeMat);
  addPrimitive(doc, buffer, mesh, buildEllipsoid(0.04, 0.04, 0.02, 6, 8, 0.18, 1.66, 0.48), accentMat);
  addPrimitive(doc, buffer, mesh, buildBox(0.16, 0.16, 0.02, 0.06, 1.52, 0.48), noteMat);

  scene.addChild(doc.createNode('Fridge').setMesh(mesh));
  return doc;
}

function buildCuttingBoardDocument() {
  const doc = new Document();
  const buffer = doc.createBuffer();
  const scene = doc.createScene('Scene');
  const mesh = doc.createMesh('CuttingBoardMesh');

  const cabMat = createMat(doc, 'Cabinet', '#e8d9c5', 0.75, 0.02);
  const drawerPull = createMat(doc, 'BrassPull', '#d4a373', 0.35, 0.6);
  const topMat = createMat(doc, 'Countertop', '#fff9f0', 0.45, 0.04);
  const woodMat = createMat(doc, 'ButcherWood', '#ba824b', 0.62, 0.02);
  const steelMat = createMat(doc, 'KnifeSteel', '#e2e8f0', 0.18, 0.9);
  const handleMat = createMat(doc, 'KnifeHandle', '#3b2f2f', 0.72, 0.05);

  addPrimitive(doc, buffer, mesh, buildBox(1.24, 0.86, 0.86, 0, 0.43, 0), cabMat);
  addPrimitive(doc, buffer, mesh, mergeGeoms([
    buildBox(0.28, 0.03, 0.04, 0, 0.66, 0.44),
    buildBox(0.28, 0.03, 0.04, 0, 0.36, 0.44),
  ]), drawerPull);
  addPrimitive(doc, buffer, mesh, buildBox(1.3, 0.07, 0.92, 0, 0.895, 0), topMat);
  addPrimitive(doc, buffer, mesh, buildBox(0.78, 0.055, 0.56, -0.05, 0.957, 0.04), woodMat);

  // Tapered chef knife
  addPrimitive(doc, buffer, mesh, transformGeom(buildBox(0.075, 0.012, 0.27, 0, 0, 0), 0, -0.35, 0, 0.21, 0.995, -0.03), steelMat);
  addPrimitive(doc, buffer, mesh, transformGeom(buildBox(0.042, 0.03, 0.14, 0, 0, 0), 0, -0.35, 0, 0.27, 1.003, 0.14), handleMat);

  // Sculpted real tomato, pepper & mushroom on the board (NO plain cylinders!)
  const tom = buildTomatoParts(0.68, -0.25, 0.985, -0.05);
  const pep = buildPepperParts(0.62, -0.07, 0.985, -0.09);
  const mush = buildMushroomParts(0.62, -0.14, 0.985, 0.12);

  addPrimitive(doc, buffer, mesh, tom.red, createMat(doc, 'TomatoRed', '#e63946', 0.35, 0.05));
  addPrimitive(doc, buffer, mesh, mergeGeoms([tom.green, pep.green]), createMat(doc, 'VegGreen', '#40916c', 0.45, 0.03));
  addPrimitive(doc, buffer, mesh, pep.stem, createMat(doc, 'StemDark', '#2d5a3c', 0.65, 0.02));
  addPrimitive(doc, buffer, mesh, mush.stem, createMat(doc, 'MushStem', '#f5ebe0', 0.78, 0.02));
  addPrimitive(doc, buffer, mesh, mush.cap, createMat(doc, 'MushCap', '#c9a684', 0.68, 0.02));

  scene.addChild(doc.createNode('CuttingBoard').setMesh(mesh));
  return doc;
}

function buildStoveDocument() {
  const doc = new Document();
  const buffer = doc.createBuffer();
  const scene = doc.createScene('Scene');
  const mesh = doc.createMesh('StoveMesh');

  const bodyMat = createMat(doc, 'StoveBody', '#575d68', 0.42, 0.35);
  const glassMat = createMat(doc, 'OvenGlass', '#222730', 0.18, 0.55);
  const topMat = createMat(doc, 'Cooktop', '#2c3038', 0.35, 0.42);
  const grateMat = createMat(doc, 'Burner', '#1a1d22', 0.72, 0.25);
  const chromeMat = createMat(doc, 'HandleSteel', '#dce4ec', 0.2, 0.85);
  const copperMat = createMat(doc, 'CopperPot', '#d4845a', 0.28, 0.72);
  const woodMat = createMat(doc, 'PanWood', '#8d5b3a', 0.7, 0.02);

  addPrimitive(doc, buffer, mesh, buildBox(1.18, 0.9, 0.88, 0, 0.45, 0), bodyMat);
  addPrimitive(doc, buffer, mesh, buildBox(0.88, 0.5, 0.04, 0, 0.36, 0.45), glassMat);
  addPrimitive(doc, buffer, mesh, buildBox(1.22, 0.05, 0.92, 0, 0.925, 0), topMat);
  addPrimitive(doc, buffer, mesh, mergeGeoms([
    buildBox(0.68, 0.04, 0.04, 0, 0.67, 0.49),
    buildCylinder(0.03, 0.03, 0.03, 8, -0.34, 0.83, 0.46),
    buildCylinder(0.03, 0.03, 0.03, 8, -0.12, 0.83, 0.46),
    buildCylinder(0.03, 0.03, 0.03, 8, 0.12, 0.83, 0.46),
    buildCylinder(0.03, 0.03, 0.03, 8, 0.34, 0.83, 0.46),
  ]), chromeMat);
  addPrimitive(doc, buffer, mesh, mergeGeoms([
    buildCylinder(0.14, 0.15, 0.03, 12, -0.28, 0.965, -0.18),
    buildCylinder(0.14, 0.15, 0.03, 12, 0.28, 0.965, -0.18),
    buildCylinder(0.14, 0.15, 0.03, 12, -0.28, 0.965, 0.2),
    buildCylinder(0.14, 0.15, 0.03, 12, 0.28, 0.965, 0.2),
    buildCylinder(0.22, 0.19, 0.08, 16, -0.24, 1.02, 0.18),
  ]), grateMat);
  addPrimitive(doc, buffer, mesh, buildBox(0.26, 0.035, 0.045, 0.07, 1.04, 0.22), woodMat);
  addPrimitive(doc, buffer, mesh, mergeGeoms([
    buildCylinder(0.16, 0.15, 0.2, 14, 0.28, 1.08, -0.18),
    buildEllipsoid(0.155, 0.035, 0.155, 8, 12, 0.28, 1.18, -0.18),
  ]), copperMat);

  scene.addChild(doc.createNode('Stove').setMesh(mesh));
  return doc;
}

function buildMarketProduceStall() {
  const doc = new Document();
  const buffer = doc.createBuffer();
  const scene = doc.createScene('Scene');
  const mesh = doc.createMesh('MarketProduceMesh');

  const woodMat = createMat(doc, 'CrateWood', '#c68b59', 0.78, 0.02);
  const darkWood = createMat(doc, 'DarkWood', '#8c5a34', 0.8, 0.02);
  const awningCoral = createMat(doc, 'AwningCoral', '#e07a5f', 0.65, 0.02);
  const awningCream = createMat(doc, 'AwningCream', '#fff8ee', 0.65, 0.02);

  // Wooden base stand + 2 slanted produce bins (y = 0 bottom)
  addPrimitive(doc, buffer, mesh, mergeGeoms([
    buildBox(2.05, 0.72, 0.92, 0, 0.36, 0),
    buildBox(2.12, 0.06, 0.98, 0, 0.75, 0),
    // Crate dividers
    buildBox(0.05, 0.18, 0.82, -0.52, 0.87, 0),
    buildBox(0.05, 0.18, 0.82, 0.0, 0.87, 0),
    buildBox(0.05, 0.18, 0.82, 0.52, 0.87, 0),
    buildBox(2.06, 0.18, 0.05, 0, 0.87, 0.42),
    buildBox(2.06, 0.18, 0.05, 0, 0.87, -0.42),
  ]), woodMat);

  // Canopy posts
  addPrimitive(doc, buffer, mesh, mergeGeoms([
    buildBox(0.08, 1.25, 0.08, -0.96, 1.38, -0.4),
    buildBox(0.08, 1.25, 0.08, 0.96, 1.38, -0.4),
  ]), darkWood);

  // Striped market awning roof
  const coralStripes = [];
  const creamStripes = [];
  for (let i = 0; i < 6; i += 1) {
    const sx = -0.875 + i * 0.35;
    const panel = transformGeom(buildBox(0.35, 0.06, 1.05, 0, 0, 0), 0.24, 0, 0, sx, 1.92, 0.04);
    if (i % 2 === 0) coralStripes.push(panel);
    else creamStripes.push(panel);
  }
  addPrimitive(doc, buffer, mesh, mergeGeoms(coralStripes), awningCoral);
  addPrimitive(doc, buffer, mesh, mergeGeoms(creamStripes), awningCream);

  scene.addChild(doc.createNode('MarketProduce').setMesh(mesh));
  return doc;
}

function buildMarketDairyChiller() {
  const doc = new Document();
  const buffer = doc.createBuffer();
  const scene = doc.createScene('Scene');
  const mesh = doc.createMesh('MarketDairyMesh');

  const frameMat = createMat(doc, 'ChillerFrame', '#eaf4f4', 0.35, 0.1);
  const coolBack = createMat(doc, 'CoolInterior', '#cae9ff', 0.4, 0.08);
  const shelfMat = createMat(doc, 'GlassShelf', '#ffffff', 0.2, 0.25);
  const headerMat = createMat(doc, 'DairyHeader', '#3a86ff', 0.45, 0.05);

  addPrimitive(doc, buffer, mesh, mergeGeoms([
    buildBox(1.55, 0.56, 0.88, 0, 0.28, 0),
    buildBox(0.1, 1.45, 0.88, -0.725, 1.25, 0),
    buildBox(0.1, 1.45, 0.88, 0.725, 1.25, 0),
    buildBox(1.55, 0.14, 0.88, 0, 1.93, 0),
  ]), frameMat);
  addPrimitive(doc, buffer, mesh, buildBox(1.36, 1.32, 0.12, 0, 1.22, -0.36), coolBack);
  addPrimitive(doc, buffer, mesh, mergeGeoms([
    buildBox(1.35, 0.04, 0.7, 0, 0.58, 0.04),
    buildBox(1.35, 0.04, 0.62, 0, 1.08, 0),
    buildBox(1.35, 0.04, 0.54, 0, 1.5, -0.04),
  ]), shelfMat);
  addPrimitive(doc, buffer, mesh, buildBox(1.42, 0.16, 0.06, 0, 1.92, 0.44), headerMat);

  scene.addChild(doc.createNode('MarketDairy').setMesh(mesh));
  return doc;
}

function buildMarketPantryShelf() {
  const doc = new Document();
  const buffer = doc.createBuffer();
  const scene = doc.createScene('Scene');
  const mesh = doc.createMesh('MarketPantryMesh');

  const oakMat = createMat(doc, 'ShelfOak', '#b07d4f', 0.72, 0.02);
  const backMat = createMat(doc, 'ShelfBack', '#e6ccb2', 0.82, 0.02);
  const signMat = createMat(doc, 'PantrySign', '#40916c', 0.55, 0.03);

  addPrimitive(doc, buffer, mesh, mergeGeoms([
    buildBox(0.08, 1.9, 0.74, -0.66, 0.95, 0),
    buildBox(0.08, 1.9, 0.74, 0.66, 0.95, 0),
    buildBox(1.36, 0.06, 0.74, 0, 0.03, 0),
    buildBox(1.32, 0.05, 0.68, 0, 0.58, 0.02),
    buildBox(1.32, 0.05, 0.64, 0, 1.15, 0),
    buildBox(1.36, 0.08, 0.74, 0, 1.88, 0),
  ]), oakMat);
  addPrimitive(doc, buffer, mesh, buildBox(1.26, 1.84, 0.06, 0, 0.95, -0.34), backMat);
  addPrimitive(doc, buffer, mesh, buildBox(1.2, 0.18, 0.05, 0, 1.86, 0.36), signMat);

  scene.addChild(doc.createNode('MarketPantry').setMesh(mesh));
  return doc;
}

/* ============================================================================
 * 4. RESTAURANT BISTRO TABLE & SCULPTED COOKED SERVICE DISHES
 * ============================================================================ */
function buildRestaurantTableDocument() {
  const doc = new Document();
  const buffer = doc.createBuffer();
  const scene = doc.createScene('Scene');
  const mesh = doc.createMesh('RestaurantTableMesh');

  const oakMat = createMat(doc, 'BistroOak', '#a47148', 0.68, 0.04);
  const darkIron = createMat(doc, 'BistroIron', '#3c3f46', 0.45, 0.55);
  const clothCream = createMat(doc, 'TableCloth', '#fff8ee', 0.72, 0.02);
  const runnerCoral = createMat(doc, 'TableRunner', '#e07a5f', 0.68, 0.02);
  const vaseMat = createMat(doc, 'MiniVase', '#52b788', 0.4, 0.06);
  const flowerMat = createMat(doc, 'FlowerYellow', '#f4d35e', 0.55, 0.02);

  // Pedestal base strictly resting at y = 0.00
  addPrimitive(doc, buffer, mesh, mergeGeoms([
    buildBox(0.46, 0.04, 0.46, 0, 0.02, 0),
    buildCylinder(0.055, 0.065, 0.68, 10, 0, 0.38, 0),
  ]), darkIron);

  // Warm square bistro tabletop (0.86m x 0.86m, top at y = 0.76)
  addPrimitive(doc, buffer, mesh, buildBox(0.86, 0.05, 0.86, 0, 0.735, 0), oakMat);
  // Crisp cream tablecloth drape + coral center runner
  addPrimitive(doc, buffer, mesh, buildBox(0.88, 0.025, 0.88, 0, 0.765, 0), clothCream);
  addPrimitive(doc, buffer, mesh, buildBox(0.28, 0.014, 0.89, 0, 0.778, 0), runnerCoral);

  // Tiny flower centerpiece tucked on table edge so center stays open for cooked dish!
  addPrimitive(doc, buffer, mesh, buildCylinder(0.036, 0.042, 0.1, 8, -0.28, 0.825, -0.26), vaseMat);
  addPrimitive(doc, buffer, mesh, buildEllipsoid(0.048, 0.038, 0.048, 6, 8, -0.28, 0.9, -0.26), flowerMat);

  scene.addChild(doc.createNode('RestaurantTable').setMesh(mesh));
  return doc;
}

function buildCookedDishDocument(dishId) {
  const doc = new Document();
  const buffer = doc.createBuffer();
  const scene = doc.createScene('Scene');
  const mesh = doc.createMesh(`Dish_${dishId}`);

  const plateWhite = createMat(doc, 'DishPlate', '#fffdf8', 0.25, 0.06);
  const copperMat = createMat(doc, 'CopperPan', '#c96f44', 0.28, 0.72);
  const brassMat = createMat(doc, 'BrassHandle', '#e9c46a', 0.3, 0.78);

  if (dishId === 'menemen') {
    // Copper sahan skillet with rich tomato-egg-pepper menemen!
    addPrimitive(doc, buffer, mesh, mergeGeoms([
      buildCylinder(0.2, 0.17, 0.06, 16, 0, 0.03, 0),
    ]), copperMat);
    addPrimitive(doc, buffer, mesh, mergeGeoms([
      buildBox(0.06, 0.02, 0.03, -0.21, 0.055, 0),
      buildBox(0.06, 0.02, 0.03, 0.21, 0.055, 0),
    ]), brassMat);
    // Warm golden-orange egg & tomato base
    addPrimitive(doc, buffer, mesh, buildCylinder(0.175, 0.16, 0.025, 14, 0, 0.062, 0), createMat(doc, 'MenemenBase', '#f4a261', 0.45, 0.03));
    // Tomato chunks, green pepper bits & egg yolk swirl
    addPrimitive(doc, buffer, mesh, mergeGeoms([
      buildEllipsoid(0.045, 0.022, 0.045, 6, 8, -0.06, 0.08, 0.04),
      buildEllipsoid(0.04, 0.02, 0.04, 6, 8, 0.07, 0.08, -0.04),
    ]), createMat(doc, 'MenemenTom', '#e63946', 0.4, 0.03));
    addPrimitive(doc, buffer, mesh, mergeGeoms([
      buildBox(0.038, 0.018, 0.024, 0.04, 0.082, 0.06),
      buildBox(0.035, 0.018, 0.022, -0.05, 0.082, -0.06),
    ]), createMat(doc, 'MenemenPep', '#2d6a4f', 0.5, 0.02));
    addPrimitive(doc, buffer, mesh, buildEllipsoid(0.042, 0.02, 0.042, 8, 8, 0, 0.082, 0), createMat(doc, 'YolkGold', '#ffbe0b', 0.3, 0.04));
  } else if (dishId === 'mantarli_makarna') {
    // Deep ceramic bowl with creamy mushroom pasta!
    addPrimitive(doc, buffer, mesh, buildCylinder(0.21, 0.14, 0.075, 16, 0, 0.0375, 0), plateWhite);
    addPrimitive(doc, buffer, mesh, buildEllipsoid(0.165, 0.055, 0.165, 8, 12, 0, 0.075, 0), createMat(doc, 'PastaCream', '#f7e5b7', 0.48, 0.03));
    // Sculpted mushroom slices & green herbs on top
    addPrimitive(doc, buffer, mesh, mergeGeoms([
      buildEllipsoid(0.042, 0.018, 0.032, 6, 8, -0.06, 0.125, 0.03),
      buildEllipsoid(0.042, 0.018, 0.032, 6, 8, 0.06, 0.125, -0.04),
      buildEllipsoid(0.038, 0.018, 0.03, 6, 8, 0.01, 0.132, 0.06),
    ]), createMat(doc, 'MushSlice', '#9c6644', 0.65, 0.02));
    addPrimitive(doc, buffer, mesh, buildEllipsoid(0.028, 0.015, 0.028, 6, 6, 0, 0.138, 0), createMat(doc, 'HerbGreen', '#40916c', 0.55, 0.02));
  } else {
    // Stacked golden pancakes with butter pat & fresh strawberries!
    addPrimitive(doc, buffer, mesh, buildCylinder(0.21, 0.17, 0.028, 16, 0, 0.014, 0), plateWhite);
    addPrimitive(doc, buffer, mesh, mergeGeoms([
      buildCylinder(0.14, 0.14, 0.024, 14, 0, 0.042, 0),
      buildCylinder(0.135, 0.135, 0.024, 14, 0.005, 0.068, -0.004),
      buildCylinder(0.13, 0.13, 0.024, 14, -0.004, 0.094, 0.005),
    ]), createMat(doc, 'PancakeGold', '#dda15e', 0.65, 0.02));
    addPrimitive(doc, buffer, mesh, buildBox(0.05, 0.022, 0.05, 0, 0.118, 0), createMat(doc, 'ButterPat', '#fff3b0', 0.35, 0.03));
    addPrimitive(doc, buffer, mesh, mergeGeoms([
      buildEllipsoid(0.034, 0.026, 0.034, 6, 8, -0.065, 0.118, 0.045),
      buildEllipsoid(0.034, 0.026, 0.034, 6, 8, 0.065, 0.118, -0.035),
      buildEllipsoid(0.03, 0.024, 0.03, 6, 8, 0.045, 0.118, 0.06),
    ]), createMat(doc, 'BerryTop', '#d62828', 0.38, 0.05));
  }

  scene.addChild(doc.createNode(`DishNode_${dishId}`).setMesh(mesh));
  return doc;
}

/* ============================================================================
 * 5. HOME DOUBLE BED & REALISTIC 3D MALL ITEMS (FLORIST, TECH, CLOTHING)
 *    Strictly bottom-center pivot y = 0, layered PBR materials, Draco compressed.
 * ============================================================================ */
function buildHomeDoubleBedDocument() {
  const doc = new Document();
  const buffer = doc.createBuffer();
  const scene = doc.createScene('Scene');
  const mesh = doc.createMesh('HomeDoubleBed');

  const walnutMat = createMat(doc, 'BedWalnut', '#7f4f24', 0.65, 0.05);
  const frameWarm = createMat(doc, 'BedOak', '#9c6644', 0.72, 0.03);
  const mattressMat = createMat(doc, 'MattressCream', '#fffcf5', 0.85, 0.01);
  const sheetMat = createMat(doc, 'BedSheet', '#f4ede2', 0.88, 0.01);
  const duvetMat = createMat(doc, 'DuvetCoral', '#e07a5f', 0.82, 0.01);
  const throwMat = createMat(doc, 'ThrowSage', '#52b788', 0.84, 0.01);
  const brassMat = createMat(doc, 'BedBrass', '#e9c46a', 0.28, 0.78);

  // 4 solid legs + bed base platform + tufted slatted walnut headboard (all resting cleanly at y = 0)
  addPrimitive(doc, buffer, mesh, mergeGeoms([
    buildCylinder(0.045, 0.038, 0.14, 8, -0.92, 0.07, -0.98),
    buildCylinder(0.045, 0.038, 0.14, 8, 0.92, 0.07, -0.98),
    buildCylinder(0.045, 0.038, 0.14, 8, -0.92, 0.07, 0.98),
    buildCylinder(0.045, 0.038, 0.14, 8, 0.92, 0.07, 0.98),
    buildBox(2.02, 0.16, 2.08, 0, 0.22, 0),
    buildBox(2.08, 1.05, 0.12, 0, 0.56, -1.0),
  ]), walnutMat);

  // Headboard warm inset trim & footboard cap
  addPrimitive(doc, buffer, mesh, mergeGeoms([
    buildBox(1.88, 0.78, 0.04, 0, 0.66, -0.93),
    buildBox(2.06, 0.08, 0.14, 0, 0.34, 1.02),
  ]), frameWarm);
  addPrimitive(doc, buffer, mesh, mergeGeoms([
    buildEllipsoid(0.045, 0.045, 0.045, 6, 8, -0.98, 1.12, -1.0),
    buildEllipsoid(0.045, 0.045, 0.045, 6, 8, 0.98, 1.12, -1.0),
  ]), brassMat);

  // Thick plush mattress
  addPrimitive(doc, buffer, mesh, buildBox(1.86, 0.22, 1.9, 0, 0.4, -0.02), mattressMat);

  // Two plump pillows side-by-side + crisp top sheet fold
  addPrimitive(doc, buffer, mesh, mergeGeoms([
    buildEllipsoid(0.36, 0.085, 0.24, 8, 12, -0.46, 0.54, -0.68),
    buildEllipsoid(0.36, 0.085, 0.24, 8, 12, 0.46, 0.54, -0.68),
    buildBox(1.88, 0.06, 0.28, 0, 0.51, -0.26),
  ]), sheetMat);

  // Cozy coral duvet covering lower 60% of bed + sage folded throw runner at foot
  addPrimitive(doc, buffer, mesh, buildBox(1.9, 0.085, 1.26, 0, 0.51, 0.32), duvetMat);
  addPrimitive(doc, buffer, mesh, buildBox(1.92, 0.055, 0.42, 0, 0.54, 0.68), throwMat);

  scene.addChild(doc.createNode('HomeDoubleBedNode').setMesh(mesh));
  return doc;
}

function buildHomeWardrobeDocument() {
  const doc = new Document();
  const buffer = doc.createBuffer();
  const scene = doc.createScene('Scene');
  const mesh = doc.createMesh('HomeWardrobe');

  const bodyMat = createMat(doc, 'WardrobeWalnut', '#6f4526', 0.62, 0.06);
  const doorMat = createMat(doc, 'WardrobeOakDoor', '#8f5d38', 0.56, 0.04);
  const trimMat = createMat(doc, 'WardrobeTrim', '#58341b', 0.68, 0.05);
  const brassMat = createMat(doc, 'WardrobeBrass', '#e9c46a', 0.25, 0.84);
  const seamMat = createMat(doc, 'WardrobeSeam', '#2d1a0d', 0.85, 0.02);

  // Base plinth, main wardrobe cabinet, and top crown molding (1.30m W x 2.05m H x 0.60m D, y=0 bottom)
  addPrimitive(doc, buffer, mesh, mergeGeoms([
    buildBox(1.24, 0.1, 0.56, 0, 0.05, 0),
    buildBox(1.3, 1.84, 0.58, 0, 1.02, -0.01),
    buildBox(1.36, 0.1, 0.64, 0, 1.99, 0),
  ]), bodyMat);

  // Lower drawer panel + crown accent strip
  addPrimitive(doc, buffer, mesh, mergeGeoms([
    buildBox(1.2, 0.34, 0.04, 0, 0.3, 0.285),
    buildBox(1.32, 0.04, 0.62, 0, 1.93, 0.005),
  ]), trimMat);

  // Double panelled wardrobe doors (left & right)
  addPrimitive(doc, buffer, mesh, mergeGeoms([
    buildBox(0.58, 1.38, 0.045, -0.305, 1.2, 0.288),
    buildBox(0.58, 1.38, 0.045, 0.305, 1.2, 0.288),
    buildBox(0.46, 1.2, 0.02, -0.305, 1.2, 0.306),
    buildBox(0.46, 1.2, 0.02, 0.305, 1.2, 0.306),
  ]), doorMat);

  // Center door gap seam
  addPrimitive(doc, buffer, mesh, buildBox(0.018, 1.4, 0.02, 0, 1.2, 0.306), seamMat);

  // Brushed-brass door handles & lower drawer pulls
  addPrimitive(doc, buffer, mesh, mergeGeoms([
    buildCylinder(0.014, 0.014, 0.28, 8, -0.06, 1.16, 0.328),
    buildCylinder(0.014, 0.014, 0.28, 8, 0.06, 1.16, 0.328),
    buildBox(0.16, 0.024, 0.028, -0.3, 0.31, 0.318),
    buildBox(0.16, 0.024, 0.028, 0.3, 0.31, 0.318),
  ]), brassMat);

  scene.addChild(doc.createNode('HomeWardrobeNode').setMesh(mesh));
  return doc;
}

function buildStreetCarDocument(variant) {
  const doc = new Document();
  const buffer = doc.createBuffer();
  const scene = doc.createScene('Scene');
  const mesh = doc.createMesh(`StreetCar_${variant}`);

  const isSuv = variant === 'suv';
  const bodyHex = isSuv ? '#c44536' : '#2a6f97';
  const bodyMat = createMat(doc, `CarBody_${variant}`, bodyHex, 0.28, 0.35);
  const darkTrimMat = createMat(doc, `CarTrim_${variant}`, '#2b2d42', 0.65, 0.15);
  const glassMat = createMat(doc, `CarGlass_${variant}`, '#1e293b', 0.12, 0.25);
  const tireMat = createMat(doc, `CarTire_${variant}`, '#171717', 0.88, 0.05);
  const rimMat = createMat(doc, `CarRim_${variant}`, '#d4d4d8', 0.22, 0.85);
  const headMat = createMat(doc, `CarHead_${variant}`, '#fff9db', 0.2, 0.1, [0.95, 0.9, 0.65]);
  const tailMat = createMat(doc, `CarTail_${variant}`, '#e63946', 0.3, 0.1, [0.7, 0.1, 0.12]);
  const chromeMat = createMat(doc, `CarChrome_${variant}`, '#e5e7eb', 0.2, 0.9);

  const lengthX = isSuv ? 3.8 : 3.9;
  const widthZ = isSuv ? 1.64 : 1.55;
  const wheelY = 0.32;
  const wheelR = 0.32;
  const wheelX = isSuv ? 1.18 : 1.24;
  const wheelZ = widthZ / 2 - 0.06;

  // Main painted body & cabin roof (facing +X)
  addPrimitive(doc, buffer, mesh, mergeGeoms([
    buildBox(lengthX - 0.14, isSuv ? 0.62 : 0.52, widthZ, 0, isSuv ? 0.58 : 0.5, 0),
    buildBox(isSuv ? 2.15 : 1.75, isSuv ? 0.56 : 0.46, widthZ - 0.22, isSuv ? -0.18 : -0.1, isSuv ? 1.14 : 0.96, 0),
  ]), bodyMat);

  // Tinted windshield, rear glass & side windows
  addPrimitive(doc, buffer, mesh, mergeGeoms([
    transformGeom(buildBox(0.06, isSuv ? 0.5 : 0.44, widthZ - 0.28, 0, 0, 0), 0, 0, isSuv ? 0.38 : 0.52, isSuv ? 0.92 : 0.82, isSuv ? 1.08 : 0.94, 0),
    transformGeom(buildBox(0.06, isSuv ? 0.46 : 0.42, widthZ - 0.28, 0, 0, 0), 0, 0, isSuv ? -0.25 : -0.48, isSuv ? -1.25 : -1.04, isSuv ? 1.08 : 0.94, 0),
    buildBox(isSuv ? 1.85 : 1.45, isSuv ? 0.38 : 0.32, widthZ - 0.18, isSuv ? -0.18 : -0.1, isSuv ? 1.12 : 0.95, 0),
  ]), glassMat);

  // Front/rear bumpers, grille, side skirts & SUV roof rails
  const trimParts = [
    buildBox(lengthX, 0.16, widthZ + 0.04, 0, 0.32, 0),
    buildBox(0.08, 0.2, 0.82, lengthX / 2 - 0.02, 0.48, 0),
    buildBox(0.1, 0.09, 0.18, 0.55, isSuv ? 0.88 : 0.78, widthZ / 2 + 0.05),
    buildBox(0.1, 0.09, 0.18, 0.55, isSuv ? 0.88 : 0.78, -widthZ / 2 - 0.05),
  ];
  if (isSuv) {
    trimParts.push(
      buildBox(1.8, 0.06, 0.06, -0.2, 1.46, 0.56),
      buildBox(1.8, 0.06, 0.06, -0.2, 1.46, -0.56),
    );
  }
  addPrimitive(doc, buffer, mesh, mergeGeoms(trimParts), darkTrimMat);

  // Chrome door handles & grille trim
  addPrimitive(doc, buffer, mesh, mergeGeoms([
    buildBox(0.18, 0.035, 0.04, 0.15, 0.68, widthZ / 2 + 0.015),
    buildBox(0.18, 0.035, 0.04, -0.45, 0.68, widthZ / 2 + 0.015),
    buildBox(0.18, 0.035, 0.04, 0.15, 0.68, -widthZ / 2 - 0.015),
    buildBox(0.18, 0.035, 0.04, -0.45, 0.68, -widthZ / 2 - 0.015),
    buildBox(0.05, 0.04, 0.86, lengthX / 2 - 0.01, 0.58, 0),
  ]), chromeMat);

  // Headlights & Taillights
  addPrimitive(doc, buffer, mesh, mergeGeoms([
    buildBox(0.06, 0.14, 0.28, lengthX / 2 - 0.04, 0.56, widthZ / 2 - 0.24),
    buildBox(0.06, 0.14, 0.28, lengthX / 2 - 0.04, 0.56, -widthZ / 2 + 0.24),
  ]), headMat);
  addPrimitive(doc, buffer, mesh, mergeGeoms([
    buildBox(0.06, 0.14, 0.3, -lengthX / 2 + 0.04, 0.58, widthZ / 2 - 0.24),
    buildBox(0.06, 0.14, 0.3, -lengthX / 2 + 0.04, 0.58, -widthZ / 2 + 0.24),
  ]), tailMat);

  // 4 Tires & Alloy Rims (bottom touches y = 0 cleanly)
  const tireGeoms = [];
  const rimGeoms = [];
  for (const sx of [-wheelX, wheelX]) {
    for (const sz of [-wheelZ, wheelZ]) {
      tireGeoms.push(transformGeom(buildCylinder(wheelR, wheelR, 0.22, 14, 0, 0, 0), Math.PI / 2, 0, 0, sx, wheelY, sz));
      rimGeoms.push(transformGeom(buildCylinder(wheelR * 0.58, wheelR * 0.58, 0.235, 10, 0, 0, 0), Math.PI / 2, 0, 0, sx, wheelY, sz));
    }
  }
  addPrimitive(doc, buffer, mesh, mergeGeoms(tireGeoms), tireMat);
  addPrimitive(doc, buffer, mesh, mergeGeoms(rimGeoms), rimMat);

  scene.addChild(doc.createNode(`StreetCar_${variant}`).setMesh(mesh));
  return doc;
}

function buildStreetBenchDocument() {
  const doc = new Document();
  const buffer = doc.createBuffer();
  const scene = doc.createScene('Scene');
  const mesh = doc.createMesh('StreetBench');

  const woodMat = createMat(doc, 'BenchWood', '#9c6644', 0.68, 0.04);
  const ironMat = createMat(doc, 'BenchIron', '#2b2d42', 0.45, 0.72);

  // Slatted seat & backrest planks
  addPrimitive(doc, buffer, mesh, mergeGeoms([
    buildBox(1.52, 0.04, 0.12, 0, 0.42, 0.16),
    buildBox(1.52, 0.04, 0.12, 0, 0.42, 0.01),
    buildBox(1.52, 0.04, 0.12, 0, 0.42, -0.14),
    transformGeom(buildBox(1.52, 0.09, 0.035, 0, 0, 0), -0.15, 0, 0, 0, 0.62, -0.22),
    transformGeom(buildBox(1.52, 0.09, 0.035, 0, 0, 0), -0.15, 0, 0, 0, 0.75, -0.24),
  ]), woodMat);

  // Cast-iron legs, armrests & back supports (bottom y = 0)
  const ironParts = [];
  for (const lx of [-0.66, 0.66]) {
    ironParts.push(
      buildBox(0.06, 0.42, 0.06, lx, 0.21, 0.18),
      buildBox(0.06, 0.42, 0.06, lx, 0.21, -0.18),
      buildBox(0.055, 0.05, 0.46, lx, 0.39, 0),
      transformGeom(buildBox(0.05, 0.42, 0.05, 0, 0, 0), -0.15, 0, 0, lx, 0.62, -0.23),
      buildBox(0.05, 0.16, 0.42, lx, 0.52, 0),
    );
  }
  addPrimitive(doc, buffer, mesh, mergeGeoms(ironParts), ironMat);

  scene.addChild(doc.createNode('StreetBenchNode').setMesh(mesh));
  return doc;
}

function buildMallItemDocument(itemId) {
  const doc = new Document();
  const buffer = doc.createBuffer();
  const scene = doc.createScene('Scene');
  const mesh = doc.createMesh(`MallItem_${itemId}`);

  if (itemId === 'item_monstera') {
    const potMat = createMat(doc, 'MonsteraPot', '#e6ccb2', 0.62, 0.04);
    const soilMat = createMat(doc, 'Soil', '#3b281c', 0.92, 0.01);
    const stemMat = createMat(doc, 'StemGreen', '#2d6a4f', 0.68, 0.02);
    const leafMat = createMat(doc, 'MonsteraLeaf', '#40916c', 0.48, 0.04);
    // Ceramic pot + brass rim
    addPrimitive(doc, buffer, mesh, buildCylinder(0.22, 0.16, 0.36, 14, 0, 0.18, 0), potMat);
    addPrimitive(doc, buffer, mesh, buildCylinder(0.205, 0.205, 0.03, 14, 0, 0.35, 0), soilMat);
    // Stems & broad angled leaves
    const stems = [buildCylinder(0.024, 0.032, 0.52, 8, 0, 0.58, 0)];
    const leaves = [];
    const leafConfigs = [
      { rx: 0.45, ry: 0.2, tx: 0, ty: 0.72, tz: 0.22, sx: 0.18, sz: 0.21 },
      { rx: 0.5, ry: 1.5, tx: 0.22, ty: 0.68, tz: 0.05, sx: 0.17, sz: 0.2 },
      { rx: 0.5, ry: -1.5, tx: -0.22, ty: 0.66, tz: 0.04, sx: 0.17, sz: 0.2 },
      { rx: 0.4, ry: 2.6, tx: 0.14, ty: 0.76, tz: -0.18, sx: 0.16, sz: 0.19 },
      { rx: 0.4, ry: -2.6, tx: -0.14, ty: 0.78, tz: -0.16, sx: 0.16, sz: 0.19 },
      { rx: 0.2, ry: 0.0, tx: 0, ty: 0.92, tz: 0.04, sx: 0.16, sz: 0.2 },
    ];
    for (const c of leafConfigs) {
      stems.push(
        transformGeom(buildCylinder(0.012, 0.016, 0.28, 6, 0, 0, 0), c.rx + 0.35, c.ry, 0, c.tx * 0.5, c.ty - 0.12, c.tz * 0.5),
      );
      leaves.push(
        transformGeom(buildEllipsoid(c.sx, 0.016, c.sz, 6, 10, 0, 0, 0), c.rx, c.ry, 0, c.tx, c.ty, c.tz),
      );
    }
    addPrimitive(doc, buffer, mesh, mergeGeoms(stems), stemMat);
    addPrimitive(doc, buffer, mesh, mergeGeoms(leaves), leafMat);
  } else if (itemId === 'item_rose_vase') {
    const standMat = createMat(doc, 'RoseStand', '#8c5a34', 0.65, 0.04);
    const vaseMat = createMat(doc, 'CrystalVase', '#cdeeff', 0.15, 0.12);
    const stemMat = createMat(doc, 'RoseStem', '#2d6a4f', 0.65, 0.02);
    const roseMat = createMat(doc, 'RoseRed', '#d62828', 0.45, 0.04);
    // Pedestal side stand so bouquet sits at realistic living-room height (0..0.95m)
    addPrimitive(doc, buffer, mesh, mergeGeoms([
      buildCylinder(0.2, 0.22, 0.04, 12, 0, 0.02, 0),
      buildCylinder(0.04, 0.05, 0.52, 10, 0, 0.3, 0),
      buildCylinder(0.21, 0.21, 0.04, 12, 0, 0.58, 0),
    ]), standMat);
    addPrimitive(doc, buffer, mesh, buildCylinder(0.11, 0.09, 0.26, 12, 0, 0.73, 0), vaseMat);
    const stems = [];
    const blooms = [];
    const pts = [[0, 0], [-0.07, 0.05], [0.07, 0.05], [-0.06, -0.06], [0.06, -0.06], [0, 0.08]];
    for (const [px, pz] of pts) {
      stems.push(buildCylinder(0.01, 0.012, 0.22, 6, px * 0.7, 0.88, pz * 0.7));
      blooms.push(buildEllipsoid(0.048, 0.044, 0.048, 8, 8, px, 1.0, pz));
    }
    addPrimitive(doc, buffer, mesh, mergeGeoms(stems), stemMat);
    addPrimitive(doc, buffer, mesh, mergeGeoms(blooms), roseMat);
  } else if (itemId === 'item_ficus_tree') {
    const basketMat = createMat(doc, 'WovenBasket', '#c68b59', 0.85, 0.02);
    const trunkMat = createMat(doc, 'TreeTrunk', '#7f4f24', 0.82, 0.02);
    const canopyMat = createMat(doc, 'OliveLeaf', '#588157', 0.72, 0.02);
    const canopyLight = createMat(doc, 'OliveLeafLight', '#74a57f', 0.72, 0.02);
    addPrimitive(doc, buffer, mesh, buildCylinder(0.25, 0.19, 0.38, 14, 0, 0.19, 0), basketMat);
    addPrimitive(doc, buffer, mesh, mergeGeoms([
      buildCylinder(0.04, 0.06, 0.95, 8, 0, 0.78, 0),
      transformGeom(buildCylinder(0.022, 0.035, 0.45, 6, 0, 0, 0), 0.3, 0, 0.45, -0.14, 1.15, 0.06),
      transformGeom(buildCylinder(0.022, 0.035, 0.45, 6, 0, 0, 0), -0.25, 0, -0.45, 0.14, 1.18, -0.05),
    ]), trunkMat);
    addPrimitive(doc, buffer, mesh, mergeGeoms([
      buildEllipsoid(0.32, 0.26, 0.32, 8, 10, 0, 1.44, 0),
      buildEllipsoid(0.24, 0.2, 0.24, 8, 10, -0.22, 1.32, 0.1),
    ]), canopyMat);
    addPrimitive(doc, buffer, mesh, mergeGeoms([
      buildEllipsoid(0.24, 0.2, 0.24, 8, 10, 0.22, 1.36, -0.08),
      buildEllipsoid(0.22, 0.18, 0.22, 8, 10, 0.04, 1.62, 0.04),
    ]), canopyLight);
  } else if (itemId === 'item_orchid') {
    const potMat = createMat(doc, 'PorcelainPot', '#f8f9fa', 0.28, 0.08);
    const leafMat = createMat(doc, 'OrchidLeaf', '#2d6a4f', 0.45, 0.04);
    const petalMat = createMat(doc, 'OrchidWhite', '#fff5f8', 0.55, 0.02);
    const heartMat = createMat(doc, 'OrchidCenter', '#d63384', 0.45, 0.03);
    addPrimitive(doc, buffer, mesh, buildCylinder(0.18, 0.14, 0.24, 14, 0, 0.12, 0), potMat);
    addPrimitive(doc, buffer, mesh, mergeGeoms([
      transformGeom(buildEllipsoid(0.14, 0.018, 0.06, 6, 8, 0, 0, 0), 0.25, 0.4, 0, 0.08, 0.27, 0.06),
      transformGeom(buildEllipsoid(0.14, 0.018, 0.06, 6, 8, 0, 0, 0), 0.25, -0.6, 0, -0.08, 0.27, 0.06),
      buildCylinder(0.01, 0.014, 0.56, 6, -0.05, 0.5, 0),
      buildCylinder(0.01, 0.014, 0.5, 6, 0.05, 0.47, 0.02),
    ]), leafMat);
    addPrimitive(doc, buffer, mesh, mergeGeoms([
      buildEllipsoid(0.055, 0.05, 0.024, 6, 8, -0.06, 0.72, 0.04),
      buildEllipsoid(0.05, 0.046, 0.024, 6, 8, -0.08, 0.6, 0.06),
      buildEllipsoid(0.055, 0.05, 0.024, 6, 8, 0.06, 0.67, 0.05),
      buildEllipsoid(0.05, 0.046, 0.024, 6, 8, 0.08, 0.55, 0.06),
    ]), petalMat);
    addPrimitive(doc, buffer, mesh, mergeGeoms([
      buildEllipsoid(0.022, 0.02, 0.022, 6, 6, -0.06, 0.72, 0.06),
      buildEllipsoid(0.022, 0.02, 0.022, 6, 6, 0.06, 0.67, 0.07),
    ]), heartMat);
  } else if (itemId === 'item_smart_tv') {
    const walnutMat = createMat(doc, 'TvWalnut', '#8d5b36', 0.62, 0.05);
    const doorMat = createMat(doc, 'TvDoor', '#b07d4f', 0.68, 0.03);
    const bezelMat = createMat(doc, 'TvBezel', '#1b1e24', 0.3, 0.45);
    const screenMat = createMat(doc, 'TvScreen', '#1d3557', 0.12, 0.2);
    const glowMat = createMat(doc, 'TvGlow', '#4cc9f0', 0.15, 0.1);
    // Tapered legs at y=0 + walnut lowboard console
    addPrimitive(doc, buffer, mesh, mergeGeoms([
      buildCylinder(0.028, 0.02, 0.16, 8, -0.76, 0.08, -0.2),
      buildCylinder(0.028, 0.02, 0.16, 8, 0.76, 0.08, -0.2),
      buildCylinder(0.028, 0.02, 0.16, 8, -0.76, 0.08, 0.2),
      buildCylinder(0.028, 0.02, 0.16, 8, 0.76, 0.08, 0.2),
      buildBox(1.66, 0.34, 0.48, 0, 0.33, 0),
    ]), walnutMat);
    addPrimitive(doc, buffer, mesh, mergeGeoms([
      buildBox(0.5, 0.26, 0.03, -0.52, 0.33, 0.245),
      buildBox(0.5, 0.26, 0.03, 0.52, 0.33, 0.245),
    ]), doorMat);
    // Soundbar + TV Stand + Bezel
    addPrimitive(doc, buffer, mesh, mergeGeoms([
      buildBox(0.9, 0.06, 0.09, 0, 0.53, 0.14),
      buildBox(0.52, 0.03, 0.24, 0, 0.515, -0.05),
      buildBox(0.14, 0.16, 0.06, 0, 0.61, -0.06),
      buildBox(1.44, 0.84, 0.05, 0, 1.04, -0.04),
    ]), bezelMat);
    addPrimitive(doc, buffer, mesh, buildBox(1.36, 0.76, 0.02, 0, 1.04, -0.01), screenMat);
    addPrimitive(doc, buffer, mesh, mergeGeoms([
      buildBox(1.1, 0.08, 0.015, 0, 1.15, 0.005),
      buildBox(0.65, 0.14, 0.015, -0.25, 0.96, 0.005),
    ]), glowMat);
  } else if (itemId === 'item_gaming_pc') {
    const deskOak = createMat(doc, 'DeskOak', '#b07d4f', 0.65, 0.04);
    const metalBlack = createMat(doc, 'DeskMetal', '#23272f', 0.38, 0.55);
    const monitorScreen = createMat(doc, 'PcScreen', '#2b4c7e', 0.15, 0.15);
    const rgbMat = createMat(doc, 'PcRgb', '#06d6a0', 0.2, 0.1);
    const chairMat = createMat(doc, 'ChairFabric', '#e07a5f', 0.78, 0.02);
    // Metal legs at y=0 + Oak tabletop
    addPrimitive(doc, buffer, mesh, mergeGeoms([
      buildBox(0.05, 0.72, 0.62, -0.64, 0.36, -0.04),
      buildBox(0.05, 0.72, 0.62, 0.64, 0.36, -0.04),
      // Monitor stand + back, PC tower case, keyboard, chair base
      buildBox(0.24, 0.02, 0.16, -0.1, 0.77, -0.18),
      buildBox(0.06, 0.22, 0.04, -0.1, 0.88, -0.2),
      buildBox(0.76, 0.38, 0.04, -0.1, 1.06, -0.16),
      buildBox(0.22, 0.42, 0.42, 0.48, 0.97, -0.08),
      buildBox(0.4, 0.02, 0.14, -0.12, 0.77, 0.08),
      buildCylinder(0.035, 0.035, 0.32, 8, -0.1, 0.22, 0.34),
      buildBox(0.46, 0.04, 0.06, -0.1, 0.02, 0.34),
      buildBox(0.06, 0.04, 0.46, -0.1, 0.02, 0.34),
    ]), metalBlack);
    addPrimitive(doc, buffer, mesh, buildBox(1.38, 0.05, 0.72, 0, 0.735, -0.04), deskOak);
    addPrimitive(doc, buffer, mesh, buildBox(0.71, 0.33, 0.02, -0.1, 1.06, -0.135), monitorScreen);
    addPrimitive(doc, buffer, mesh, mergeGeoms([
      buildBox(0.02, 0.34, 0.02, 0.375, 0.97, 0.135),
      buildBox(0.36, 0.015, 0.02, -0.12, 0.785, 0.08),
    ]), rgbMat);
    addPrimitive(doc, buffer, mesh, mergeGeoms([
      buildBox(0.42, 0.08, 0.4, -0.1, 0.42, 0.34),
      buildBox(0.4, 0.44, 0.08, -0.1, 0.66, 0.5),
    ]), chairMat);
  } else if (itemId === 'item_record_player') {
    const walnutMat = createMat(doc, 'VinylWalnut', '#8d5b36', 0.64, 0.05);
    const vinylBlack = createMat(doc, 'VinylBlack', '#1a1a1d', 0.22, 0.35);
    const brassMat = createMat(doc, 'BrassTonearm', '#e9c46a', 0.25, 0.8);
    const sleeveRed = createMat(doc, 'SleeveCoral', '#e07a5f', 0.7, 0.02);
    const sleeveTeal = createMat(doc, 'SleeveTeal', '#2a9d8f', 0.7, 0.02);
    // Console stand at y=0
    addPrimitive(doc, buffer, mesh, mergeGeoms([
      buildCylinder(0.025, 0.018, 0.24, 8, -0.4, 0.12, -0.2),
      buildCylinder(0.025, 0.018, 0.24, 8, 0.4, 0.12, -0.2),
      buildCylinder(0.025, 0.018, 0.24, 8, -0.4, 0.12, 0.2),
      buildCylinder(0.025, 0.018, 0.24, 8, 0.4, 0.12, 0.2),
      buildBox(0.92, 0.42, 0.48, 0, 0.45, 0),
      // Turntable plinth + 2 speakers
      buildBox(0.44, 0.07, 0.34, -0.16, 0.695, 0),
      buildBox(0.18, 0.28, 0.22, 0.32, 0.8, -0.06),
    ]), walnutMat);
    addPrimitive(doc, buffer, mesh, mergeGeoms([
      buildCylinder(0.13, 0.13, 0.015, 16, -0.18, 0.74, 0),
      buildCylinder(0.06, 0.06, 0.012, 12, 0.32, 0.85, 0.055),
      buildCylinder(0.045, 0.045, 0.012, 10, 0.32, 0.73, 0.055),
    ]), vinylBlack);
    addPrimitive(doc, buffer, mesh, mergeGeoms([
      buildCylinder(0.024, 0.024, 0.022, 8, -0.18, 0.752, 0),
      buildBox(0.015, 0.015, 0.16, 0, 0.755, -0.02),
    ]), brassMat);
    addPrimitive(doc, buffer, mesh, buildBox(0.08, 0.28, 0.34, -0.22, 0.42, 0.1), sleeveRed);
    addPrimitive(doc, buffer, mesh, buildBox(0.08, 0.28, 0.34, -0.1, 0.42, 0.1), sleeveTeal);
  } else if (itemId === 'item_floor_lamp') {
    const marbleMat = createMat(doc, 'LampMarble', '#f1f0ea', 0.3, 0.08);
    const brassMat = createMat(doc, 'LampBrass', '#d4a373', 0.22, 0.82);
    const shadeMat = createMat(doc, 'LampShade', '#fff5dc', 0.78, 0.02);
    const bulbMat = createMat(doc, 'LampBulb', '#ffe066', 0.2, 0.05);
    addPrimitive(doc, buffer, mesh, buildCylinder(0.18, 0.19, 0.07, 16, 0, 0.035, -0.1), marbleMat);
    addPrimitive(doc, buffer, mesh, mergeGeoms([
      buildCylinder(0.018, 0.022, 1.35, 8, 0, 0.72, -0.1),
      transformGeom(buildCylinder(0.016, 0.018, 0.52, 8, 0, 0, 0), 0.78, 0, 0, 0, 1.54, 0.06),
    ]), brassMat);
    addPrimitive(doc, buffer, mesh, buildCylinder(0.14, 0.21, 0.22, 16, 0, 1.56, 0.22), shadeMat);
    addPrimitive(doc, buffer, mesh, buildEllipsoid(0.055, 0.06, 0.055, 8, 8, 0, 1.48, 0.22), bulbMat);
  } else if (itemId === 'item_clothes_rack') {
    const oakMat = createMat(doc, 'RackOak', '#b07d4f', 0.68, 0.04);
    const brassMat = createMat(doc, 'RackBrass', '#e9c46a', 0.24, 0.82);
    const teeCoral = createMat(doc, 'HangCoral', '#e07a5f', 0.75, 0.02);
    const teeMint = createMat(doc, 'HangMint', '#74c69d', 0.75, 0.02);
    const teeNavy = createMat(doc, 'HangNavy', '#3d5a80', 0.75, 0.02);
    addPrimitive(doc, buffer, mesh, mergeGeoms([
      buildBox(1.16, 0.04, 0.44, 0, 0.14, 0),
      transformGeom(buildBox(0.05, 1.62, 0.05, 0, 0, 0), 0.14, 0, 0, -0.54, 0.8, -0.1),
      transformGeom(buildBox(0.05, 1.62, 0.05, 0, 0, 0), -0.14, 0, 0, -0.54, 0.8, 0.1),
      transformGeom(buildBox(0.05, 1.62, 0.05, 0, 0, 0), 0.14, 0, 0, 0.54, 0.8, -0.1),
      transformGeom(buildBox(0.05, 1.62, 0.05, 0, 0, 0), -0.14, 0, 0, 0.54, 0.8, 0.1),
      buildBox(0.05, 0.14, 0.46, -0.54, 0.07, 0),
      buildBox(0.05, 0.14, 0.46, 0.54, 0.07, 0),
    ]), oakMat);
    addPrimitive(doc, buffer, mesh, transformGeom(buildCylinder(0.02, 0.02, 1.14, 8, 0, 0, 0), 0, 0, Math.PI / 2, 0, 1.5, 0), brassMat);
    addPrimitive(doc, buffer, mesh, buildBox(0.16, 0.56, 0.28, -0.28, 1.12, 0), teeCoral);
    addPrimitive(doc, buffer, mesh, buildBox(0.16, 0.62, 0.28, 0.0, 1.09, 0), teeMint);
    addPrimitive(doc, buffer, mesh, buildBox(0.16, 0.58, 0.28, 0.28, 1.11, 0), teeNavy);
  } else if (itemId === 'item_full_mirror') {
    const oakMat = createMat(doc, 'MirrorOak', '#9c6644', 0.65, 0.04);
    const glassMat = createMat(doc, 'MirrorGlass', '#d8f3ff', 0.08, 0.85);
    addPrimitive(doc, buffer, mesh, mergeGeoms([
      // Leaning frame + kickstand resting cleanly at y = 0.00
      transformGeom(buildBox(0.56, 1.62, 0.05, 0, 0, 0), -0.06, 0, 0, 0, 0.82, 0.02),
      transformGeom(buildBox(0.04, 1.25, 0.04, 0, 0, 0), 0.28, 0, 0, -0.2, 0.6, -0.18),
      transformGeom(buildBox(0.04, 1.25, 0.04, 0, 0, 0), 0.28, 0, 0, 0.2, 0.6, -0.18),
    ]), oakMat);
    addPrimitive(
      doc,
      buffer,
      mesh,
      transformGeom(buildBox(0.46, 1.5, 0.02, 0, 0, 0), -0.06, 0, 0, 0, 0.82, 0.045),
      glassMat,
    );
  } else {
    // item_dresser: 4-drawer walnut dresser with brass pulls & small tabletop mirror/candle
    const walnutMat = createMat(doc, 'DresserWalnut', '#8d5b36', 0.64, 0.05);
    const drawerFront = createMat(doc, 'DrawerFront', '#b07d4f', 0.68, 0.03);
    const brassMat = createMat(doc, 'DrawerBrass', '#e9c46a', 0.25, 0.82);
    const candleMat = createMat(doc, 'DresserCandle', '#fff8ee', 0.45, 0.04);
    addPrimitive(doc, buffer, mesh, mergeGeoms([
      buildCylinder(0.028, 0.02, 0.14, 8, -0.5, 0.07, -0.2),
      buildCylinder(0.028, 0.02, 0.14, 8, 0.5, 0.07, -0.2),
      buildCylinder(0.028, 0.02, 0.14, 8, -0.5, 0.07, 0.2),
      buildCylinder(0.028, 0.02, 0.14, 8, 0.5, 0.07, 0.2),
      buildBox(1.12, 0.76, 0.5, 0, 0.52, 0),
    ]), walnutMat);
    addPrimitive(doc, buffer, mesh, mergeGeoms([
      buildBox(0.48, 0.3, 0.03, -0.26, 0.7, 0.255),
      buildBox(0.48, 0.3, 0.03, 0.26, 0.7, 0.255),
      buildBox(0.48, 0.3, 0.03, -0.26, 0.34, 0.255),
      buildBox(0.48, 0.3, 0.03, 0.26, 0.34, 0.255),
    ]), drawerFront);
    addPrimitive(doc, buffer, mesh, mergeGeoms([
      buildBox(0.14, 0.02, 0.025, -0.26, 0.7, 0.28),
      buildBox(0.14, 0.02, 0.025, 0.26, 0.7, 0.28),
      buildBox(0.14, 0.02, 0.025, -0.26, 0.34, 0.28),
      buildBox(0.14, 0.02, 0.025, 0.26, 0.34, 0.28),
    ]), brassMat);
    addPrimitive(doc, buffer, mesh, buildCylinder(0.05, 0.05, 0.11, 10, -0.3, 0.955, 0.04), candleMat);
  }

  scene.addChild(doc.createNode(`MallItemNode_${itemId}`).setMesh(mesh));
  return doc;
}

async function main() {
  const io = new NodeIO()
    .registerExtensions([KHRDracoMeshCompression])
    .registerDependencies({
      'draco3d.encoder': await draco3d.createEncoderModule(),
      'draco3d.decoder': await draco3d.createDecoderModule(),
    });

  const jobs = [
    // 5 Selectable Rigged Player Characters (Idle, Walk, Interact, Sleep)
    { file: 'char_cat.glb', build: () => buildRiggedCharacter('cat') },
    { file: 'char_dog.glb', build: () => buildRiggedCharacter('dog') },
    { file: 'char_bubu.glb', build: () => buildRiggedCharacter('bubu') },
    { file: 'char_dudu.glb', build: () => buildRiggedCharacter('dudu') },
    { file: 'char_chick.glb', build: () => buildRiggedCharacter('chick') },
    // 2 Kitchen Stations (station_fridge.glb now comes from CC0 house_interior_pack)
    { file: 'station_cutting_board.glb', build: buildCuttingBoardDocument },
    { file: 'station_stove.glb', build: buildStoveDocument },
    // 9 Sculpted Food Ingredients
    { file: 'food_domates.glb', build: () => buildFoodDocument('domates') },
    { file: 'food_biber.glb', build: () => buildFoodDocument('biber') },
    { file: 'food_yumurta.glb', build: () => buildFoodDocument('yumurta') },
    { file: 'food_mantar.glb', build: () => buildFoodDocument('mantar') },
    { file: 'food_makarna.glb', build: () => buildFoodDocument('makarna') },
    { file: 'food_krema.glb', build: () => buildFoodDocument('krema') },
    { file: 'food_cilek.glb', build: () => buildFoodDocument('cilek') },
    { file: 'food_un.glb', build: () => buildFoodDocument('un') },
    { file: 'food_sut.glb', build: () => buildFoodDocument('sut') },
    // 3 Walkable 3D Market Stalls
    { file: 'market_produce.glb', build: buildMarketProduceStall },
    { file: 'market_dairy.glb', build: buildMarketDairyChiller },
    { file: 'market_pantry.glb', build: buildMarketPantryShelf },
    // Restaurant NPCs (Waiter + 3 Guests), Bistro Table & 3 Cooked Service Dishes
    { file: 'waiter.glb', build: () => buildRiggedCharacter('waiter') },
    { file: 'cust_fox.glb', build: () => buildRiggedCharacter('cust_fox') },
    { file: 'cust_bunny.glb', build: () => buildRiggedCharacter('cust_bunny') },
    { file: 'cust_bear.glb', build: () => buildRiggedCharacter('cust_bear') },
    { file: 'restaurant_table.glb', build: buildRestaurantTableDocument },
    { file: 'dish_menemen.glb', build: () => buildCookedDishDocument('menemen') },
    { file: 'dish_mantarli_makarna.glb', build: () => buildCookedDishDocument('mantarli_makarna') },
    { file: 'dish_pankek.glb', build: () => buildCookedDishDocument('pankek') },
    // Couple Home Wardrobe, Street Vehicles/Bench & Procedural Mall Items
    // (home_double_bed, monstera, rose_vase, ficus_tree, orchid, floor_lamp, full_mirror, dresser now use CC0 house_interior_pack)
    { file: 'home_wardrobe.glb', build: buildHomeWardrobeDocument },
    { file: 'ext_prop_car_sedan.glb', build: () => buildStreetCarDocument('sedan') },
    { file: 'ext_prop_car_suv.glb', build: () => buildStreetCarDocument('suv') },
    { file: 'ext_prop_bench.glb', build: buildStreetBenchDocument },
    { file: 'item_smart_tv.glb', build: () => buildMallItemDocument('item_smart_tv') },
    { file: 'item_gaming_pc.glb', build: () => buildMallItemDocument('item_gaming_pc') },
    { file: 'item_record_player.glb', build: () => buildMallItemDocument('item_record_player') },
    { file: 'item_clothes_rack.glb', build: () => buildMallItemDocument('item_clothes_rack') },
  ];

  const charsOnly = process.argv.includes('--chars-only');
  const activeJobs = charsOnly ? jobs.filter((j) => j.file.startsWith('char_')) : jobs;

  for (const job of activeJobs) {
    const doc = job.build();
    doc
      .createExtension(KHRDracoMeshCompression)
      .setRequired(true)
      .setEncoderOptions({
        method: KHRDracoMeshCompression.EncoderMethod.EDGEBREAKER,
        encodeSpeed: 5,
        decodeSpeed: 5,
      });

    const outPath = path.join(MODELS_DIR, job.file);
    await io.write(outPath, doc);
    const bytes = fs.statSync(outPath).size;
    console.log(`Generated ${job.file} (${(bytes / 1024).toFixed(1)} KB, Draco)`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
