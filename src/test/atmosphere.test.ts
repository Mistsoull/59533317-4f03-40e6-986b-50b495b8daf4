import { describe, expect, it } from 'vitest';
import { getAtmospherePalette, resolveTimeSlot } from '../domain/atmosphere';

describe('atmosphere (Live Time-of-Day Cycle)', () => {
  it('resolves real local hours accurately in auto mode', () => {
    expect(resolveTimeSlot('auto', 7)).toBe('morning');
    expect(resolveTimeSlot('auto', 10)).toBe('morning');
    expect(resolveTimeSlot('auto', 13)).toBe('noon');
    expect(resolveTimeSlot('auto', 16)).toBe('noon');
    expect(resolveTimeSlot('auto', 18)).toBe('sunset');
    expect(resolveTimeSlot('auto', 21)).toBe('evening');
    expect(resolveTimeSlot('auto', 2)).toBe('evening');
  });

  it('respects manual overrides regardless of local hour', () => {
    expect(resolveTimeSlot('morning', 23)).toBe('morning');
    expect(resolveTimeSlot('sunset', 12)).toBe('sunset');
    expect(resolveTimeSlot('evening', 14)).toBe('evening');
    expect(resolveTimeSlot('noon', 1)).toBe('noon');
  });

  it('turns on evening street lamps for sunset and evening, off for morning and noon', () => {
    expect(getAtmospherePalette('morning', 'light').eveningLampsOn).toBe(false);
    expect(getAtmospherePalette('noon', 'light').eveningLampsOn).toBe(false);
    expect(getAtmospherePalette('sunset', 'light').eveningLampsOn).toBe(true);
    expect(getAtmospherePalette('evening', 'light').eveningLampsOn).toBe(true);
    expect(getAtmospherePalette('evening', 'light').starsVisible).toBe(true);
  });
});
