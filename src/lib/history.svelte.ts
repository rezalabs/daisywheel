import { resume, ui, isBlankResume } from './store.svelte';
import type { Resume } from './types';

/**
 * Undo and redo for the open CV. Snapshots are JSON strings: a CV is a few
 * KB, so sixty of them cost less than one photo. History lives in memory and
 * is kept per CV, so switching away and back does not lose it.
 */

const LIMIT = 60;
/** Typing pauses longer than this end an undo step. */
const SETTLE_MS = 450;

interface Stack {
  past: string[];
  future: string[];
}

// Bookkeeping that no template reads, so it does not need to be reactive.
// eslint-disable-next-line svelte/prefer-svelte-reactivity
const stacks = new Map<string, Stack>();
let activeId = '';
let stack: Stack = { past: [], future: [] };
let settled = JSON.stringify(resume);
let timer: ReturnType<typeof setTimeout> | null = null;

export const history = $state({ canUndo: false, canRedo: false });

function refresh(): void {
  history.canUndo = stack.past.length > 0;
  history.canRedo = stack.future.length > 0;
}

/** Ends the current undo step now. Call it before a one-shot operation
 *  (import, reset, delete) so undoing it does not also undo typing. */
export function checkpoint(): void {
  if (timer !== null) clearTimeout(timer);
  timer = null;
  const now = JSON.stringify(resume);
  if (now === settled) return;
  stack.past.push(settled);
  if (stack.past.length > LIMIT) stack.past.shift();
  stack.future = [];
  settled = now;
  refresh();
}

/** Called on every change to the document. */
export function trackChange(): void {
  if (timer !== null) clearTimeout(timer);
  timer = setTimeout(checkpoint, SETTLE_MS);
  /* Undo should light up on the first keystroke, not after the pause. */
  if (JSON.stringify(resume) !== settled) history.canUndo = true;
}

function travel(from: string[], to: string[]): void {
  const target = from.pop();
  if (target === undefined) return;
  to.push(settled);
  settled = target;
  Object.assign(resume, JSON.parse(target) as Resume);
  if (!isBlankResume(resume)) ui.welcome = false;
  refresh();
}

export function undo(): void {
  checkpoint();
  travel(stack.past, stack.future);
}

export function redo(): void {
  checkpoint();
  travel(stack.future, stack.past);
}

/** Points history at another CV once its content is live. */
export function switchHistory(id: string): void {
  if (timer !== null) clearTimeout(timer);
  timer = null;
  if (activeId) stacks.set(activeId, stack);
  activeId = id;
  stack = stacks.get(id) ?? { past: [], future: [] };
  settled = JSON.stringify(resume);
  refresh();
}
