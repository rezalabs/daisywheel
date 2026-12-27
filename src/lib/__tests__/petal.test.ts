import { describe, expect, it } from 'vitest';
import { PETAL_STEP, petalPath } from '../petal';
import { CHECK_KEYS } from '../score';

describe('petalPath', () => {
  it('draws one petal per check', () => {
    expect(360 / PETAL_STEP).toBe(CHECK_KEYS.length);
  });

  it('leaves the round tip as a tangent, so the outline has no kink', () => {
    const [inner, outer, width] = [6, 47, 18.5];
    const [, x, y] = petalPath(inner, outer, width).match(/1 1 ([\d.-]+) ([\d.-]+) Z$/)!.map(Number);
    const cy = width / 2 - outer;
    /* A tangent is perpendicular to the radius at the point of contact. */
    const dot = x * (x - 0) + (y - cy) * (y + inner);
    expect(Math.abs(dot)).toBeLessThan(0.5);
    expect(Math.hypot(x, y - cy)).toBeCloseTo(width / 2, 1);
  });
});
