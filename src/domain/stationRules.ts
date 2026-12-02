import {
  COOKED_ITEMS,
  INGREDIENTS,
  PREPPABLE_ITEMS,
  type IngredientDef,
} from '../config/ingredients';
import type { ProfileId } from '../config/profiles';
import type { RecipeDef } from '../config/recipes';

export const MIN_CHOP_SLICES = 1;
export const MAX_CHOP_SLICES = 5;

/**
 * Rolls a randomized chop count in [1, 5] inclusive for each cutting board prep.
 */
export function rollChopTargetSlices(rng: () => number = Math.random): number {
  const raw = rng();
  const clamped = Number.isFinite(raw) ? Math.min(0.999999, Math.max(0, raw)) : 0;
  return MIN_CHOP_SLICES + Math.floor(clamped * (MAX_CHOP_SLICES - MIN_CHOP_SLICES + 1));
}

export interface StationLockSnapshot {
  lockedBy: ProfileId | null;
  lockExpiresAt: string | null;
}

export function isStationLockedByOther(
  station: StationLockSnapshot | undefined,
  myProfileId: ProfileId | null,
  nowMs = Date.now(),
): boolean {
  if (!station || !station.lockedBy) return false;
  if (station.lockedBy === myProfileId) return false;
  if (!station.lockExpiresAt) return true;
  return new Date(station.lockExpiresAt).getTime() > nowMs;
}

export function getPreppableRawItems(
  inventory: Record<string, number>,
): Array<{ raw: IngredientDef; target: IngredientDef; rawQty: number; preppedQty: number }> {
  return PREPPABLE_ITEMS.map((raw) => {
    const target = INGREDIENTS[raw.prepTargetId!];
    return {
      raw,
      target,
      rawQty: inventory[raw.id] ?? 0,
      preppedQty: inventory[target.id] ?? 0,
    };
  });
}

export function getMissingRecipeItems(
  recipe: RecipeDef,
  inventory: Record<string, number>,
): Array<{ item: IngredientDef; have: number; need: number }> {
  const missing: Array<{ item: IngredientDef; have: number; need: number }> = [];
  for (const req of recipe.requirements) {
    const have = inventory[req.itemId] ?? 0;
    if (have < req.qty) {
      const item = INGREDIENTS[req.itemId];
      if (item) {
        missing.push({ item, have, need: req.qty });
      }
    }
  }
  return missing;
}

export function canCookRecipe(
  recipe: RecipeDef,
  inventory: Record<string, number>,
): boolean {
  return getMissingRecipeItems(recipe, inventory).length === 0;
}

/**
 * Prevents economic soft-lock when coins < 30 and no cooked dish can be served/sold
 * AND no recipe can be cooked or prepped from current inventory.
 */
export function needsPantrySupport(
  coins: number,
  inventory: Record<string, number>,
  recipes: readonly RecipeDef[],
): boolean {
  if (coins >= 30) return false;

  // Player can still earn coins by serving or selling an already cooked dish!
  const hasCookedDish = COOKED_ITEMS.some((dish) => (inventory[dish.id] ?? 0) > 0);
  if (hasCookedDish) return false;

  const anyCookable = recipes.some((r) => canCookRecipe(r, inventory));
  if (anyCookable) return false;

  // Check if prepping currently owned raw items could still unlock a recipe
  const simulated = { ...inventory };
  for (const item of PREPPABLE_ITEMS) {
    const qty = simulated[item.id] ?? 0;
    if (qty > 0 && item.prepTargetId) {
      simulated[item.prepTargetId] = (simulated[item.prepTargetId] ?? 0) + qty;
    }
  }
  return !recipes.some((r) => canCookRecipe(r, simulated));
}
