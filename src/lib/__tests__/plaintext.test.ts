import { describe, expect, it } from 'vitest';
import { toPlainText } from '../plaintext';
import { sampleResume } from '../sample';
import { newResume } from '../types';

describe('toPlainText', () => {
  it('is empty for a blank CV', () => {
    expect(toPlainText(newResume('en'))).toBe('');
  });

  it('carries every fact on the page, in order', () => {
    const text = toPlainText(sampleResume());
    const order = [
      'Rani Wijaya', 'rani.wijaya@email.com', 'SUMMARY', 'WORK EXPERIENCE', 'Tokopedia, Jakarta',
      'Feb 2021 – Present', '- Built a design system', 'EDUCATION', 'SKILLS', 'Design: Figma, Design system',
      'PROJECTS', 'CERTIFICATIONS', 'LANGUAGES', 'English (Professional (C1))',
    ];
    const positions = order.map((s) => text.indexOf(s));
    expect(positions).not.toContain(-1);
    expect(positions).toEqual([...positions].sort((a, b) => a - b));
  });

  it('follows hidden sections, section order, and paper language', () => {
    const doc = sampleResume();
    doc.meta.paperLang = 'id';
    doc.sections.hidden.projects = true;
    doc.sections.order = ['skills', 'summary', 'experience', 'education', 'projects', 'certifications', 'languages'];
    const text = toPlainText(doc);
    expect(text).not.toContain('PROYEK');
    expect(text.indexOf('KEAHLIAN')).toBeLessThan(text.indexOf('RINGKASAN'));
    expect(text).toContain('Sekarang');
  });
});
