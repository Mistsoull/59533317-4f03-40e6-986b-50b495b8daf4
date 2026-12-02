import { create } from 'zustand';

const IRL_STORAGE_KEY = 'cozy_kitchen_show_irl_recipes_v1';
const LOCATION_STORAGE_KEY = 'cozy_kitchen_location_sharing_v1';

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
  setShowRealLifeRecipes: (show: boolean) => void;
  toggleRealLifeRecipes: () => void;
  setLocationSharingEnabled: (enabled: boolean) => void;
  toggleLocationSharing: () => void;
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  showRealLifeRecipes: readBoolFlag(IRL_STORAGE_KEY, true),
  locationSharingEnabled: readBoolFlag(LOCATION_STORAGE_KEY, false),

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
}));
