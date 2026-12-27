import { describe, expect, it } from 'vitest';
import { newResume, SECTION_KINDS, ACCENTS } from '../types';

describe('newResume', () => {
  it('creates a blank document with every section visible in canonical order', () => {
    const resume = newResume('en');
    expect(resume.version).toBe(1);
    expect(resume.sections.order).toEqual(SECTION_KINDS);
    expect(Object.values(resume.sections.hidden).every((hidden) => hidden === false)).toBe(true);
    expect(resume.experience).toEqual([]);
    expect(resume.profile.name).toBe('');
  });

  it('defaults to the classic template with a known accent palette', () => {
    const resume = newResume('id');
    expect(resume.meta.template).toBe('classic');
    expect(Object.keys(ACCENTS).sort()).toEqual(['blue', 'burgundy', 'coral', 'ink', 'teal']);
    expect(ACCENTS.teal.hex).toMatch(/^#/);
    expect(ACCENTS.teal.label).toBe('Teal');
  });
});
