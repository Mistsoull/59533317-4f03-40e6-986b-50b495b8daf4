import { describe, expect, it } from 'vitest';
import {
  ARCADE_BOUNDS,
  ARCADE_EXIT_DOOR,
  ARCADE_MACHINES,
  ARCADE_NPC_ROUTES,
  ARCADE_OBSTACLES,
  ARCADE_SPAWN,
} from '../config/arcadeLayout';
import {
  GRID_CELL_SIZE,
  KITCHEN_BOUNDS,
  KITCHEN_OBSTACLES,
  KITCHEN_STATIONS,
  PLAYER_HALF_EXTENT,
} from '../config/kitchenLayout';
import { MALL_DINING_INTERIORS } from '../config/mallDiningLayouts';
import {
  MALL_BOUNDS,
  MALL_DINING_VENUE_LIST,
  MALL_F1_DECORATIVE_SHOPS,
  MALL_F2_ARCADE_DOOR,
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
import {
  MALL_DINING_NPC_ROUTES,
  MALL_F1_NPC_ROUTES,
  MALL_F2_NPC_ROUTES,
  MALL_SHOP_NPC_ROUTES,
} from '../scene/entities/MallNpcs';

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

  it('routes across the 2-story Grand Mall (all F1 shops + escalator + F2 shops)', () => {
    const f1Grid = buildNavGrid(MALL_BOUNDS, 0.5, PLAYER_HALF_EXTENT, MALL_OBSTACLES);
    const f1Start = { x: MALL_SPAWN.p1[0], z: MALL_SPAWN.p1[1] };
    const f1Targets = [
      ...MALL_SHOP_LIST.map((s) => s.interactionPoint),
      ...MALL_DINING_VENUE_LIST.map((v) => v.interactionPoint),
      ...MALL_F1_DECORATIVE_SHOPS.map((s) => s.interactionPoint),
      MALL_TO_F2_ESCALATOR.interactionPoint,
      MALL_TO_STREET_DOOR.interactionPoint,
    ];
    for (const [gx, gz] of f1Targets) {
      expect(isPointWalkable(gx, gz, PLAYER_HALF_EXTENT, MALL_OBSTACLES, MALL_BOUNDS)).toBe(true);
      const path = findPath2D(f1Grid, f1Start, { x: gx, z: gz }, PLAYER_HALF_EXTENT, MALL_OBSTACLES);
      expect(path.length).toBeGreaterThan(0);
    }

    const f2Grid = buildNavGrid(MALL_F2_BOUNDS, 0.5, PLAYER_HALF_EXTENT, MALL_F2_OBSTACLES);
    const f2Start = { x: MALL_F2_SPAWN.p1[0], z: MALL_F2_SPAWN.p1[1] };
    const f2Targets = [
      ...MALL_F2_DECORATIVE_SHOPS.map((s) => s.interactionPoint),
      MALL_F2_ARCADE_DOOR.interactionPoint,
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

  it("routes to counter, all 3 seats, and exit door across Mall Cafe, KFC, and McDonald's", () => {
    for (const cfg of Object.values(MALL_DINING_INTERIORS)) {
      const diningGrid = buildNavGrid(cfg.bounds, GRID_CELL_SIZE, PLAYER_HALF_EXTENT, cfg.obstacles);
      const start = { x: cfg.spawn.p1[0], z: cfg.spawn.p1[1] };
      const targets = [
        cfg.counterInteractionPoint,
        ...cfg.tables.map((t) => t.seatPoint),
        cfg.exitDoor.interactionPoint,
      ];
      for (const [gx, gz] of targets) {
        expect(isPointWalkable(gx, gz, PLAYER_HALF_EXTENT, cfg.obstacles, cfg.bounds)).toBe(true);
        const path = findPath2D(diningGrid, start, { x: gx, z: gz }, PLAYER_HALF_EXTENT, cfg.obstacles);
        expect(path.length).toBeGreaterThan(0);
        const end = path[path.length - 1];
        expect(Math.hypot(end.x - gx, end.z - gz)).toBeLessThan(0.05);
      }
    }
  });

  it('keeps all wandering Mall & interior NPC route waypoints strictly walkable', () => {
    for (const route of MALL_F1_NPC_ROUTES) {
      for (const [wx, wz] of route.waypoints) {
        expect(isPointWalkable(wx, wz, PLAYER_HALF_EXTENT, MALL_OBSTACLES, MALL_BOUNDS)).toBe(true);
      }
    }
    for (const route of MALL_F2_NPC_ROUTES) {
      for (const [wx, wz] of route.waypoints) {
        expect(isPointWalkable(wx, wz, PLAYER_HALF_EXTENT, MALL_F2_OBSTACLES, MALL_F2_BOUNDS)).toBe(
          true,
        );
      }
    }
    for (const [shopId, routes] of Object.entries(MALL_SHOP_NPC_ROUTES)) {
      const cfg = MALL_SHOP_INTERIORS[shopId as keyof typeof MALL_SHOP_INTERIORS];
      for (const route of routes) {
        for (const [wx, wz] of route.waypoints) {
          expect(isPointWalkable(wx, wz, PLAYER_HALF_EXTENT, cfg.obstacles, cfg.bounds)).toBe(true);
        }
      }
    }
    for (const [venueId, routes] of Object.entries(MALL_DINING_NPC_ROUTES)) {
      const cfg = MALL_DINING_INTERIORS[venueId as keyof typeof MALL_DINING_INTERIORS];
      for (const route of routes) {
        for (const [wx, wz] of route.waypoints) {
          expect(isPointWalkable(wx, wz, PLAYER_HALF_EXTENT, cfg.obstacles, cfg.bounds)).toBe(true);
        }
      }
    }
    for (const route of ARCADE_NPC_ROUTES) {
      for (const [wx, wz] of route.waypoints) {
        expect(isPointWalkable(wx, wz, PLAYER_HALF_EXTENT, ARCADE_OBSTACLES, ARCADE_BOUNDS)).toBe(
          true,
        );
      }
    }
  });

  it('routes to both arcade machines and exit door inside 2F Mall Arcade', () => {
    const arcadeGrid = buildNavGrid(ARCADE_BOUNDS, GRID_CELL_SIZE, PLAYER_HALF_EXTENT, ARCADE_OBSTACLES);
    const start = { x: ARCADE_SPAWN.p1[0], z: ARCADE_SPAWN.p1[1] };
    const targets = [
      ...ARCADE_MACHINES.map((m) => m.interactionPoint),
      ARCADE_EXIT_DOOR.interactionPoint,
    ];
    for (const [gx, gz] of targets) {
      expect(isPointWalkable(gx, gz, PLAYER_HALF_EXTENT, ARCADE_OBSTACLES, ARCADE_BOUNDS)).toBe(true);
      const path = findPath2D(arcadeGrid, start, { x: gx, z: gz }, PLAYER_HALF_EXTENT, ARCADE_OBSTACLES);
      expect(path.length).toBeGreaterThan(0);
    }
  });
});
