import type { ThemeMode } from '../store/useThemeStore';

export type AtmosphereMode = 'auto' | 'morning' | 'noon' | 'sunset' | 'evening';
export type TimeSlot = 'morning' | 'noon' | 'sunset' | 'evening';

export interface AtmospherePalette {
  slot: TimeSlot;
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  bgStreet: string;
  hemiSky: string;
  hemiGround: string;
  hemiIntensityOutdoor: number;
  hemiIntensityIndoor: number;
  sunColor: string;
  sunIntensityOutdoor: number;
  sunIntensityIndoor: number;
  sunPosition: readonly [number, number, number];
  eveningLampsOn: boolean;
  lampEmissiveIntensity: number;
  starsVisible: boolean;
  cloudsVisible: boolean;
}

/**
 * Pure domain resolver mapping AtmosphereMode + local hour (0..23) to a TimeSlot.
 *   06..10 -> morning
 *   11..16 -> noon
 *   17..19 -> sunset
 *   20..05 -> evening
 */
export function resolveTimeSlot(mode: AtmosphereMode, localHour: number): TimeSlot {
  if (mode !== 'auto') return mode;
  const h = ((Math.floor(localHour) % 24) + 24) % 24;
  if (h >= 6 && h <= 10) return 'morning';
  if (h >= 11 && h <= 16) return 'noon';
  if (h >= 17 && h <= 19) return 'sunset';
  return 'evening';
}

/**
 * Computes cozy, always-readable lighting & sky colors for the active time slot and theme.
 * Keeps evening warm and inviting (never pitch black) while illuminating street & bistro lamps.
 */
export function getAtmospherePalette(slot: TimeSlot, theme: ThemeMode): AtmospherePalette {
  // Explicit dark theme keeps cozy evening outdoor lighting while respecting manual time overrides
  const effectiveSlot: TimeSlot = theme === 'dark' && slot === 'noon' ? 'evening' : slot;

  switch (effectiveSlot) {
    case 'morning':
      return {
        slot: 'morning',
        skyTop: '#6ec3f4',
        skyMid: '#bce3fb',
        skyBottom: '#fff1d6',
        bgStreet: '#d8eefc',
        hemiSky: '#fff8ec',
        hemiGround: '#e2cbb4',
        hemiIntensityOutdoor: 1.55,
        hemiIntensityIndoor: 1.28,
        sunColor: '#ffe7c2',
        sunIntensityOutdoor: 2.0,
        sunIntensityIndoor: 1.5,
        sunPosition: [10, 10, 8],
        eveningLampsOn: false,
        lampEmissiveIntensity: 0.35,
        starsVisible: false,
        cloudsVisible: true,
      };
    case 'sunset':
      return {
        slot: 'sunset',
        skyTop: '#4f5d95',
        skyMid: '#e88b72',
        skyBottom: '#ffd39b',
        bgStreet: '#f3b794',
        hemiSky: '#ffe0c2',
        hemiGround: '#b58d78',
        hemiIntensityOutdoor: 1.32,
        hemiIntensityIndoor: 1.18,
        sunColor: '#ffb774',
        sunIntensityOutdoor: 1.85,
        sunIntensityIndoor: 1.4,
        sunPosition: [-9, 7, 9],
        eveningLampsOn: true,
        lampEmissiveIntensity: 1.45,
        starsVisible: false,
        cloudsVisible: true,
      };
    case 'evening':
      return {
        slot: 'evening',
        skyTop: '#131d3b',
        skyMid: '#243561',
        skyBottom: '#3e4d7a',
        bgStreet: '#1e2b4d',
        hemiSky: '#c7d9ff',
        hemiGround: '#6b5a52',
        hemiIntensityOutdoor: 0.98,
        hemiIntensityIndoor: 1.08,
        sunColor: '#b9d1ff',
        sunIntensityOutdoor: 1.12,
        sunIntensityIndoor: 1.32,
        sunPosition: [-5, 11, 7],
        eveningLampsOn: true,
        lampEmissiveIntensity: 2.1,
        starsVisible: true,
        cloudsVisible: false,
      };
    case 'noon':
    default:
      return {
        slot: 'noon',
        skyTop: '#5ea8ea',
        skyMid: '#a8d5f7',
        skyBottom: '#e6f3fc',
        bgStreet: '#cce9ff',
        hemiSky: '#fffdf8',
        hemiGround: '#d9c2a8',
        hemiIntensityOutdoor: 1.65,
        hemiIntensityIndoor: 1.25,
        sunColor: '#fff4e0',
        sunIntensityOutdoor: 2.15,
        sunIntensityIndoor: 1.55,
        sunPosition: [7, 12, 8],
        eveningLampsOn: false,
        lampEmissiveIntensity: 0.45,
        starsVisible: false,
        cloudsVisible: true,
      };
  }
}
