import { beforeEach, describe, expect, it } from 'vitest';
import { cleanup, render } from '@testing-library/svelte';
import Preview from '../Preview.svelte';
import { resume, ui } from '../../lib/store.svelte';
import { sampleResume } from '../../lib/sample';
import { newResume } from '../../lib/types';

beforeEach(() => {
  cleanup();
  Object.assign(resume, sampleResume());
});

describe('Preview (A4 paper)', () => {
  it('shows an inviting empty state for a blank document', () => {
    Object.assign(resume, newResume('en'));
    const { container } = render(Preview);
    const paper = container.querySelector('.paper');
    expect(paper).toBeTruthy();
    expect(container.querySelector('.paper-empty')?.textContent).toContain('Personal details');
    expect(container.querySelectorAll('.p-h2')).toHaveLength(0);
  });

  it('renders the sample: name, contact, and all seven section headings', () => {
    const { container } = render(Preview);
    expect(container.querySelector('.p-name')?.textContent).toBe('Rani Wijaya');
    expect(container.querySelector('.p-contact')?.textContent).toContain('rani.wijaya@email.com');
    const headings = Array.from(container.querySelectorAll('.p-h2')).map((h) => h.textContent);
    expect(headings).toEqual([
      'Summary',
      'Work Experience',
      'Education',
      'Skills',
      'Projects',
      'Certifications',
      'Languages',
    ]);
  });

  it('renders every experience bullet as a list item', () => {
    const { container } = render(Preview);
    expect(container.querySelectorAll('.p-bullets li')).toHaveLength(7);
  });

  it('marks a present role with the localized present word', () => {
    const { container } = render(Preview);
    expect(container.querySelector('.p-date')?.textContent).toContain('Present');
  });

  it('prints no date slot, and so no separator, for an entry without one', () => {
    Object.assign(resume.experience[0], { start: '', end: '', current: false });
    Object.assign(resume.education[0], { start: '', end: '' });
    Object.assign(resume.certifications[0], { issuer: '', year: '' });
    const dates = Array.from(render(Preview).container.querySelectorAll('.p-date'), (el) => el.textContent?.trim());
    /* Two dated jobs and the project link remain. */
    expect(dates).toHaveLength(3);
    expect(dates).not.toContain('');
  });

  it('switches the paper language, template, and accent from meta', () => {
    resume.meta.paperLang = 'id';
    resume.meta.template = 'compact';
    resume.meta.accent = 'teal';
    const { container } = render(Preview);
    const paper = container.querySelector('.paper');
    expect(paper?.getAttribute('class')).toContain('tpl-compact');
    expect(paper?.getAttribute('style')).toContain('#147D71');
    const headings = Array.from(container.querySelectorAll('.p-h2')).map((h) => h.textContent);
    expect(headings).toEqual([
      'Ringkasan',
      'Pengalaman Kerja',
      'Pendidikan',
      'Keahlian',
      'Proyek',
      'Sertifikasi',
      'Bahasa',
    ]);
    expect(container.querySelector('.p-date')?.textContent).toContain('Sekarang');
  });

  it('hides a section when toggled off but keeps the rest in order', () => {
    resume.sections.hidden.certifications = true;
    const headings = Array.from(render(Preview).container.querySelectorAll('.p-h2')).map(
      (h) => h.textContent,
    );
    expect(headings).not.toContain('Certifications');
    expect(headings).toHaveLength(6);
  });

  it('follows a custom section order on the paper', () => {
    resume.sections.order = [
      'summary',
      'skills',
      'experience',
      'education',
      'projects',
      'certifications',
      'languages',
    ];
    const headings = Array.from(render(Preview).container.querySelectorAll('.p-h2')).map(
      (h) => h.textContent,
    );
    expect(headings[1]).toBe('Skills');
    expect(headings[2]).toBe('Work Experience');
  });

  it('keeps the page estimate while the paper has no layout height', async () => {
    /* jsdom reports zero layout height, like a paper hidden behind the
     * inactive mobile tab; that must not overwrite the estimate. */
    ui.pages = 2;
    render(Preview);
    await new Promise((resolve) => setTimeout(resolve, 60));
    expect(ui.pages).toBe(2);
    ui.pages = null;
  });

  it('scales the paper type with the text size and leaves the default at 1', () => {
    const size = () => container.querySelector('.paper')?.getAttribute('style');
    const { container } = render(Preview);
    expect(size()).toContain('--paper-size: 1');
    cleanup();
    resume.meta.size = 's';
    expect(render(Preview).container.querySelector('.paper')?.getAttribute('style')).toContain('--paper-size: 0.94');
  });
});
