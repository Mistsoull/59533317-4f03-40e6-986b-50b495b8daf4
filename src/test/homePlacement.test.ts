import { describe, expect, it } from 'vitest';
import {
  HOME_BOUNDS,
  HOME_RESERVED_CLEAR_ZONES,
  HOME_STATIC_OBSTACLES,
} from '../config/homeLayout';
import {
  buildHomeNavObstacles,
  canPlaceHomeItem,
  getUnplacedQuantity,
  nextRotationDeg,
  pickAvailableBedSlot,
  pickPreferredBedSlot,
  snapToHomeGrid,
} from '../domain/homePlacement';

describe('homePlacement', () => {
  it('snaps coordinates to 0.5m grid and cycles 90deg rotations', () => {
    expect(snapToHomeGrid(1.24)).toBe(1);
    expect(snapToHomeGrid(1.26)).toBe(1.5);
    expect(nextRotationDeg(0)).toBe(90);
    expect(nextRotationDeg(270)).toBe(0);
  });

  it('blocks placement inside double bed, bed entry clear zone, walls, or overlapping furniture', () => {
    // Inside double bed
    expect(
      canPlaceHomeItem({
        itemId: 'item_monstera',
        gridX: 0,
        gridZ: -1.8,
        rotationDeg: 0,
        bounds: HOME_BOUNDS,
        staticObstacles: HOME_STATIC_OBSTACLES,
        reservedZones: HOME_RESERVED_CLEAR_ZONES,
        existingPlacements: [],
      }),
    ).toBe(false);

    // Blocking home exit door
    expect(
      canPlaceHomeItem({
        itemId: 'item_monstera',
        gridX: -3.0,
        gridZ: 2.0,
        rotationDeg: 0,
        bounds: HOME_BOUNDS,
        staticObstacles: HOME_STATIC_OBSTACLES,
        reservedZones: HOME_RESERVED_CLEAR_ZONES,
        existingPlacements: [],
      }),
    ).toBe(false);

    // Blocked inside wardrobe on right-back wall
    const existing = [
      { id: 'p1', itemId: 'item_smart_tv', gridX: 2.5, gridZ: 2.0, rotationDeg: 0 as const },
    ];
    expect(
      canPlaceHomeItem({
        itemId: 'item_monstera',
        gridX: 3.0,
        gridZ: -2.0,
        rotationDeg: 0,
        bounds: HOME_BOUNDS,
        staticObstacles: HOME_STATIC_OBSTACLES,
        reservedZones: HOME_RESERVED_CLEAR_ZONES,
        existingPlacements: existing,
      }),
    ).toBe(false);

    // Valid open corner spot (top left)
    expect(
      canPlaceHomeItem({
        itemId: 'item_monstera',
        gridX: -3.0,
        gridZ: -2.0,
        rotationDeg: 0,
        bounds: HOME_BOUNDS,
        staticObstacles: HOME_STATIC_OBSTACLES,
        reservedZones: HOME_RESERVED_CLEAR_ZONES,
        existingPlacements: existing,
      }),
    ).toBe(true);

    // Overlapping existing TV
    expect(
      canPlaceHomeItem({
        itemId: 'item_monstera',
        gridX: 2.5,
        gridZ: 2.0,
        rotationDeg: 0,
        bounds: HOME_BOUNDS,
        staticObstacles: HOME_STATIC_OBSTACLES,
        reservedZones: HOME_RESERVED_CLEAR_ZONES,
        existingPlacements: existing,
      }),
    ).toBe(false);

    // Moving the same TV to its own spot is allowed via ignorePlacementId
    expect(
      canPlaceHomeItem({
        itemId: 'item_smart_tv',
        gridX: 2.5,
        gridZ: 2.0,
        rotationDeg: 0,
        bounds: HOME_BOUNDS,
        staticObstacles: HOME_STATIC_OBSTACLES,
        reservedZones: HOME_RESERVED_CLEAR_ZONES,
        existingPlacements: existing,
        ignorePlacementId: 'p1',
      }),
    ).toBe(true);
  });

  it('tracks unplaced quantity, nav obstacles, and available double-bed slots', () => {
    const owned = { item_monstera: 2 };
    const placements = [
      { id: 'p1', itemId: 'item_monstera', gridX: 3.0, gridZ: -2.0, rotationDeg: 0 as const },
    ];
    expect(getUnplacedQuantity(owned, placements, 'item_monstera')).toBe(1);
    expect(buildHomeNavObstacles(HOME_STATIC_OBSTACLES, placements)).toHaveLength(
      HOME_STATIC_OBSTACLES.length + 1,
    );
    expect(pickAvailableBedSlot(null)).toBe('bed_left');
    expect(pickAvailableBedSlot('bed_left')).toBe('bed_right');
    expect(pickAvailableBedSlot('bed_right')).toBe('bed_left');
    expect(pickPreferredBedSlot('bed_right', null)).toBe('bed_right');
    expect(pickPreferredBedSlot('bed_left', null)).toBe('bed_left');
    expect(pickPreferredBedSlot('bed_right', 'bed_right')).toBe('bed_left');
    expect(pickPreferredBedSlot('bed_left', 'bed_left')).toBe('bed_right');
  });
});
