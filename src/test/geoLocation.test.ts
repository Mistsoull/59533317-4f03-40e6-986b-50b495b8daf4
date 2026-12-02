import { describe, expect, it } from 'vitest';
import {
  buildGoogleMapsUrl,
  haversineMeters,
  shouldPersistLocation,
} from '../domain/geoLocation';

describe('geoLocation', () => {
  it('formats standard clickable Google Maps URLs', () => {
    expect(buildGoogleMapsUrl(41.0082381, 28.9783592)).toBe(
      'https://www.google.com/maps?q=41.008238,28.978359',
    );
  });

  it('persists on first read, after min interval, or >= 25m movement', () => {
    expect(shouldPersistLocation(null, 41.0, 29.0, 1000)).toBe(true);
    const prev = { lat: 41.0, lng: 29.0, updatedAtMs: 1000 };
    expect(shouldPersistLocation(prev, 41.00001, 29.00001, 10_000)).toBe(false);
    expect(shouldPersistLocation(prev, 41.00001, 29.00001, 50_000)).toBe(true);
    expect(shouldPersistLocation(prev, 41.001, 29.0, 5_000)).toBe(true);
    expect(haversineMeters({ lat: 41.0, lng: 29.0 }, { lat: 41.001, lng: 29.0 })).toBeGreaterThan(
      100,
    );
  });
});
