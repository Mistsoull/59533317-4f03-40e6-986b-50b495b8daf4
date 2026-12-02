import { describe, expect, it } from 'vitest';
import {
  clampPurchaseQuantity,
  computePurchaseTotal,
  getMaxAffordableQuantity,
  stepPurchaseQuantity,
} from '../domain/shopRules';

describe('shopRules', () => {
  it('caps max affordable quantity by coins and maxCap while keeping min 1', () => {
    expect(getMaxAffordableQuantity(14, 0)).toBe(1);
    expect(getMaxAffordableQuantity(14, 10)).toBe(1);
    expect(getMaxAffordableQuantity(14, 56)).toBe(4);
    expect(getMaxAffordableQuantity(10, 2000, 99)).toBe(99);
    expect(getMaxAffordableQuantity(0, 100, 25)).toBe(25);
  });

  it('clamps desired quantity cleanly within [1, maxAffordable]', () => {
    expect(clampPurchaseQuantity(0, 14, 60)).toBe(1);
    expect(clampPurchaseQuantity(-5, 14, 60)).toBe(1);
    expect(clampPurchaseQuantity(4.9, 14, 60)).toBe(4);
    expect(clampPurchaseQuantity(10, 14, 60)).toBe(4);
    expect(clampPurchaseQuantity(5, 14, 5)).toBe(1);
  });

  it('steps quantity up/down respecting bounds and affordability', () => {
    let q = 1;
    q = stepPurchaseQuantity(q, 1, 14, 60);
    expect(q).toBe(2);
    q = stepPurchaseQuantity(q, 1, 14, 60);
    q = stepPurchaseQuantity(q, 1, 14, 60);
    expect(q).toBe(4);
    // Further +1 cannot exceed 4 (4 * 14 = 56 <= 60 < 70)
    expect(stepPurchaseQuantity(q, 1, 14, 60)).toBe(4);
    // Decrement down to 1, never below 1
    expect(stepPurchaseQuantity(1, -1, 14, 60)).toBe(1);
  });

  it('computes purchase totals accurately', () => {
    expect(computePurchaseTotal(4, 14)).toBe(56);
    expect(computePurchaseTotal(0, 14)).toBe(14);
    expect(computePurchaseTotal(3, 110)).toBe(330);
  });
});
