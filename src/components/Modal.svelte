<script lang="ts">
  import type { Snippet } from 'svelte';
  import { onMount } from 'svelte';
  import { t } from '../lib/store.svelte';

  /** Every dialog in the app. The native element keeps focus inside and makes
   *  the page behind inert; focus returns to the opener on close. */
  let {
    title,
    onclose,
    children,
    actions,
    wide = false,
    closable = true,
  }: {
    title: string;
    onclose: () => void;
    children: Snippet;
    actions?: Snippet;
    wide?: boolean;
    closable?: boolean;
  } = $props();

  let dialog: HTMLDialogElement;

  onMount(() => {
    /* The element is removed rather than closed, so the browser does not
     * give focus back by itself. */
    const opener = document.activeElement;
    dialog.showModal();
    return () => {
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus();
    };
  });

  function oncancel(event: Event): void {
    event.preventDefault();
    onclose();
  }
</script>

<!-- The backdrop click is a pointer shortcut; the keyboard has Escape. -->
<dialog
  class="overlay on-panel"
  class:wide
  aria-labelledby="dialog-title"
  bind:this={dialog}
  {oncancel}
  onclick={(e) => { if (e.target === dialog) onclose(); }}
>
  <div class="body scroll-y">
    <header>
      <h2 id="dialog-title">{title}</h2>
      {#if closable}
        <button class="btn quiet icon" type="button" onclick={onclose} aria-label={t('common.close')} title={t('common.close')}>
          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
            <path d="M3 3 l10 10 M13 3 l-10 10" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
          </svg>
        </button>
      {/if}
    </header>
    {@render children()}
    {#if actions}<div class="actions">{@render actions()}</div>{/if}
  </div>
</dialog>

<style>
  .overlay {
    width: min(460px, calc(100vw - 2 * var(--space-4)));
    max-width: none;
    max-height: calc(100dvh - 2 * var(--space-4));
    padding: 0;
    overflow: hidden;
    background: var(--surface-page);
    border: none;
    border-radius: var(--radius-panel);
    box-shadow: var(--shadow-overlay);
    animation: feed-in var(--duration-feed) var(--ease-feed);
  }
  .overlay.wide { width: min(720px, calc(100vw - 2 * var(--space-4))); }
  .overlay::backdrop { background: var(--scrim); }
  .body {
    max-height: calc(100dvh - 2 * var(--space-4));
    padding: var(--space-5);
    overflow: auto;
  }
  header { display: flex; align-items: flex-start; justify-content: space-between; gap: var(--space-3); margin-bottom: var(--space-2); }
  h2 { margin: 0; font-family: var(--font-display); font-size: var(--text-xl); font-weight: var(--weight-display); line-height: 1.2; }
  /* Stays in reach while a long dialog scrolls; the negative offsets cancel
   * the body's padding so nothing shows below it. */
  .actions {
    position: sticky;
    bottom: calc(-1 * var(--space-5));
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: var(--space-2);
    margin: var(--space-3) calc(-1 * var(--space-5)) calc(-1 * var(--space-5));
    padding: var(--space-3) var(--space-5) var(--space-5);
    background: var(--surface-page);
  }
  @keyframes feed-in {
    from { opacity: 0; transform: translateY(-14px); }
  }
  @media (max-width: 480px) {
    .body { padding: var(--space-4); }
    .actions { bottom: calc(-1 * var(--space-4)); margin: var(--space-3) calc(-1 * var(--space-4)) calc(-1 * var(--space-4)); padding: var(--space-3) var(--space-4) var(--space-4); }
  }
</style>
