import { shouldPersistLocation, type GeoCoordsLike } from '../domain/geoLocation';
import { updateMyLocation } from './supabase/homeRepository';

class LocationSyncController {
  private watchId: number | null = null;
  private lastPersisted: GeoCoordsLike | null = null;
  private active = false;
  private cleanupVisibility: (() => void) | null = null;

  public start(): void {
    if (this.active) return;
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) return;

    this.active = true;

    const handleCoords = (pos: GeolocationPosition) => {
      if (!this.active) return;
      const { latitude, longitude, accuracy } = pos.coords;
      const nowMs = Date.now();
      if (!shouldPersistLocation(this.lastPersisted, latitude, longitude, nowMs)) {
        return;
      }
      this.lastPersisted = { lat: latitude, lng: longitude, updatedAtMs: nowMs };
      void updateMyLocation(latitude, longitude, accuracy);
    };

    try {
      navigator.geolocation.getCurrentPosition(handleCoords, () => undefined, {
        enableHighAccuracy: true,
        maximumAge: 20_000,
        timeout: 15_000,
      });
      this.watchId = navigator.geolocation.watchPosition(handleCoords, () => undefined, {
        enableHighAccuracy: true,
        maximumAge: 20_000,
        timeout: 15_000,
      });
    } catch {
      this.watchId = null;
    }

    const onVisible = () => {
      if (!this.active || document.visibilityState !== 'visible') return;
      navigator.geolocation.getCurrentPosition(handleCoords, () => undefined, {
        enableHighAccuracy: true,
        maximumAge: 10_000,
        timeout: 12_000,
      });
    };

    document.addEventListener('visibilitychange', onVisible);
    this.cleanupVisibility = () => {
      document.removeEventListener('visibilitychange', onVisible);
    };
  }

  public stop(): void {
    this.active = false;
    this.lastPersisted = null;
    if (this.watchId !== null && typeof navigator !== 'undefined' && 'geolocation' in navigator) {
      navigator.geolocation.clearWatch(this.watchId);
    }
    this.watchId = null;
    if (this.cleanupVisibility) {
      this.cleanupVisibility();
      this.cleanupVisibility = null;
    }
  }
}

export const locationSync = new LocationSyncController();
