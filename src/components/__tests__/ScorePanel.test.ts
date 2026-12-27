import { beforeEach, describe, expect, it } from 'vitest';
import { cleanup, render } from '@testing-library/svelte';
import ScorePanel from '../ScorePanel.svelte';
import { resume } from '../../lib/store.svelte';
import { sampleResume } from '../../lib/sample';
import { newResume } from '../../lib/types';

beforeEach(() => {
  cleanup();
});

describe('ScorePanel', () => {
  it('shows the low band for a blank document', () => {
    Object.assign(resume, newResume('en'));
    const { container } = render(ScorePanel);
    expect(container.querySelector('.ring-num')?.textContent).toBe('10');
    expect(container.textContent).toContain('Needs work');
  });

  it('labels the score as indicative next to the title', () => {
    Object.assign(resume, newResume('en'));
    const { container } = render(ScorePanel);
    expect(container.textContent).toContain('indicative');
  });

  it('shows a perfect score for the sample and the passing band label', () => {
    Object.assign(resume, sampleResume());
    const { container } = render(ScorePanel);
    expect(container.querySelector('.ring-num')?.textContent).toBe('100');
    expect(container.textContent).toContain('ATS-ready!');
  });

  it('lists every check with failed ones first once tips are opened', async () => {
    Object.assign(resume, newResume('id'));
    const { container, getByRole } = render(ScorePanel);
    getByRole('button', { name: /to fix/ }).click();
    await new Promise((resolve) => setTimeout(resolve, 30));
    const labels = Array.from(container.querySelectorAll('.tip-label')).map((l) => l.textContent);
    expect(labels).toHaveLength(12);
    expect(container.querySelectorAll('.tip.fail').length).toBeGreaterThan(0);
  });

  it('marks failed checks with a visible text cue, not color alone', async () => {
    Object.assign(resume, newResume('en'));
    const { container, getByRole } = render(ScorePanel);
    getByRole('button', { name: /to fix/ }).click();
    await new Promise((resolve) => setTimeout(resolve, 30));
    const failDots = Array.from(container.querySelectorAll('.tip.fail .tip-dot')).map((d) => d.textContent);
    expect(failDots.length).toBeGreaterThan(0);
    expect(failDots.every((text) => text === '!')).toBe(true);
    expect(container.querySelector('.advice')?.textContent).toContain('marked items');
  });

  it('opens one petal per passing check', () => {
    Object.assign(resume, newResume('en'));
    const { container } = render(ScorePanel);
    expect(container.querySelectorAll('.wheel .petal')).toHaveLength(12);
    /* A blank page is only the right length. */
    expect(container.querySelectorAll('.wheel .petal.open')).toHaveLength(1);
  });

  it('says how many checks are left, then that all pass', () => {
    Object.assign(resume, newResume('en'));
    expect(render(ScorePanel).getByRole('button', { name: '11 to fix' })).toBeTruthy();
    cleanup();
    Object.assign(resume, sampleResume());
    expect(render(ScorePanel).getByRole('button', { name: 'All 12 pass' })).toBeTruthy();
  });
});
