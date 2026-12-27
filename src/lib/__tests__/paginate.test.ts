import { describe, expect, it } from 'vitest';
import { paginate, type Block } from '../paginate';

const stack = (heights: number[], headings: number[] = []): Block[] => {
  let y = 0;
  return heights.map((h, i) => {
    const block = { top: y, bottom: y + h, heading: headings.includes(i) };
    y += h;
    return block;
  });
};

describe('paginate', () => {
  it('returns no break when everything fits', () => {
    expect(paginate(stack([40, 40]), 100)).toEqual([]);
    expect(paginate([], 100)).toEqual([]);
  });

  it('moves a block that would split to the next page', () => {
    expect(paginate(stack([60, 60]), 100)).toEqual([60]);
  });

  it('never leaves a heading alone at the bottom of a page', () => {
    expect(paginate(stack([80, 10, 40], [1]), 100)).toEqual([80]);
  });

  it('splits a block taller than a page and keeps counting', () => {
    expect(paginate(stack([250]), 100)).toEqual([100, 200]);
  });

  it('counts each page from its own break, not from a fixed grid', () => {
    expect(paginate(stack([60, 60, 60, 60]), 100)).toEqual([60, 120, 180]);
  });
});
