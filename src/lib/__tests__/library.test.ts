import { beforeEach, describe, expect, it, vi } from 'vitest';
import { sampleResume } from '../sample';

/** The library reads storage when the module loads, so each test boots its
 *  own copy of the app's state on top of the storage it prepared. */
async function boot(storage: Record<string, string> = {}) {
  localStorage.clear();
  for (const [key, value] of Object.entries(storage)) localStorage.setItem(key, value);
  vi.resetModules();
  const lib = await import('../library.svelte');
  const store = await import('../store.svelte');
  return { ...lib, ...store };
}

/** A visitor who has one CV and has picked a language. */
const returning = () => ({
  'daisywheel:resume': JSON.stringify(sampleResume()),
  'daisywheel:ui': JSON.stringify({ lang: 'id' }),
});

beforeEach(() => localStorage.clear());

describe('a returning visitor', () => {
  it('finds their CV and language where they left them', async () => {
    const app = await boot(returning());
    expect(app.resume.profile.name).toBe('Rani Wijaya');
    expect(app.ui.lang).toBe('id');
    expect(app.ui.theme).toBe('auto');
    expect(app.ui.welcome).toBe(false);
    expect(app.library.docs).toHaveLength(1);
    expect(app.docName(app.activeEntry())).toBe('Senior Product Designer');
  });
});

describe('several CVs', () => {
  it('creates, switches, and keeps the open CV under its own key', async () => {
    const app = await boot(returning());
    const first = app.library.activeId;
    expect(app.createDoc()).toBe(true);
    expect(app.resume.profile.name).toBe('');
    app.resume.profile.name = 'Second';
    app.persistNow();
    expect(JSON.parse(localStorage.getItem('daisywheel:resume')!).profile.name).toBe('Second');

    expect(app.openDoc(first)).toBe(true);
    expect(app.resume.profile.name).toBe('Rani Wijaya');
    expect(JSON.parse(localStorage.getItem('daisywheel:resume')!).profile.name).toBe('Rani Wijaya');
    expect(app.library.docs).toHaveLength(2);
  });

  it('survives a reload with every CV intact', async () => {
    const app = await boot(returning());
    app.duplicateDoc(app.library.activeId);
    app.resume.profile.title = 'Tailored';
    app.persistNow();
    const again = await boot({ ...localStorage });
    expect(again.library.docs).toHaveLength(2);
    expect(again.resume.profile.title).toBe('Tailored');
    expect(again.openDoc('main')).toBe(true);
    expect(again.resume.profile.title).toBe('Senior Product Designer');
  });

  it('copies the job ad with the CV, then keeps the two apart', async () => {
    const app = await boot(returning());
    app.setJobAd('Ad one');
    app.duplicateDoc(app.library.activeId);
    expect(app.activeEntry().job).toBe('Ad one');
    app.setJobAd('Ad two');
    app.openDoc('main');
    expect(app.activeEntry().job).toBe('Ad one');
  });

  it('deletes a CV and can put it back', async () => {
    const app = await boot(returning());
    app.createDoc();
    const removed = app.removeDoc('main');
    expect(app.library.docs).toHaveLength(1);
    expect(localStorage.getItem('daisywheel:doc:main')).toBeNull();
    expect(app.restoreDoc(removed!)).toBe(true);
    app.openDoc('main');
    expect(app.resume.profile.name).toBe('Rani Wijaya');
  });

  it('opens a neighbour when the open CV is deleted, and never deletes the last', async () => {
    const app = await boot(returning());
    app.createDoc();
    const blank = app.library.activeId;
    expect(app.removeDoc(blank)).not.toBeNull();
    expect(app.resume.profile.name).toBe('Rani Wijaya');
    expect(app.removeDoc('main')).toBeNull();
    expect(app.library.docs).toHaveLength(1);
  });
});

describe('when storage misbehaves', () => {
  it('re-lists CVs that a damaged index forgot', async () => {
    const app = await boot({
      ...returning(),
      'daisywheel:library': '{broken',
      'daisywheel:doc:lost': JSON.stringify(sampleResume()),
    });
    expect(app.library.docs.map((d) => d.id)).toEqual(['main', 'lost']);
    expect(app.openDoc('lost')).toBe(true);
  });

  it('stays on the current CV when the browser refuses to write', async () => {
    const app = await boot(returning());
    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });
    expect(app.createDoc()).toBe(false);
    expect(app.resume.profile.name).toBe('Rani Wijaya');
    expect(app.library.docs).toHaveLength(1);
    setItem.mockRestore();
  });
});
