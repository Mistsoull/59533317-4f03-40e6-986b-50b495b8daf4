import type { Aabb2D, RoomBounds } from '../config/kitchenLayout';
import { getMallItem } from '../config/mallCatalog';

export type RotationDeg = 0 | 90 | 180 | 270;

export interface HomePlacementLike {
  id: string;
  itemId: string;
  gridX: number;
  gridZ: number;
  rotationDeg: RotationDeg;
}

export function snapToHomeGrid(value: number, step = 0.5): number {
  return Math.round(value / step) * step;
}

export function nextRotationDeg(current: RotationDeg): RotationDeg {
  if (current === 0) return 90;
  if (current === 90) return 180;
  if (current === 180) return 270;
  return 0;
}

export function computePlacedAabb(
  id: string,
  itemId: string,
  gridX: number,
  gridZ: number,
  rotationDeg: RotationDeg,
): Aabb2D {
  const def = getMallItem(itemId);
  const [rawW, rawD] = def?.footprint ?? [0.7, 0.7];
  const swapped = rotationDeg === 90 || rotationDeg === 270;
  const halfW = (swapped ? rawD : rawW) / 2;
  const halfD = (swapped ? rawW : rawD) / 2;

  return {
    id,
    minX: gridX - halfW,
    maxX: gridX + halfW,
    minZ: gridZ - halfD,
    maxZ: gridZ + halfD,
  };
}

function aabbsOverlap(a: Aabb2D, b: Aabb2D, pad = 0.04): boolean {
  return (
    a.minX < b.maxX - pad &&
    a.maxX > b.minX + pad &&
    a.minZ < b.maxZ - pad &&
    a.maxZ > b.minZ + pad
  );
}

export interface PlacementValidationParams {
  itemId: string;
  gridX: number;
  gridZ: number;
  rotationDeg: RotationDeg;
  bounds: RoomBounds;
  staticObstacles: readonly Aabb2D[];
  reservedZones: readonly Aabb2D[];
  existingPlacements: readonly HomePlacementLike[];
  ignorePlacementId?: string | null;
}

export function canPlaceHomeItem({
  itemId,
  gridX,
  gridZ,
  rotationDeg,
  bounds,
  staticObstacles,
  reservedZones,
  existingPlacements,
  ignorePlacementId = null,
}: PlacementValidationParams): boolean {
  const candidate = computePlacedAabb('preview', itemId, gridX, gridZ, rotationDeg);
  const wallMargin = 0.08;
  if (
    candidate.minX < bounds.minX + wallMargin ||
    candidate.maxX > bounds.maxX - wallMargin ||
    candidate.minZ < bounds.minZ + wallMargin ||
    candidate.maxZ > bounds.maxZ - wallMargin
  ) {
    return false;
  }

  for (const obs of staticObstacles) {
    if (aabbsOverlap(candidate, obs)) return false;
  }
  for (const zone of reservedZones) {
    if (aabbsOverlap(candidate, zone)) return false;
  }
  for (const placed of existingPlacements) {
    if (ignorePlacementId && placed.id === ignorePlacementId) continue;
    const placedBox = computePlacedAabb(
      placed.id,
      placed.itemId,
      placed.gridX,
      placed.gridZ,
      placed.rotationDeg,
    );
    if (aabbsOverlap(candidate, placedBox)) return false;
  }
  return true;
}

export function buildHomeNavObstacles(
  staticObstacles: readonly Aabb2D[],
  placements: readonly HomePlacementLike[],
): Aabb2D[] {
  const dynamic = placements.map((p) =>
    computePlacedAabb(`placed_${p.id}`, p.itemId, p.gridX, p.gridZ, p.rotationDeg),
  );
  return [...staticObstacles, ...dynamic];
}

export function getUnplacedQuantity(
  ownedItems: Record<string, number>,
  placements: readonly HomePlacementLike[],
  itemId: string,
): number {
  const owned = ownedItems[itemId] ?? 0;
  const placedCount = placements.filter((p) => p.itemId === itemId).length;
  return Math.max(0, owned - placedCount);
}

export function pickAvailableBedSlot(
  partnerBedSlot: 'bed_left' | 'bed_right' | null | undefined,
): 'bed_left' | 'bed_right' {
  return partnerBedSlot === 'bed_left' ? 'bed_right' : 'bed_left';
}

export function pickPreferredBedSlot(
  preferred: 'bed_left' | 'bed_right',
  partnerBedSlot: 'bed_left' | 'bed_right' | null | undefined,
): 'bed_left' | 'bed_right' {
  if (partnerBedSlot === preferred) {
    return preferred === 'bed_left' ? 'bed_right' : 'bed_left';
  }
  return preferred;
}
