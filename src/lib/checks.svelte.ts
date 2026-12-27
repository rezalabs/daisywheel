import { tick } from 'svelte';
import { CHECK_KEYS, computeScore, type CheckKey, type ScoreResult } from './score';
import { resume, ui, type SectionId } from './store.svelte';

/**
 * Connects the twelve checks to the editor: which section answers for which
 * check, and how to take someone straight to the field that would pass it.
 */

const score = $derived(computeScore(resume, ui.pages));

/** The live score, shared by the wheel, the section heads, and the nav. */
export function currentScore(): ScoreResult {
  return score;
}

const CHECK_SECTION: Record<CheckKey, SectionId | null> = {
  contact: 'profile',
  title: 'profile',
  links: 'profile',
  summary: 'summary',
  experience: 'experience',
  dates: 'experience',
  bullets: 'experience',
  quant: 'experience',
  verbs: 'experience',
  skills: 'skills',
  education: 'education',
  /* Length is a property of the whole page, not of one section. */
  length: null,
};

/** Checks a section answers for, in petal order. Sections that no check
 *  looks at (projects, certifications, languages) return an empty list. */
export function sectionChecks(id: SectionId): Array<{ key: CheckKey; pass: boolean }> {
  return score.checks.filter((c) => CHECK_SECTION[c.key] === id);
}

const isEmptyControl = (el: Element): boolean =>
  (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) && !el.disabled && el.value.trim() === '';

/**
 * Opens whatever hides the relevant field and moves focus to it. Fields
 * declare the checks they feed with `data-check`; the first empty one wins,
 * then the first one, then the section's "Add" button.
 */
export async function goToCheck(key: CheckKey): Promise<void> {
  if (key === 'length') {
    resume.meta.template = 'compact';
    document.querySelector<HTMLElement>('[data-template="compact"]')?.focus();
    return;
  }
  ui.tab = 'edit';
  ui.focus = false;
  const id = CHECK_SECTION[key];
  if (id) ui.folded[id] = false;
  /* The dates check also reads education, so that section must be open too. */
  if (key === 'dates') ui.folded.education = false;
  await tick();

  const fields = Array.from(document.querySelectorAll<HTMLElement>(`.editor-pane [data-check~="${key}"]`));
  const target =
    fields.find(isEmptyControl) ??
    /* A bullet count that is short needs one more row, not an edit. */
    (key === 'bullets' ? shortBulletEntry() : null) ??
    fields[0] ??
    document.querySelector<HTMLElement>(`#sec-${id} .add-btn`);
  strike(target);
}

function shortBulletEntry(): HTMLElement | null {
  const index = resume.experience.findIndex((e) => e.bullets.filter((b) => b.trim()).length < 2);
  return document.querySelectorAll<HTMLElement>('#sec-experience .bullet-add')[index] ?? null;
}

/** Scrolls to an element, focuses it, and flashes it once so the eye lands
 *  where the focus did. */
function strike(target: HTMLElement | null | undefined): void {
  if (!target) return;
  target.scrollIntoView({ block: 'center' });
  target.focus({ preventScroll: true });
  target.classList.remove('struck');
  void target.offsetWidth;
  target.classList.add('struck');
  target.addEventListener('animationend', () => target.classList.remove('struck'), { once: true });
}

/** Pass or fail for each petal, in wheel order. */
export function petalStates(): boolean[] {
  return CHECK_KEYS.map((key) => score.checks.some((c) => c.key === key && c.pass));
}
