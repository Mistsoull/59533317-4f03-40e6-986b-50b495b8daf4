import { create } from 'zustand';
import type { AtmosphereMode } from '../domain/atmosphere';

const IRL_STORAGE_KEY = 'cozy_kitchen_show_irl_recipes_v1';
const LOCATION_STORAGE_KEY = 'cozy_kitchen_location_sharing_v2';
const ATMOSPHERE_STORAGE_KEY = 'cozy_kitchen_atmosphere_mode_v1';

function readAtmosphereMode(): AtmosphereMode {
  if (typeof window === 'undefined') return 'auto';
  try {
    const saved = localStorage.getItem(ATMOSPHERE_STORAGE_KEY);
    if (
      saved === 'auto' ||
      saved === 'morning' ||
      saved === 'noon' ||
      saved === 'sunset' ||
      saved === 'evening'
    ) {
      return saved;
    }
  } catch {
    // Ignore storage errors
  }
  return 'auto';
}

function readBoolFlag(key: string, fallback: boolean): boolean {
  if (typeof window === 'undefined') return fallback;
  try {
    const saved = localStorage.getItem(key);
    if (saved === '0') return false;
    if (saved === '1') return true;
  } catch {
    // Ignore storage errors
  }
  return fallback;
}

interface SettingsState {
  showRealLifeRecipes: boolean;
  locationSharingEnabled: boolean;
  atmosphereMode: AtmosphereMode;
  setShowRealLifeRecipes: (show: boolean) => void;
  toggleRealLifeRecipes: () => void;
  setLocationSharingEnabled: (enabled: boolean) => void;
  toggleLocationSharing: () => void;
  setAtmosphereMode: (mode: AtmosphereMode) => void;
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  showRealLifeRecipes: readBoolFlag(IRL_STORAGE_KEY, true),
  locationSharingEnabled: readBoolFlag(LOCATION_STORAGE_KEY, true),
  atmosphereMode: readAtmosphereMode(),

  setShowRealLifeRecipes: (show) => {
    try {
      localStorage.setItem(IRL_STORAGE_KEY, show ? '1' : '0');
    } catch {
      // Ignore storage errors
    }
    set({ showRealLifeRecipes: show });
  },

  toggleRealLifeRecipes: () => {
    get().setShowRealLifeRecipes(!get().showRealLifeRecipes);
  },

  setLocationSharingEnabled: (enabled) => {
    try {
      localStorage.setItem(LOCATION_STORAGE_KEY, enabled ? '1' : '0');
    } catch {
      // Ignore storage errors
    }
    set({ locationSharingEnabled: enabled });
  },

  toggleLocationSharing: () => {
    get().setLocationSharingEnabled(!get().locationSharingEnabled);
  },

  setAtmosphereMode: (mode) => {
    try {
      localStorage.setItem(ATMOSPHERE_STORAGE_KEY, mode);
    } catch {
      // Ignore storage errors
    }
    set({ atmosphereMode: mode });
  },
}));
