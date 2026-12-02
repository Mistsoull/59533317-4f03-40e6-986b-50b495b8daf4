import * as THREE from 'three';
import { TSHIRTS, type TshirtId } from '../../config/tshirts';

const textureCache = new Map<TshirtId, THREE.CanvasTexture>();

function buildTshirtCanvasTexture(tshirtId: TshirtId): THREE.CanvasTexture {
  const def = TSHIRTS[tshirtId] ?? TSHIRTS.white_ugurcan;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Base cotton fill + subtle woven fabric grain
  ctx.fillStyle = def.baseColor;
  ctx.fillRect(0, 0, 512, 512);

  ctx.fillStyle = tshirtId === 'plain_black' || tshirtId === 'chef_gold'
    ? 'rgba(255,255,255,0.03)'
    : 'rgba(120,90,60,0.025)';
  for (let y = 0; y < 512; y += 8) {
    ctx.fillRect(0, y, 512, 2);
  }

  // Subtle collar shadow along top edge
  ctx.fillStyle = def.collarColor;
  ctx.beginPath();
  ctx.ellipse(256, 0, 118, 42, 0, 0, Math.PI);
  ctx.fill();

  if (def.text) {
    ctx.fillStyle = def.textColor ?? '#111111';
    ctx.font = '900 84px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(def.text, 256, 255, 430);
  } else if (def.emblem === 'heart') {
    ctx.fillStyle = def.textColor ?? '#e63946';
    ctx.font = '900 130px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('❤', 230, 245);
    ctx.fillStyle = '#e07a5f';
    ctx.font = '900 86px system-ui, sans-serif';
    ctx.fillText('❤', 298, 280);
  } else if (def.emblem === 'pocket') {
    ctx.strokeStyle = def.textColor ?? '#1b4332';
    ctx.lineWidth = 8;
    ctx.fillStyle = '#8fd8b8';
    ctx.fillRect(285, 195, 92, 96);
    ctx.strokeRect(285, 195, 92, 96);
  } else if (def.emblem === 'star') {
    ctx.fillStyle = def.textColor ?? '#f59e0b';
    ctx.font = '900 130px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('★', 256, 248);
    ctx.font = '800 42px system-ui, sans-serif';
    ctx.fillText('CHEF', 256, 336);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.flipY = false; // glTF TEXCOORD_0 uses top-left origin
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
