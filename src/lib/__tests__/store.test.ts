import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  addEntry,
  flushSave,
  importResumeText,
  isValidResume,
  moveEntry,
  removeEntry,
  resume,
  setLang,
  setTheme,
  t,
  toggleSection,
  ui,
} from '../store.svelte';
import { newResume, SECTION_KINDS } from '../types';
import { sampleResume } from '../sample';

beforeEach(() => {
  localStorage.clear();
  Object.assign(resume, newResume('en'));
});

afterEach(() => {
  vi.useRealTimers();
});

describe('isValidResume', () => {
  it('accepts the shipped sample document', () => {
    expect(isValidResume(sampleResume())).toBe(true);
  });

  it('rejects non-documents and wrong versions', () => {
    expect(isValidResume(null)).toBe(false);
    expect(isValidResume('nope')).toBe(false);
    expect(isValidResume({ version: 2 })).toBe(false);
    expect(isValidResume({ version: 1 })).toBe(false);
  });

  it('rejects a corrupted section order', () => {
    const doc = sampleResume();
    doc.sections.order = ['summary', 'experience'] as unknown as typeof doc.sections.order;
    expect(isValidResume(doc)).toBe(false);
  });

  it('rejects a section order with duplicate kinds', () => {
    const doc = sampleResume();
    doc.sections.order = [
      'summary', 'summary', 'experience', 'education', 'skills', 'projects', 'certifications',
    ] as unknown as typeof doc.sections.order;
    expect(isValidResume(doc)).toBe(false);
  });
});

describe('importResumeText', () => {
  it('imports a valid document into the live state', () => {
    const doc = sampleResume();
    doc.profile.name = 'Imported Person';
    const result = importResumeText(JSON.stringify(doc));
    expect(result).toEqual({ ok: true });
    expect(resume.profile.name).toBe('Imported Person');
  });

  it('rejects malformed JSON and invalid shapes without touching state', () => {
    const before = JSON.stringify(resume);
    expect(importResumeText('garbage').ok).toBe(false);
    expect(importResumeText('{"version":9}').ok).toBe(false);
    expect(JSON.stringify(resume)).toBe(before);
  });

  it('dismisses the welcome overlay on a successful import', () => {
    ui.welcome = true;
    expect(importResumeText(JSON.stringify(sampleResume())).ok).toBe(true);
    expect(ui.welcome).toBe(false);
  });
});

describe('document normalization', () => {
  it('repairs field-level damage instead of crashing renderers', () => {
    const doc = sampleResume() as unknown as {
      meta: Record<string, unknown>;
      profile: Record<string, unknown>;
      experience: Array<Record<string, unknown>>;
      sections: { hidden: Record<string, unknown> };
    };
    doc.meta.template = 'fancy';
    doc.meta.accent = 'neon';
    doc.meta.paperLang = 'klingon';
    doc.profile.name = 42;
    doc.experience[0].bullets = 'not-an-array';
    doc.experience[0].current = 'yes';
    doc.experience[0].id = 'dup';
    doc.experience[1].id = 'dup';
    doc.sections.hidden.skills = 'yes';

    expect(importResumeText(JSON.stringify(doc)).ok).toBe(true);
    expect(resume.meta.template).toBe('classic');
    expect(resume.meta.accent).toBe('blue');
    expect(resume.meta.paperLang).toBe('en');
    expect(resume.profile.name).toBe('');
    expect(resume.experience[0].bullets).toEqual([]);
    expect(resume.experience[0].current).toBe(false);
    expect(resume.experience[0].id).not.toBe(resume.experience[1].id);
    expect(resume.sections.hidden.skills).toBe(false);
  });
});

describe('cross-tab sync', () => {
  it('adopts valid documents written by another tab', () => {
    const other = sampleResume();
    other.profile.name = 'Dari Tab Lain';
    window.dispatchEvent(
      new StorageEvent('storage', { key: 'daisywheel:resume', newValue: JSON.stringify(other) }),
    );
    expect(resume.profile.name).toBe('Dari Tab Lain');
  });

  it('ignores malformed, removed, or unrelated external writes', () => {
    const before = JSON.stringify(resume);
    window.dispatchEvent(new StorageEvent('storage', { key: 'daisywheel:resume', newValue: '{oops' }));
    window.dispatchEvent(new StorageEvent('storage', { key: 'daisywheel:resume', newValue: null }));
    window.dispatchEvent(
      new StorageEvent('storage', { key: 'daisywheel:ui', newValue: JSON.stringify(sampleResume()) }),
    );
    expect(JSON.stringify(resume)).toBe(before);
  });
});

describe('list operations', () => {
  it('adds, reorders, and removes language entries', () => {
    addEntry('languages');
    addEntry('languages');
    addEntry('languages');
    expect(resume.languages).toHaveLength(3);

    const [first, second] = resume.languages;
    moveEntry('languages', first.id, 1);
    expect(resume.languages[0].id).toBe(second.id);

    removeEntry('languages', second.id);
    expect(resume.languages).toHaveLength(2);
    expect(resume.languages.some((entry) => entry.id === second.id)).toBe(false);
  });

  it('ignores moves that would leave the list bounds', () => {
    addEntry('projects');
    const only = resume.projects[0];
    moveEntry('projects', only.id, -1);
    moveEntry('projects', only.id, 1);
    expect(resume.projects).toHaveLength(1);
    expect(resume.projects[0].id).toBe(only.id);
  });

  it('toggles section visibility', () => {
    toggleSection('skills');
    expect(resume.sections.hidden.skills).toBe(true);
    toggleSection('skills');
    expect(resume.sections.hidden.skills).toBe(false);
  });

  it('keeps the section order a permutation of every known kind', () => {
    expect([...resume.sections.order].sort()).toEqual([...SECTION_KINDS].sort());
  });

  it('persists the document through the debounced autosave', () => {
    vi.useFakeTimers();
    addEntry('languages');
    vi.advanceTimersByTime(500);
    const saved = JSON.parse(localStorage.getItem('daisywheel:resume') ?? 'null');
    expect(saved).not.toBeNull();
    expect(saved.languages).toHaveLength(1);
  });

  it('flushSave writes a pending autosave immediately', () => {
    addEntry('languages');
    flushSave();
    const saved = JSON.parse(localStorage.getItem('daisywheel:resume') ?? 'null');
    expect(saved.languages).toHaveLength(1);
  });
});

describe('language switching', () => {
  it('switches translations and persists the choice', () => {
    setLang('en');
    expect(t('topbar.export')).toBe('Export');
    expect(JSON.parse(localStorage.getItem('daisywheel:ui') ?? '{}').lang).toBe('en');
    setLang('id');
    expect(t('topbar.export')).toBe('Ekspor');
  });
});

describe('theme', () => {
  it('persists next to the language and clears back to the device setting', () => {
    setLang('id');
    setTheme('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(JSON.parse(localStorage.getItem('daisywheel:ui') ?? '{}')).toEqual({ lang: 'id', theme: 'dark' });
    setTheme('auto');
    expect(document.documentElement.dataset.theme).toBeUndefined();
    setLang('en');
  });
});

describe('copy slots', () => {
  it('fills named slots and leaves unknown ones visible', () => {
    expect(t('sc.toFix', { n: 3 })).toBe('3 to fix');
    expect(t('sc.toFix')).toBe('{n} to fix');
  });
});
