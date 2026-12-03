import * as THREE from 'three';
import { getAtmospherePalette, type TimeSlot } from '../../domain/atmosphere';
import type { Language } from '../../store/useLanguageStore';
import type { ThemeMode } from '../../store/useThemeStore';

export type StreetSignId =
  | 'mall'
  | 'pharmacy'
  | 'pharmacy_cross'
  | 'restaurant'
  | 'market'
  | 'cafe'
  | 'bakery'
  | 'bookstore'
  | 'home'
  | 'mall_florist'
  | 'mall_tech'
  | 'mall_clothing'
  | 'mall_cafe_bakery'
  | 'mall_jewelry'
  | 'mall_bookshop'
  | 'mall_gelato'
  | 'mall_sports'
  | 'mall_cosmetics'
  | 'mall_arcade'
  | 'mall_home_living'
  | 'mall_terrace_cafe'
  | 'mall_kfc'
  | 'mall_mcdonalds';

interface SignSpec {
  trTitle: string;
  deTitle: string;
  trSub?: string;
  deSub?: string;
  bg: string;
  bgBottom?: string;
  border: string;
  fg: string;
  subFg?: string;
  badge?: string;
}

const SIGN_SPECS: Record<StreetSignId, SignSpec> = {
  mall: {
    trTitle: 'BİZİM AVM',
    deTitle: 'EINKAUFSZENTRUM',
    trSub: 'ÇİÇEK · TEKNOLOJİ · MODA',
    deSub: 'BLUMEN · TECHNIK · MODE',
    bg: '#102247',
    bgBottom: '#1c3b73',
    border: '#eab308',
    fg: '#fef9c3',
    subFg: '#bae6fd',
  },
  pharmacy: {
    trTitle: 'ECZANE',
    deTitle: 'APOTHEKE',
    trSub: 'SAĞLIK & BAKIM',
    deSub: 'GESUNDHEIT',
    bg: '#ffffff',
    bgBottom: '#f8fafc',
    border: '#dc2626',
    fg: '#dc2626',
    subFg: '#334155',
    badge: 'E',
  },
  pharmacy_cross: {
    trTitle: 'E',
    deTitle: 'A',
    bg: '#ffffff',
    border: '#dc2626',
    fg: '#dc2626',
  },
  restaurant: {
    trTitle: 'BİZİM DÜKKAN',
    deTitle: 'UNSER LADEN',
    trSub: 'EV YAPIMI BİSTRO',
    deSub: 'HAUSGEMACHTES BISTRO',
    bg: '#3f2314',
    bgBottom: '#29160c',
    border: '#d97706',
    fg: '#fef3c7',
    subFg: '#fcd34d',
  },
  market: {
    trTitle: 'MAHALLE MARKETİ',
    deTitle: 'NACHBARSCHAFTSMARKT',
    trSub: 'TAZE MANAV & ŞARKÜTERİ',
    deSub: 'FRISCHES OBST & MEHR',
    bg: '#14532d',
    bgBottom: '#166534',
    border: '#86efac',
    fg: '#ffffff',
    subFg: '#bbf7d0',
  },
  cafe: {
    trTitle: 'KÖŞE KAFE',
    deTitle: 'ECKEN-CAFÉ',
    trSub: 'ESPRESSO · TATLI',
    deSub: 'ESPRESSO · KUCHEN',
    bg: '#432818',
    bgBottom: '#2c180e',
    border: '#ddb892',
    fg: '#fff8ee',
    subFg: '#e6ccb2',
  },
  bakery: {
    trTitle: 'MAHALLE FIRINI',
    deTitle: 'BÄCKEREI',
    trSub: 'SICAK EKMEK & POĞAÇA',
    deSub: 'FRISCHES BROT',
    bg: '#78350f',
    bgBottom: '#92400e',
    border: '#fde68a',
    fg: '#fffbeb',
    subFg: '#fde68a',
  },
  bookstore: {
    trTitle: 'KİTAPÇI',
    deTitle: 'BUCHLADEN',
    trSub: 'ROMAN · DERGİ · KAHVE',
    deSub: 'BÜCHER & MEHR',
    bg: '#581c2e',
    bgBottom: '#3e1220',
    border: '#f2cc8f',
    fg: '#fff7ed',
    subFg: '#f2cc8f',
  },
  home: {
    trTitle: 'EVİMİZ · No: 12',
    deTitle: 'ZUHAUSE · Nr. 12',
    bg: '#fff8ed',
    border: '#9c6644',
    fg: '#4a2c18',
  },
  mall_florist: {
    trTitle: '🌸 BOTANİK ÇİÇEKÇİ',
    deTitle: '🌸 BLUMEN-ATELIER',
    trSub: 'SALON BİTKİLERİ & ORKİDE',
    deSub: 'ZIMMERPFLANZEN & ROSEN',
    bg: '#14532d',
    bgBottom: '#166534',
    border: '#86efac',
    fg: '#ffffff',
    subFg: '#dcfce7',
  },
  mall_tech: {
    trTitle: '💻 TECH ZONE',
    deTitle: '💻 TECH ZONE',
    trSub: 'SMART TV · PC · Hİ-Fİ',
    deSub: 'SMART TV · PC · AUDIO',
    bg: '#0f172a',
    bgBottom: '#1e3a8a',
    border: '#60a5fa',
    fg: '#f0f9ff',
    subFg: '#93c5fd',
  },
  mall_clothing: {
    trTitle: '👕 MODA BUTİK',
    deTitle: '👕 MODE-BOUTIQUE',
    trSub: 'TİŞÖRT · AYNA · MOBİLYA',
    deSub: 'SHIRTS · SPIEGEL · MÖBEL',
    bg: '#831843',
    bgBottom: '#9d174d',
    border: '#fbcfe8',
    fg: '#fff1f2',
    subFg: '#fce7f3',
  },
  mall_cafe_bakery: {
    trTitle: '🥐 KAFE & PASTANE',
    deTitle: '🥐 CAFÉ & KONDITOREI',
    trSub: 'KAHVE · KRUVASAN · PASTA',
    deSub: 'KAFFEE · CROISSANT · TORTE',
    bg: '#451a03',
    bgBottom: '#78350f',
    border: '#fcd34d',
    fg: '#fef3c7',
    subFg: '#fde68a',
  },
  mall_jewelry: {
    trTitle: '💎 SAAT & TAKI',
    deTitle: '💎 SCHMUCK & UHREN',
    trSub: 'ALTIN · PIRLANTA · SAAT',
    deSub: 'GOLD · DIAMANTEN · UHREN',
    bg: '#1e1b4b',
    bgBottom: '#312e81',
    border: '#fde047',
    fg: '#fef9c3',
    subFg: '#c7d2fe',
  },
  mall_bookshop: {
    trTitle: '📚 KİTAP & KIRTASİYE',
    deTitle: '📚 BUCHHANDLUNG',
    trSub: 'ROMAN · DEFTER · HEDİYE',
    deSub: 'BÜCHER · PAPETERIE',
    bg: '#3f2e26',
    bgBottom: '#5c4033',
    border: '#fed7aa',
    fg: '#fff7ed',
    subFg: '#ffedd5',
  },
  mall_gelato: {
    trTitle: '🍨 GELATO & TATLI',
    deTitle: '🍨 EISDIELE GELATO',
    trSub: 'DONDURMA · WAFFLE',
    deSub: 'EIS · WAFFELN',
    bg: '#881337',
    bgBottom: '#be123c',
    border: '#fda4af',
    fg: '#fff1f2',
    subFg: '#ffe4e6',
  },
  mall_sports: {
    trTitle: '👟 SPOR & AYAKKABI',
    deTitle: '👟 SPORT & SNEAKER',
    trSub: 'KOŞU · SNEAKER · FİTNESS',
    deSub: 'LAUFEN · SNEAKER · FITNESS',
    bg: '#0c4a6e',
    bgBottom: '#0369a1',
    border: '#7dd3fc',
    fg: '#f0f9ff',
    subFg: '#bae6fd',
  },
  mall_cosmetics: {
    trTitle: '💄 KOZMETİK & PARFÜM',
    deTitle: '💄 PARFÜMERIE',
    trSub: 'PARFÜM · CİLT BAKIMI',
    deSub: 'PARFÜM · KOSMETIK',
    bg: '#581c87',
    bgBottom: '#7e22ce',
    border: '#e9d5ff',
    fg: '#faf5ff',
    subFg: '#f3e8ff',
  },
  mall_arcade: {
    trTitle: '🕹️ OYUN & ARCADE',
    deTitle: '🕹️ SPIELHALLE',
    trSub: 'RETRO · SİMÜLATÖR',
    deSub: 'RETRO · AUTOMATEN',
    bg: '#172554',
    bgBottom: '#1e40af',
    border: '#22d3ee',
    fg: '#ecfeff',
    subFg: '#67e8f9',
  },
  mall_home_living: {
    trTitle: '🛋️ EV & YAŞAM',
    deTitle: '🛋️ WOHNEN & DEKO',
    trSub: 'KOLTUK · DEKOR · AYDINLATMA',
    deSub: 'SOFA · DEKO · LEUCHTEN',
    bg: '#365314',
    bgBottom: '#4d7c0f',
    border: '#d9f99d',
    fg: '#f7fee7',
    subFg: '#ecfccb',
  },
  mall_terrace_cafe: {
    trTitle: '☕ TERAS KAFE',
    deTitle: '☕ TERRASSEN-CAFÉ',
    trSub: 'PANORAMA · ESPRESSO',
    deSub: 'PANORAMA · ESPRESSO',
    bg: '#134e4a',
    bgBottom: '#0f766e',
    border: '#99f6e4',
    fg: '#f0fdfa',
    subFg: '#ccfbf1',
  },
  mall_kfc: {
    trTitle: 'KFC',
    deTitle: 'KFC',
    trSub: "IT'S FINGER LICKIN' GOOD",
    deSub: "IT'S FINGER LICKIN' GOOD",
    bg: '#e4002b',
    bgBottom: '#b90022',
    border: '#ffffff',
    fg: '#ffffff',
    subFg: '#ffe4e6',
  },
  mall_mcdonalds: {
    trTitle: "McDonald's",
    deTitle: "McDonald's",
    trSub: "I'M LOVIN' IT",
    deSub: "I'M LOVIN' IT",
    bg: '#da291c',
    bgBottom: '#b71c1c',
    border: '#ffc72c',
    fg: '#ffc72c',
    subFg: '#fff3c4',
  },
};

const signCache = new Map<string, THREE.CanvasTexture>();
const skyCache = new Map<string, THREE.CanvasTexture>();
const awningCache = new Map<string, THREE.CanvasTexture>();
const sidewalkCache = new Map<string, THREE.CanvasTexture>();
const sidewalkBumpCache = new Map<string, THREE.CanvasTexture>();

export function getStreetSignTexture(id: StreetSignId, lang: Language): THREE.CanvasTexture {
  const key = `${id}:${lang}`;
  const existing = signCache.get(key);
  if (existing) return existing;

  const spec = SIGN_SPECS[id];
  const isSquare = id === 'pharmacy_cross';
  const width = isSquare ? 256 : 640;
  const height = isSquare ? 256 : spec.trSub ? 192 : 144;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, spec.bg);
  grad.addColorStop(1, spec.bgBottom ?? spec.bg);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = spec.border;
  ctx.lineWidth = isSquare ? 20 : 12;
  ctx.strokeRect(isSquare ? 14 : 10, isSquare ? 14 : 10, width - (isSquare ? 28 : 20), height - (isSquare ? 28 : 20));

  const title = lang === 'de' ? spec.deTitle : spec.trTitle;
  const sub = lang === 'de' ? spec.deSub : spec.trSub;

  if (id === 'mall_kfc') {
    // Classic KFC vertical red & white stripes framing bold center badge
    ctx.fillStyle = '#ffffff';
    for (let sx = 28; sx < width - 28; sx += 56) {
      ctx.fillRect(sx, 14, 24, height - 28);
    }
    ctx.fillStyle = '#e4002b';
    ctx.fillRect(140, 22, 360, height - 44);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 6;
    ctx.strokeRect(140, 22, 360, height - 44);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 76px "Arial Black", "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('KFC', width / 2, height * 0.43);
    ctx.fillStyle = '#fef2f2';
    ctx.font = '800 19px "Segoe UI", system-ui, sans-serif';
    ctx.fillText("IT'S FINGER LICKIN' GOOD", width / 2, height * 0.75);
  } else if (id === 'mall_mcdonalds') {
    // Iconic McDonald's Golden Arches "M" + bold wordmark
    ctx.strokeStyle = '#ffc72c';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(90, 128);
    ctx.quadraticCurveTo(118, 30, 146, 118);
    ctx.quadraticCurveTo(174, 30, 202, 128);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 58px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText("McDonald's", 232, height * 0.42);

    ctx.fillStyle = '#ffc72c';
    ctx.font = '800 22px "Segoe UI", system-ui, sans-serif';
    ctx.fillText("I'M LOVIN' IT", 235, height * 0.72);
  } else if (isSquare) {
    ctx.fillStyle = spec.fg;
    ctx.font = '900 176px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, width / 2, height / 2 + 6);
  } else {
    ctx.fillStyle = spec.fg;
    const fontSize = title.length > 16 ? 48 : title.length > 11 ? 56 : 66;
    ctx.font = `900 ${fontSize}px "Segoe UI", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, width / 2, sub ? height * 0.41 : height * 0.52);

    if (sub) {
      ctx.fillStyle = spec.subFg ?? spec.fg;
      ctx.font = '700 26px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(sub, width / 2, height * 0.74);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  signCache.set(key, tex);
  return tex;
}

export function getSkyGradientTexture(
  theme: ThemeMode,
  slot: TimeSlot = theme === 'dark' ? 'evening' : 'noon',
): THREE.CanvasTexture {
  const key = `${theme}:${slot}`;
  const existing = skyCache.get(key);
  if (existing) return existing;

  const palette = getAtmospherePalette(slot, theme);
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, palette.skyTop);
  grad.addColorStop(0.55, palette.skyMid);
  grad.addColorStop(1, palette.skyBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 512);

  if (palette.cloudsVisible) {
    ctx.fillStyle =
      palette.slot === 'sunset' ? 'rgba(255, 224, 190, 0.45)' : 'rgba(255, 255, 255, 0.45)';
    for (const [cx, cy, rx, ry] of [
      [54, 145, 42, 16],
      [184, 115, 50, 18],
      [124, 210, 38, 14],
    ]) {
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (palette.starsVisible) {
    ctx.fillStyle = 'rgba(255, 248, 220, 0.78)';
    for (let i = 0; i < 34; i += 1) {
      const sx = (i * 53 + 17) % 256;
      const sy = (i * 37 + 11) % 300;
      ctx.fillRect(sx, sy, 2, 2);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  skyCache.set(key, tex);
  return tex;
}

export function getStripedAwningTexture(colorA: string, colorB: string): THREE.CanvasTexture {
  const key = `${colorA}:${colorB}`;
  const existing = awningCache.get(key);
  if (existing) return existing;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const stripeW = 32;
  for (let x = 0; x < 256; x += stripeW) {
    ctx.fillStyle = (x / stripeW) % 2 === 0 ? colorA : colorB;
    ctx.fillRect(x, 0, stripeW, 128);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.14)';
  ctx.fillRect(0, 110, 256, 18);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(3, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  awningCache.set(key, tex);
  return tex;
}

/**
 * Uniform single-color concrete paving slabs with clean geometric tile divisions ("bölmeli").
 */
export function getSidewalkTileTexture(
  theme: ThemeMode,
  repeatX: number,
  repeatY: number,
): THREE.CanvasTexture {
  const key = `${theme}:${repeatX}:${repeatY}`;
  const existing = sidewalkCache.get(key);
  if (existing) return existing;

  const size = 512;
  const step = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = theme === 'light' ? '#dedad3' : '#575553';
  ctx.fillRect(0, 0, size, size);

  // Subtle deterministic fine concrete grain (strictly uniform single color across all slabs)
  for (let i = 0; i < 240; i += 1) {
    const x = (i * 97 + 13) % size;
    const y = (i * 151 + 29) % size;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.025)' : 'rgba(255,255,255,0.03)';
    ctx.fillRect(x, y, 2, 2);
  }

  const jointColor = theme === 'light' ? '#b5afa6' : '#383634';
  const bevelColor = theme === 'light' ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.09)';

  // Crisp 2x2 slab divisions with wrap-safe borders
  ctx.strokeStyle = jointColor;
  ctx.lineWidth = 7;
  for (const pos of [0, step, size]) {
    ctx.beginPath();
    ctx.moveTo(pos, 0);
    ctx.lineTo(pos, size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, pos);
    ctx.lineTo(size, pos);
    ctx.stroke();
  }

  // Subtle top/left inner highlight bevel on each slab so divisions read cleanly in daylight
  ctx.strokeStyle = bevelColor;
  ctx.lineWidth = 2;
  for (const ox of [0, step]) {
    for (const oy of [0, step]) {
      ctx.beginPath();
      ctx.moveTo(ox + 4, oy + step - 4);
      ctx.lineTo(ox + 4, oy + 4);
      ctx.lineTo(ox + step - 4, oy + 4);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  sidewalkCache.set(key, tex);
  return tex;
}

export function getSidewalkBumpTexture(repeatX: number, repeatY: number): THREE.CanvasTexture {
  const key = `${repeatX}:${repeatY}`;
  const existing = sidewalkBumpCache.get(key);
  if (existing) return existing;

  const size = 512;
  const step = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#e8e8e8';
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = '#555555';
  ctx.lineWidth = 8;
  for (const pos of [0, step, size]) {
    ctx.beginPath();
    ctx.moveTo(pos, 0);
    ctx.lineTo(pos, size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, pos);
    ctx.lineTo(size, pos);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  sidewalkBumpCache.set(key, tex);
  return tex;
}
