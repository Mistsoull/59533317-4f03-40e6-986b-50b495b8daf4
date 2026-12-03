import { describe, expect, it } from 'vitest';
import {
  GRID_CELL_SIZE,
  KITCHEN_BOUNDS,
  KITCHEN_OBSTACLES,
  KITCHEN_STATIONS,
  PLAYER_HALF_EXTENT,
} from '../config/kitchenLayout';
import {
  MALL_BOUNDS,
  MALL_F1_DECORATIVE_SHOPS,
  MALL_F2_BOUNDS,
  MALL_F2_DECORATIVE_SHOPS,
  MALL_F2_OBSTACLES,
  MALL_F2_SPAWN,
  MALL_F2_TO_F1_ESCALATOR,
  MALL_OBSTACLES,
  MALL_SHOP_LIST,
  MALL_SPAWN,
  MALL_TO_F2_ESCALATOR,
  MALL_TO_STREET_DOOR,
} from '../config/mallLayout';
import { MALL_SHOP_INTERIORS } from '../config/mallShopLayouts';
import { MARKET_BOUNDS, MARKET_OBSTACLES, MARKET_STALLS } from '../config/marketLayout';
import { isPointWalkable } from '../domain/collision2d';
import { buildNavGrid, findPath2D } from '../domain/pathfinding';

describe('pathfinding (2D grid A*)', () => {
  const kitchenGrid = buildNavGrid(
    KITCHEN_BOUNDS,
    GRID_CELL_SIZE,
    PLAYER_HALF_EXTENT,
    KITCHEN_OBSTACLES,
  );
  const marketGrid = buildNavGrid(
    MARKET_BOUNDS,
    GRID_CELL_SIZE,
    PLAYER_HALF_EXTENT,
    MARKET_OBSTACLES,
  );

  it('routes around the center kitchen island without intersecting it', () => {
    const start = { x: 0, z: -0.5 };
    const goal = { x: 0, z: 2.3 };
    const path = findPath2D(kitchenGrid, start, goal, PLAYER_HALF_EXTENT, KITCHEN_OBSTACLES);

    expect(path.length).toBeGreaterThan(1);
    const last = path[path.length - 1];
    expect(last.x).toBeCloseTo(goal.x, 2);
    expect(last.z).toBeCloseTo(goal.z, 2);

    for (const pt of path) {
      expect(
        isPointWalkable(pt.x, pt.z, PLAYER_HALF_EXTENT, KITCHEN_OBSTACLES, KITCHEN_BOUNDS),
      ).toBe(true);
    }
  });

  it('finds a valid path to every kitchen station including right-end fridge', () => {
    const start = { x: -2.4, z: 2.0 };
    for (const station of Object.values(KITCHEN_STATIONS)) {
      const [gx, gz] = station.interactionPoint;
      const path = findPath2D(
        kitchenGrid,
        start,
        { x: gx, z: gz },
        PLAYER_HALF_EXTENT,
        KITCHEN_OBSTACLES,
      );
      expect(path.length).toBeGreaterThan(0);
      const end = path[path.length - 1];
      expect(Math.hypot(end.x - gx, end.z - gz)).toBeLessThan(0.05);
    }
  });

  it('finds a valid path to every 3D Market stall from entrance', () => {
    const start = { x: -2.45, z: -0.85 };
    for (const stall of Object.values(MARKET_STALLS)) {
      const [gx, gz] = stall.interactionPoint;
      const path = findPath2D(
        marketGrid,
        start,
        { x: gx, z: gz },
        PLAYER_HALF_EXTENT,
        MARKET_OBSTACLES,
      );
      expect(path.length).toBeGreaterThan(0);
      const end = path[path.length - 1];
      expect(Math.hypot(end.x - gx, end.z - gz)).toBeLessThan(0.05);
    }
  });

  it('routes to every product display, checkout counter, and exit door across all 3 enterable Mall shops', () => {
    for (const cfg of Object.values(MALL_SHOP_INTERIORS)) {
      const shopGrid = buildNavGrid(cfg.bounds, GRID_CELL_SIZE, PLAYER_HALF_EXTENT, cfg.obstacles);
      const start = { x: cfg.spawn.p1[0], z: cfg.spawn.p1[1] };
      const targets = [
        ...cfg.displays.map((d) => d.interactionPoint),
        cfg.checkoutCounter.interactionPoint,
        cfg.exitDoor.interactionPoint,
      ];
      for (const [gx, gz] of targets) {
        expect(isPointWalkable(gx, gz, PLAYER_HALF_EXTENT, cfg.obstacles, cfg.bounds)).toBe(true);
        const path = findPath2D(shopGrid, start, { x: gx, z: gz }, PLAYER_HALF_EXTENT, cfg.obstacles);
        expect(path.length).toBeGreaterThan(0);
        const end = path[path.length - 1];
        expect(Math.hypot(end.x - gx, end.z - gz)).toBeLessThan(0.05);
      }
    }
  });

  it('routes across the 2-story Mall (all F1 shops + escalator + F2 shops)', () => {
    const f1Grid = buildNavGrid(MALL_BOUNDS, GRID_CELL_SIZE, PLAYER_HALF_EXTENT, MALL_OBSTACLES);
    const f1Start = { x: MALL_SPAWN.p1[0], z: MALL_SPAWN.p1[1] };
    const f1Targets = [
      ...MALL_SHOP_LIST.map((s) => s.interactionPoint),
      ...MALL_F1_DECORATIVE_SHOPS.map((s) => s.interactionPoint),
      MALL_TO_F2_ESCALATOR.interactionPoint,
      MALL_TO_STREET_DOOR.interactionPoint,
    ];
    for (const [gx, gz] of f1Targets) {
      expect(isPointWalkable(gx, gz, PLAYER_HALF_EXTENT, MALL_OBSTACLES, MALL_BOUNDS)).toBe(true);
      const path = findPath2D(f1Grid, f1Start, { x: gx, z: gz }, PLAYER_HALF_EXTENT, MALL_OBSTACLES);
      expect(path.length).toBeGreaterThan(0);
    }

    const f2Grid = buildNavGrid(MALL_F2_BOUNDS, GRID_CELL_SIZE, PLAYER_HALF_EXTENT, MALL_F2_OBSTACLES);
    const f2Start = { x: MALL_F2_SPAWN.p1[0], z: MALL_F2_SPAWN.p1[1] };
    const f2Targets = [
      ...MALL_F2_DECORATIVE_SHOPS.map((s) => s.interactionPoint),
      MALL_F2_TO_F1_ESCALATOR.interactionPoint,
    ];
    for (const [gx, gz] of f2Targets) {
      expect(isPointWalkable(gx, gz, PLAYER_HALF_EXTENT, MALL_F2_OBSTACLES, MALL_F2_BOUNDS)).toBe(true);
      const path = findPath2D(f2Grid, f2Start, { x: gx, z: gz }, PLAYER_HALF_EXTENT, MALL_F2_OBSTACLES);
      expect(path.length).toBeGreaterThan(0);
    }
  });

  it('snaps gracefully to the nearest walkable tile when tapping inside an obstacle', () => {
    const start = { x: 0, z: -0.5 };
    const insideIsland = { x: 0, z: 0.95 };
    const path = findPath2D(
      kitchenGrid,
      start,
      insideIsland,
      PLAYER_HALF_EXTENT,
      KITCHEN_OBSTACLES,
    );

    expect(path.length).toBeGreaterThan(0);
    const end = path[path.length - 1];
    expect(
      isPointWalkable(end.x, end.z, PLAYER_HALF_EXTENT, KITCHEN_OBSTACLES, KITCHEN_BOUNDS),
    ).toBe(true);
  });
});
