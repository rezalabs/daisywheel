import { describe, expect, it } from 'vitest';
import { countWords, slugifyName, splitItems, splitPastedList, todayStamp } from '../utils';

describe('splitItems', () => {
  it('splits comma separated skills and trims whitespace', () => {
    expect(splitItems('Figma, Riset pengguna , Prototyping')).toEqual([
      'Figma',
      'Riset pengguna',
      'Prototyping',
    ]);
  });

  it('drops empty fragments', () => {
    expect(splitItems('a,, b , ,')).toEqual(['a', 'b']);
    expect(splitItems('')).toEqual([]);
  });
});

describe('countWords', () => {
  it('counts whitespace separated words', () => {
    expect(countWords('  satu dua   tiga ')).toBe(3);
  });

  it('returns zero for empty and whitespace-only text', () => {
    expect(countWords('')).toBe(0);
    expect(countWords('   ')).toBe(0);
  });
});

describe('slugifyName', () => {
  it('lowercases and hyphenates names', () => {
    expect(slugifyName('Rani Wijaya')).toBe('rani-wijaya');
  });

  it('collapses punctuation into single hyphens', () => {
    expect(slugifyName('Budi! Santoso, S.Kom')).toBe('budi-santoso-s-kom');
  });

  it('falls back to cv for empty names', () => {
    expect(slugifyName('   ')).toBe('cv');
  });
});

describe('todayStamp', () => {
  it('returns an ISO yyyy-mm-dd prefix', () => {
    expect(todayStamp()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe('splitPastedList', () => {
  it('drops the markers of a pasted list and its blank lines', () => {
    expect(splitPastedList('• Led a team\r\n\r\n- Built 3 apps\n2. Cut cost 40%')).toEqual([
      'Led a team',
      'Built 3 apps',
      'Cut cost 40%',
    ]);
  });

  it('keeps numbers and signs that belong to the text', () => {
    expect(splitPastedList('40% faster\n-5% churn\n3.5 years')).toEqual(['40% faster', '-5% churn', '3.5 years']);
  });
});
