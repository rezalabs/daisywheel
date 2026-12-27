import { describe, expect, it } from 'vitest';
import { DICTS, PAPER } from '../i18n';
import { SECTION_KINDS } from '../types';

describe('UI dictionaries', () => {
  it('has identical key sets in Indonesian and English', () => {
    expect(Object.keys(DICTS.en).sort()).toEqual(Object.keys(DICTS.id).sort());
  });

  it('has no empty translations', () => {
    for (const [lang, dict] of Object.entries(DICTS)) {
      for (const [key, value] of Object.entries(dict)) {
        expect(value.length, `${lang}:${key}`).toBeGreaterThan(0);
      }
    }
  });

  it('uses the same slots in both languages', () => {
    const slots = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();
    for (const key of Object.keys(DICTS.id) as Array<keyof typeof DICTS.id>) {
      expect(slots(DICTS.en[key]), key).toEqual(slots(DICTS.id[key]));
    }
  });

  it('covers every score check label and tip in both languages', () => {
    const checks = [
      'contact', 'title', 'summary', 'experience', 'dates', 'bullets',
      'quant', 'verbs', 'skills', 'education', 'links', 'length',
    ];
    for (const lang of ['id', 'en'] as const) {
      for (const check of checks) {
        expect(DICTS[lang][`c.${check}` as keyof typeof DICTS.id], `${lang} c.${check}`).toBeTruthy();
        expect(DICTS[lang][`c.${check}.tip` as keyof typeof DICTS.id], `${lang} c.${check}.tip`).toBeTruthy();
      }
    }
  });
});

describe('PAPER dictionary', () => {
  it('provides a heading for every section kind in both languages', () => {
    for (const lang of ['id', 'en'] as const) {
      for (const kind of SECTION_KINDS) {
        expect(PAPER[lang][kind as keyof typeof PAPER.id], `${lang}:${kind}`).toBeTruthy();
      }
      expect(PAPER[lang].present).toBeTruthy();
    }
  });

  it('uses distinct headings within each language', () => {
    for (const lang of ['id', 'en'] as const) {
      const headings = SECTION_KINDS.map((k) => PAPER[lang][k as keyof typeof PAPER.id]);
      expect(new Set(headings).size).toBe(headings.length);
    }
  });
});
