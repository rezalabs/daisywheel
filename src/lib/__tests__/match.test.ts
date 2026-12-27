import { describe, expect, it } from 'vitest';
import { keyTerms, matchJobAd, stem } from '../match';
import { sampleResume } from '../sample';

const AD = `We are looking for a senior product designer to join our team.
You will own the design system, run usability testing, and prototype in Figma.
Experience with Kubernetes is a plus. Our design system serves 40 squads.
You are comfortable with SQL, C++, and accessibility.`;

describe('stem', () => {
  it('folds common inflections together', () => {
    expect(stem('designs')).toBe(stem('designed'));
    expect(stem('planning')).toBe(stem('planned'));
    expect(stem('libraries')).toBe(stem('library'));
  });

  it('leaves short technical words alone', () => {
    expect(stem('SQL')).toBe('sql');
    expect(stem('CSS')).toBe('css');
    expect(stem('C++')).toBe('c++');
  });
});

describe('keyTerms', () => {
  it('drops filler and boilerplate in both languages', () => {
    const labels = keyTerms(`${AD}\nKandidat memiliki pengalaman dengan React dan bekerja dalam tim.`).map((term) => term.label.toLowerCase());
    for (const noise of ['the', 'own', 'run', 'serves', 'looking', 'experience', 'team', 'you', 'dengan', 'pengalaman', 'kandidat', '40']) {
      expect(labels).not.toContain(noise);
    }
    expect(labels).toContain('react');
  });

  it('keeps a repeated phrase whole and does not list its parts again', () => {
    const labels = keyTerms(AD).map((term) => term.label.toLowerCase());
    expect(labels[0]).toBe('design system');
    expect(labels).not.toContain('design');
    expect(labels).not.toContain('system');
  });
});

describe('matchJobAd', () => {
  it('needs enough of an ad to compare', () => {
    expect(matchJobAd('', sampleResume())).toBeNull();
    expect(matchJobAd('Senior designer wanted', sampleResume())).toBeNull();
  });

  it('sorts the terms by whether the CV has them', () => {
    const result = matchJobAd(AD, sampleResume());
    expect(result?.matched).toEqual(expect.arrayContaining(['design system', 'Figma', 'SQL', 'usability', 'accessibility']));
    expect(result?.missing).toEqual(expect.arrayContaining(['Kubernetes', 'C++']));
  });

  it('does not count words from a section that is hidden on the page', () => {
    const doc = sampleResume();
    doc.sections.hidden.skills = true;
    expect(matchJobAd(AD, doc)?.missing).toContain('Figma');
  });
});
