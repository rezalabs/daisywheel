import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render } from '@testing-library/svelte';
import PreviewToolbar from '../PreviewToolbar.svelte';
import { resume, ui } from '../../lib/store.svelte';
import { sampleResume } from '../../lib/sample';

afterEach(() => {
  cleanup();
  ui.focus = false;
  ui.pages = null;
  ui.lang = 'en';
});

describe('PreviewToolbar', () => {
  it('switches templates and accents from the strip', () => {
    Object.assign(resume, sampleResume());
    const { getByRole } = render(PreviewToolbar);

    getByRole('button', { name: 'Classic' }).click();
    expect(resume.meta.template).toBe('classic');
    getByRole('button', { name: 'Compact' }).click();
    expect(resume.meta.template).toBe('compact');

    getByRole('button', { name: 'Teal' }).click();
    expect(resume.meta.accent).toBe('teal');
  });

  it('switches the paper language', () => {
    Object.assign(resume, sampleResume());
    const { getByRole } = render(PreviewToolbar);
    getByRole('group', { name: 'CV language' }).querySelectorAll('button')[0].click();
    expect(resume.meta.paperLang).toBe('id');
  });

  it('uses the singular page label for one page and the plural otherwise', async () => {
    Object.assign(resume, sampleResume());
    ui.pages = 1;
    const { container } = render(PreviewToolbar);
    const note = () => container.querySelector('.pages-note')?.textContent?.replace(/\s+/g, ' ').trim();
    expect(note()).toBe('≈ 1 A4 page');
    ui.pages = 2;
    await new Promise((resolve) => setTimeout(resolve, 30));
    expect(note()).toBe('≈ 2 A4 pages');
  });

  it('toggles focus mode with a labeled state change', async () => {
    Object.assign(resume, sampleResume());
    const { getByRole } = render(PreviewToolbar);
    const focusBtn = getByRole('button', { name: 'Focus' });

    expect(ui.focus).toBe(false);
    focusBtn.click();
    expect(ui.focus).toBe(true);
    await new Promise((resolve) => setTimeout(resolve, 30));
    expect(getByRole('button', { name: 'Exit focus' })).toBeTruthy();

    getByRole('button', { name: 'Exit focus' }).click();
    expect(ui.focus).toBe(false);
  });
});
