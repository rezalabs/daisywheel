import { tick } from 'svelte';

/**
 * Moves focus into the first input of the last block matching `selector`
 * after the DOM catches up. Used when the user adds an entry (or bullet)
 * so keyboard users land exactly where the new content expects them, and
 * pointer users get the new field scrolled into view.
 */
export async function focusLastInput(root: Element | null, selector = '.entry'): Promise<void> {
  await tick();
  if (!root) return;
  const blocks = root.querySelectorAll(selector);
  const block = blocks.length > 0 ? blocks[blocks.length - 1] : null;
  const control =
    block instanceof HTMLInputElement || block instanceof HTMLTextAreaElement
      ? block
      : (block ?? root).querySelector('input, textarea');
  if (control instanceof HTMLElement) control.focus();
}
