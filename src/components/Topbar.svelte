<script lang="ts">
  import Brand from './Brand.svelte';
  import LangSwitch from './LangSwitch.svelte';
  import LibraryMenu from './LibraryMenu.svelte';
  import ThemeButton from './ThemeButton.svelte';
  import { t, ui } from '../lib/store.svelte';
  import { history, redo, undo } from '../lib/history.svelte';
  import { online } from 'svelte/reactivity/window';

  let {
    onimport,
    onexport,
    onsample,
    onreset,
    onprint,
  }: {
    onimport: () => void;
    onexport: () => void;
    onsample: () => void;
    onreset: () => void;
    onprint: () => void;
  } = $props();

  const saveText = $derived(
    ui.saveState === 'saving'
      ? t('save.saving')
      : ui.saveState === 'error'
        ? t('save.error')
        : t('save.saved'),
  );
</script>

<header class="topbar on-casing" inert={ui.welcome}>
  <Brand />

  <LibraryMenu {onimport} {onexport} {onsample} {onreset} />

  <div class="cluster">
    <button class="btn quiet icon" type="button" disabled={!history.canUndo} onclick={undo} aria-label={t('topbar.undo')} title="{t('topbar.undo')} (Ctrl+Z)">
      <svg viewBox="0 0 16 16" width="17" height="17" aria-hidden="true">
        <path d="M5.5 2.5 L2.5 5.5 L5.5 8.5 M2.5 5.5 h7 a4 4 0 0 1 0 8 H6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
    </button>
    <button class="btn quiet icon" type="button" disabled={!history.canRedo} onclick={redo} aria-label={t('topbar.redo')} title="{t('topbar.redo')} (Ctrl+Shift+Z)">
      <svg viewBox="0 0 16 16" width="17" height="17" aria-hidden="true">
        <path d="M10.5 2.5 L13.5 5.5 L10.5 8.5 M13.5 5.5 h-7 a4 4 0 0 0 0 8 H10" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
    </button>
  </div>

  <p class="save" aria-live="polite">
    <svg class="save-mark {ui.saveState}" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
      {#if ui.saveState === 'saving'}
        <circle cx="3.5" cy="8" r="1.7" /><circle cx="8" cy="8" r="1.7" /><circle cx="12.5" cy="8" r="1.7" />
      {:else if ui.saveState === 'error'}
        <path d="M8 2.5 v7 M8 12.6 v0.4" />
      {:else}
        <path d="M3 8.5 l3.2 3.2 L13 4.8" />
      {/if}
    </svg>
    <span class="save-text">{saveText}</span>
    <span class="save-note">{online.current === false ? t('save.offline') : t('save.local')}</span>
  </p>

  <div class="cluster prefs">
    <ThemeButton />
    <LangSwitch />
  </div>

  <div class="cluster actions">
    <button class="btn quiet file-btn" type="button" onclick={onimport} title={t('topbar.import')}>
      <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
        <path d="M8 10.5 V2.5 M5 5.5 L8 2.5 L11 5.5 M2.5 11 v2.5 h11 V11" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
      <span class="btn-text">{t('topbar.import')}</span>
    </button>
    <button class="btn quiet file-btn" type="button" onclick={onexport} title={t('topbar.export')}>
      <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
        <path d="M8 2.5 v8 M5 7.5 L8 10.5 L11 7.5 M2.5 11 v2.5 h11 V11" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
      <span class="btn-text">{t('topbar.export')}</span>
    </button>
    <button class="btn primary" type="button" onclick={onprint}>
      <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
        <path d="M4.5 6 V2 h7 v4 M4.5 12.5 h-2 v-5.5 h11 v5.5 h-2 M4.5 10.5 h7 v3.5 h-7 z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" />
      </svg>
      <span>{t('topbar.print')}</span>
    </button>
  </div>
</header>

<style>
  .topbar {
    position: relative;
    z-index: 20;
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: var(--space-2) var(--space-3);
    padding: var(--space-3) var(--space-4);
  }
  .cluster { display: flex; align-items: center; gap: var(--space-1); }
  .prefs { gap: var(--space-2); }
  .actions .primary { margin-inline-start: var(--space-2); }

  .save {
    display: flex;
    align-items: center;
    gap: var(--space-1);
    margin: 0 auto 0 0;
    font-size: var(--text-xs);
    color: var(--text-muted);
  }
  .save-text { font-weight: 700; color: var(--text); }
  .save-note::before { content: ' '; }
  .save-mark { fill: none; stroke: currentcolor; stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; }
  .save-mark.saving { fill: currentcolor; stroke: none; }
  .save-mark.error { color: var(--yolk); }

  @media (max-width: 1240px) {
    .save-note { display: none; }
  }
  @media (max-width: 1100px) {
    .btn-text {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
    }
    .file-btn { width: var(--control-sm); padding: 0; }
  }

  /* Tablets and phones: the name and the open CV share the first row; the
   * second has the controls, ending in Save PDF. 180px is the brand plus
   * its gap, so nothing else fits beside the CV switcher. */
  @media (max-width: 900px) {
    .topbar { gap: var(--space-2); }
    .topbar > :global(.library) { flex: 1 1 calc(100% - 180px); max-width: calc(100% - 180px); }
  }
  /* Import and export move into the CV menu, and the save state speaks
   * through its icon. */
  @media (max-width: 600px) {
    .topbar { padding: var(--space-2) var(--space-3); gap: var(--space-2) 6px; }
    .save-text {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
    }
    .file-btn { display: none; }
    .prefs { gap: var(--space-1); }
    .actions .primary { margin: 0; padding: 0 var(--space-3); }
    .actions .primary svg { display: none; }
  }
  @media (max-width: 345px) {
    .actions,
    .actions .primary { flex: 1 1 100%; }
  }
</style>
