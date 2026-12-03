import * as THREE from 'three';
import { TSHIRTS, type TshirtId } from '../../config/tshirts';

const textureCache = new Map<TshirtId, THREE.CanvasTexture>();

function buildTshirtCanvasTexture(tshirtId: TshirtId): THREE.CanvasTexture {
  const def = TSHIRTS[tshirtId] ?? TSHIRTS.white_ugurcan;
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Base cotton fill across full 360° wrap + subtle woven knit grain
  ctx.fillStyle = def.baseColor;
  ctx.fillRect(0, 0, 1024, 512);

  const isDark = tshirtId === 'plain_black' || tshirtId === 'chef_gold';
  ctx.fillStyle = isDark ? 'rgba(255,255,255,0.03)' : 'rgba(120,90,60,0.025)';
  for (let y = 0; y < 512; y += 8) {
    ctx.fillRect(0, y, 1024, 2);
  }

  // Subtle double bottom hem stitch
  ctx.fillStyle = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(90,70,50,0.08)';
  ctx.fillRect(0, 488, 1024, 2);
  ctx.fillRect(0, 495, 1024, 2);

  // Subtle ribbed neckline band along top edge (v=0..0.07)
  ctx.fillStyle = def.collarColor;
  ctx.fillRect(0, 0, 1024, 26);

  // Front chest graphic centered strictly around u=0.5 (x=512), safe width ~220px
  if (def.text) {
    ctx.fillStyle = def.textColor ?? '#111111';
    ctx.font = '900 44px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(def.text, 512, 245, 220);
  } else if (def.emblem === 'heart') {
    ctx.fillStyle = def.textColor ?? '#e63946';
    ctx.font = '900 76px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('❤', 494, 238);
    ctx.fillStyle = '#e07a5f';
    ctx.font = '900 50px system-ui, sans-serif';
    ctx.fillText('❤', 536, 262);
  } else if (def.emblem === 'pocket') {
    ctx.strokeStyle = def.textColor ?? '#1b4332';
    ctx.lineWidth = 5;
    ctx.fillStyle = '#8fd8b8';
    ctx.fillRect(534, 185, 56, 62);
    ctx.strokeRect(534, 185, 56, 62);
  } else if (def.emblem === 'star') {
    ctx.fillStyle = def.textColor ?? '#f59e0b';
    ctx.font = '900 78px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('★', 512, 224);
    ctx.font = '800 28px system-ui, sans-serif';
    ctx.fillText('CHEF', 512, 290);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.flipY = false; // glTF TEXCOORD_0 uses top-left origin
  tex.wrapS = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function getTshirtFrontTexture(tshirtId: TshirtId): THREE.CanvasTexture {
  const cached = textureCache.get(tshirtId);
  if (cached) return cached;
  const created = buildTshirtCanvasTexture(tshirtId);
  textureCache.set(tshirtId, created);
  return created;
}
