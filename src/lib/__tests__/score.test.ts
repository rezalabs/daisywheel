import { describe, expect, it } from 'vitest';
import { computeScore, bandOf } from '../score';
import { newResume, type Resume } from '../types';
import { sampleResume } from '../sample';

function resumeWith(patch: Partial<Resume>): Resume {
  const base = newResume('en');
  return { ...base, ...patch, profile: { ...base.profile, ...(patch.profile ?? {}) } };
}

function withExperience(resume: Resume, bullets: string[], dates = true): Resume {
  return {
    ...resume,
    experience: [
      {
        id: 'e1',
        role: 'Designer',
        company: 'Acme',
        location: '',
        start: dates ? 'Jan 2020' : '',
        end: dates ? 'Dec 2021' : '',
        current: false,
        bullets,
      },
    ],
  };
}

describe('computeScore', () => {
  it('scores an empty resume at exactly the page-length baseline', () => {
    const result = computeScore(newResume('en'), 1);
    expect(result.total).toBe(10);
    expect(result.band).toBe(0);
    expect(result.failed).toContain('contact');
    expect(result.failed).toContain('experience');
  });

  it('scores the shipped sample at a perfect 100', () => {
    const result = computeScore(sampleResume(), 1);
    expect(result.total).toBe(100);
    expect(result.band).toBe(3);
    expect(result.failed).toEqual([]);
  });

  it('rewards only a professional title as a 5 point step', () => {
    const resume = resumeWith({ profile: { ...newResume('en').profile, title: 'PM' } });
    expect(computeScore(resume, null).total).toBe(5 + 10);
  });

  it('detects quantified impact from digits inside bullets', () => {
    const withDigits = computeScore(withExperience(resumeWith({}), ['Cut cost 40%']), 1);
    const withoutDigits = computeScore(withExperience(resumeWith({}), ['Cut cost a lot']), 1);
    expect(withDigits.failed).not.toContain('quant');
    expect(withoutDigits.failed).toContain('quant');
  });

  it('requires action verbs at the start of a bullet', () => {
    const verb = computeScore(withExperience(resumeWith({}), ['Memimpin tim desain']), 1);
    const verbLater = computeScore(withExperience(resumeWith({}), ['Tim dipimpin olehku']), 1);
    const pastedMarker = computeScore(withExperience(resumeWith({}), ['• Memimpin tim desain']), 1);
    expect(verb.failed).not.toContain('verbs');
    expect(verbLater.failed).toContain('verbs');
    expect(pastedMarker.failed).not.toContain('verbs');
  });

  it('accepts a present-role experience without an end date', () => {
    const resume = resumeWith({});
    const current = withExperience(resume, ['Memimpin tim', 'Membangun sistem']);
    current.experience[0].end = '';
    current.experience[0].current = true;
    expect(computeScore(current, 1).failed).not.toContain('dates');
  });

  it('requires at least two filled bullets per experience', () => {
    const one = computeScore(withExperience(resumeWith({}), ['Satu poin']), 1);
    const two = computeScore(withExperience(resumeWith({}), ['Satu poin', 'Dua poin']), 1);
    expect(one.failed).toContain('bullets');
    expect(two.failed).not.toContain('bullets');
  });

  it('fails length when the measured page count exceeds two', () => {
    const resume = resumeWith({});
    expect(computeScore(resume, 2).failed).not.toContain('length');
    expect(computeScore(resume, 3).failed).toContain('length');
    expect(computeScore(resume, null).failed).not.toContain('length');
  });

  it('counts skills across groups with an eight item threshold', () => {
    const resume = resumeWith({
      skills: [{ id: 's1', group: '', items: 'a, b, c, d , e,f ,g, h' }],
    });
    expect(computeScore(resume, 1).failed).not.toContain('skills');
    expect(computeScore(resumeWith({ skills: [{ id: 's1', group: '', items: 'a, b, c' }] }), 1).failed).toContain('skills');
  });
});

describe('bandOf', () => {
  it('maps total to the correct band boundaries', () => {
    expect(bandOf(0)).toBe(0);
    expect(bandOf(39)).toBe(0);
    expect(bandOf(40)).toBe(1);
    expect(bandOf(69)).toBe(1);
    expect(bandOf(70)).toBe(2);
    expect(bandOf(84)).toBe(2);
    expect(bandOf(85)).toBe(3);
    expect(bandOf(100)).toBe(3);
  });
});
