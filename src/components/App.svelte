<script lang="ts">
  import Topbar from './Topbar.svelte';
  import FormPanel from './form/FormPanel.svelte';
  import Preview from './Preview.svelte';
  import PreviewToolbar from './PreviewToolbar.svelte';
  import ScorePanel from './ScorePanel.svelte';
  import Welcome from './Welcome.svelte';
  import ConfirmDialog from './ConfirmDialog.svelte';
  import PlainTextDialog from './PlainTextDialog.svelte';
  import JobMatchDialog from './JobMatchDialog.svelte';
  import { onMount } from 'svelte';
  import {
    resume,
    ui,
    t,
    scheduleSave,
    flushSave,
    exportResume,
    importResumeText,
    loadSample,
    isValidResume,
    isBlankResume,
  } from '../lib/store.svelte';
  import { newResume } from '../lib/types';
  import { sampleResume } from '../lib/sample';
  import { MediaQuery } from 'svelte/reactivity';
  import { checkpoint, redo, trackChange, undo } from '../lib/history.svelte';
  import { dismissToast, showToast, toasts } from '../lib/toast.svelte';
  import { APP_NAME } from '../lib/site';
  import { RESUME_KEY } from '../lib/storage';

  type DialogState =
    | { kind: 'reset' }
    | { kind: 'replace'; text: string; isSample: boolean }
    | { kind: 'plaintext' }
    | { kind: 'jobmatch' }
    | null;

  let dialog = $state<DialogState>(null);
  let fileInput: HTMLInputElement;

  onMount(() => {
    /* The stored CV is on screen now; stop hiding the welcome screen. */
    delete document.documentElement.dataset.returning;
    if (import.meta.env.PROD && 'serviceWorker' in navigator) void registerWorker();
  });

  /** Keeps the app usable offline (public/sw.js). The first visit loads its
   *  files before the worker is in charge, so they are handed over once. */
  async function registerWorker(): Promise<void> {
    try {
      const base = import.meta.env.BASE_URL.endsWith('/') ? import.meta.env.BASE_URL : `${import.meta.env.BASE_URL}/`;
      await navigator.serviceWorker.register(`${base}sw.js`);
      const { active } = await navigator.serviceWorker.ready;
      const loaded = performance.getEntriesByType('resource').map((entry) => entry.name);
      active?.postMessage({ type: 'keep', urls: [location.origin + base, ...loaded] });
    } catch {
      /* No worker, no offline copy; everything else works the same. */
    }
  }

  /* Autosave on any document change (skip the initial run). */
  let firstSaveRun = true;
  $effect(() => {
    void JSON.stringify(resume);
    if (firstSaveRun) {
      firstSaveRun = false;
      return;
    }
    trackChange();
    scheduleSave();
  });

  /* ---------------------------------------------------------------- */
  /* Actions                                                           */
  /* ---------------------------------------------------------------- */

  /* Judges the live document, not localStorage: the autosave debounce makes
   * stored state up to 350ms stale, which could skip the overwrite warning. */
  function hasExistingWork(): boolean {
    return !isBlankResume(resume);
  }

  /** A CV document is a few KB of JSON; anything near a megabyte is wrong. */
  const MAX_IMPORT_BYTES = 1_000_000;

  function onfilepicked(event: Event): void {
    const input = event.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    handleImportFile(file);
    /* Reset so picking the same file twice still fires a change event. */
    input.value = '';
  }

  function handleImportFile(file: File): void {
    if (file.size > MAX_IMPORT_BYTES) {
      showToast(t('import.tooLarge'));
      return;
    }
    file.text().then(handleImport, () => showToast(t('import.error')));
  }

  function handleImport(text: string): void {
    if (!isValidDocText(text)) {
      showToast(t('import.error'));
      return;
    }
    if (hasExistingWork()) {
      dialog = { kind: 'replace', text, isSample: false };
      return;
    }
    applyImport(text);
  }

  function isValidDocText(text: string): boolean {
    try {
      return isValidResume(JSON.parse(text) as unknown);
    } catch {
      return false;
    }
  }

  /* Dismissing first clears the toast the action came from, so the function
   * is taken out of it before that happens. */
  function runToastAction(run: () => void): void {
    dismissToast();
    run();
  }

  const undoAction = () => ({ label: t('undo.action'), run: undo });

  function applyImport(text: string): void {
    const replaced = hasExistingWork();
    checkpoint();
    const result = importResumeText(text);
    if (!result.ok) showToast(t('import.error'));
    else showToast(t('import.success'), replaced ? { action: undoAction() } : {});
  }

  function handleSample(): void {
    if (hasExistingWork()) {
      dialog = { kind: 'replace', text: JSON.stringify(sampleResume()), isSample: true };
      return;
    }
    loadSample();
  }

  function handleExport(): void {
    exportResume();
    showToast(t('export.done'));
  }

  function handleReset(): void {
    dialog = { kind: 'reset' };
  }

  function confirmDialog(): void {
    const d = dialog;
    dialog = null;
    if (d?.kind === 'reset') {
      checkpoint();
      Object.assign(resume, newResume(ui.lang));
      localStorage.removeItem(RESUME_KEY);
      ui.welcome = true;
      showToast(t('toast.cleared'), { action: undoAction() });
    } else if (d?.kind === 'replace') {
      applyImport(d.text);
    }
  }

  /* ---------------------------------------------------------------- */
  /* Printing: the print layout is pure CSS. JS only swaps the document */
  /* title so the suggested PDF filename is "CV - Name".               */
  /* ---------------------------------------------------------------- */

  let previousTitle = '';

  function preparePrint(): void {
    previousTitle = document.title;
    const name = resume.profile.name.trim();
    document.title = name ? `CV - ${name}` : APP_NAME;
  }

  function finishPrint(): void {
    document.title = previousTitle;
  }

  $effect(() => {
    window.addEventListener('beforeprint', preparePrint);
    window.addEventListener('afterprint', finishPrint);
    return () => {
      window.removeEventListener('beforeprint', preparePrint);
      window.removeEventListener('afterprint', finishPrint);
    };
  });

  function handlePrint(): void {
    /* The OS dialog blocks the screen; the toast waits afterwards with the
     * one hint that matters for a clean PDF (destination and paper size). */
    showToast(t('print.hint'), { ms: 6000 });
    window.print();
  }

  /* Drag-and-drop import anywhere on the page, with a visible drop target
   * while a file is being dragged over the window. */
  let dragDepth = $state(0);

  function isFileDrag(event: DragEvent): boolean {
    return event.dataTransfer?.types.includes('Files') ?? false;
  }

  function ondragenter(event: DragEvent): void {
    if (!isFileDrag(event)) return;
    event.preventDefault();
    dragDepth++;
  }

  function ondragleave(event: DragEvent): void {
    if (!isFileDrag(event)) return;
    dragDepth = Math.max(0, dragDepth - 1);
  }

  function ondrop(event: DragEvent): void {
    event.preventDefault();
    dragDepth = 0;
    const file = event.dataTransfer?.files?.[0];
    if (!file) return;
    handleImportFile(file);
  }
  function ondragover(event: DragEvent): void {
    event.preventDefault();
  }

  /* Inside a text field the browser's own undo knows more than ours. */
  function isTyping(target: EventTarget | null): boolean {
    return target instanceof HTMLTextAreaElement || (target instanceof HTMLInputElement && target.type !== 'checkbox');
  }

  function onkeydown(event: KeyboardEvent): void {
    if (!(event.ctrlKey || event.metaKey) || event.altKey || dialog || ui.welcome) return;
    const key = event.key.toLowerCase();
    if (key === 's') {
      /* Work saves itself; a "save this web page" dialog helps nobody. */
      event.preventDefault();
      flushSave();
      showToast(ui.saveState === 'error' ? t('save.error') : `${t('save.saved')}, ${t('save.local')}.`);
    } else if ((key === 'z' || key === 'y') && !isTyping(event.target)) {
      event.preventDefault();
      if (key === 'y' || event.shiftKey) redo();
      else undo();
    }
  }

  /* Below this width the editor and preview become tabs (see the matching
   * media query in the styles); above it both panes show side by side. */
  const tabbed = new MediaQuery('max-width: 1023px');

  type Tab = 'edit' | 'preview';
  const TAB_ORDER: Tab[] = ['edit', 'preview'];
  let tabButtons: Record<Tab, HTMLButtonElement | undefined> = $state({ edit: undefined, preview: undefined });

  function selectTab(tab: Tab): void {
    ui.tab = tab;
    tabButtons[tab]?.focus();
  }

  /* Tabs pattern: arrow keys wrap between tabs, Home and End jump to the
   * ends, and each move also activates the tab. */
  function ontabkeydown(event: KeyboardEvent): void {
    const index = TAB_ORDER.indexOf(ui.tab);
    const last = TAB_ORDER.length - 1;
    const target =
      event.key === 'ArrowRight' ? (index + 1) % TAB_ORDER.length
      : event.key === 'ArrowLeft' ? (index - 1 + TAB_ORDER.length) % TAB_ORDER.length
      : event.key === 'Home' ? 0
      : event.key === 'End' ? last
      : -1;
    if (target === -1) return;
    event.preventDefault();
    selectTab(TAB_ORDER[target]);
  }
</script>

<svelte:window ondrop={ondrop} ondragover={ondragover} ondragenter={ondragenter} ondragleave={ondragleave} {onkeydown} />

<div class="app">
  <input bind:this={fileInput} type="file" accept="application/json,.json" aria-label={t('topbar.import')} onchange={onfilepicked} hidden />
  <Topbar
    onimport={() => fileInput.click()}
    onexport={handleExport}
    onsample={handleSample}
    onreset={handleReset}
    onprint={handlePrint}
  />

  {#if ui.saveState === 'error'}
    <div class="save-failed" role="alert">
      <p>{t('save.failed')}</p>
      <button class="btn small" type="button" onclick={handleExport}>{t('save.failedAction')}</button>
    </div>
  {/if}

  <section aria-label={t('tabs.label')}>
    <div class="tabs on-casing" role="tablist" aria-label={t('tabs.label')} inert={ui.welcome} tabindex="-1" onkeydown={ontabkeydown}>
      <button
        type="button"
        role="tab"
        id="tab-edit"
        aria-controls="panel-edit"
        aria-selected={ui.tab === 'edit'}
        tabindex={ui.tab === 'edit' ? 0 : -1}
        class="tab"
        class:active={ui.tab === 'edit'}
        bind:this={tabButtons.edit}
        onclick={() => selectTab('edit')}
      >{t('tabs.edit')}</button>
      <button
        type="button"
        role="tab"
        id="tab-preview"
        aria-controls="panel-preview"
        aria-selected={ui.tab === 'preview'}
        tabindex={ui.tab === 'preview' ? 0 : -1}
        class="tab"
        class:active={ui.tab === 'preview'}
        bind:this={tabButtons.preview}
        onclick={() => selectTab('preview')}
      >{t('tabs.preview')}</button>
    </div>
  </section>

  <main class="workspace" class:focus={ui.focus} inert={ui.welcome}>
    <!-- The paper and the welcome screen bring their own headings; this one
         names the page for anyone moving through it by headings. -->
    {#if !ui.welcome}<h1 class="sr-only">{APP_NAME}</h1>{/if}
    <section
      id="panel-edit"
      class="pane editor-pane"
      class:active={ui.tab === 'edit'}
      role={tabbed.current ? 'tabpanel' : undefined}
      aria-labelledby={tabbed.current ? 'tab-edit' : undefined}
      aria-label={tabbed.current ? undefined : t('tabs.edit')}
    >
      <FormPanel />
    </section>
    <section
      id="panel-preview"
      class="pane preview-pane"
      class:active={ui.tab === 'preview'}
      role={tabbed.current ? 'tabpanel' : undefined}
      aria-labelledby={tabbed.current ? 'tab-preview' : undefined}
      aria-label={tabbed.current ? undefined : t('tabs.preview')}
    >
      <div class="pv-bar on-platen">
        <ScorePanel />
        <PreviewToolbar onplaintext={() => (dialog = { kind: 'plaintext' })} onjobmatch={() => (dialog = { kind: 'jobmatch' })} />
      </div>
      <Preview />
    </section>
  </main>

  {#if ui.welcome}
    <Welcome onstart={() => { Object.assign(resume, newResume(ui.lang)); ui.welcome = false; scheduleSave(); }} onsample={loadSample} onimport={() => fileInput.click()} />
  {/if}

  {#if dialog}
    {#if dialog.kind === 'reset'}
      <ConfirmDialog
        title={t('confirm.resetTitle')}
        body={t('confirm.resetBody')}
        yes={t('confirm.yes')}
        no={t('confirm.no')}
        onconfirm={confirmDialog}
        oncancel={() => (dialog = null)}
      />
    {:else if dialog.kind === 'plaintext'}
      <PlainTextDialog onclose={() => (dialog = null)} />
    {:else if dialog.kind === 'jobmatch'}
      <JobMatchDialog onclose={() => (dialog = null)} />
    {:else}
      <ConfirmDialog
        title={t('confirm.importTitle')}
        body={t('confirm.importBody')}
        yes={t('confirm.yes')}
        no={t('confirm.no')}
        onconfirm={confirmDialog}
        oncancel={() => (dialog = null)}
      />
    {/if}
  {/if}

  {#if dragDepth > 0}
    <div class="drop-veil" aria-hidden="true">
      <p class="drop-veil-text">{t('import.drop')}</p>
    </div>
  {/if}

  <!-- The region is always there: screen readers only announce changes
       inside a live region they already know about. -->
  <div class="toast-region">
    <div role="status">
      {#if toasts.current}
        {#key toasts.current.id}<div class="toast">{toasts.current.msg}</div>{/key}
      {/if}
    </div>
    {#if toasts.current?.action}
      {@const action = toasts.current.action}
      <button class="btn small primary toast-action" type="button" onclick={() => runToastAction(action.run)}>{action.label}</button>
    {/if}
  </div>
</div>

<style>
  .app {
    display: flex;
    flex-direction: column;
    height: 100dvh;
    min-height: 480px;
    background: var(--surface-casing);
  }

  .save-failed {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: var(--space-2) var(--space-4);
    padding: var(--space-2) var(--space-4);
    font-size: var(--text-sm);
    font-weight: 700;
    color: var(--text-on-yolk);
    background: var(--yolk);
  }
  .save-failed p { margin: 0; }
  .save-failed .btn { color: inherit; background: transparent; border-color: currentcolor; }

  .tabs { display: none; }

  /* The editor is a panel set into the casing; the lawn around the paper is
   * the casing itself. */
  .workspace {
    flex: 1;
    min-height: 0;
    display: grid;
    grid-template-columns: minmax(400px, 500px) minmax(0, 1fr);
  }
  .workspace.focus { grid-template-columns: minmax(0, 1fr); }
  .workspace.focus .editor-pane { display: none; }
  .pane { min-height: 0; overflow-y: auto; }
  .editor-pane {
    margin-inline-start: var(--space-4);
    background: var(--surface-page);
    border-radius: var(--radius-panel) var(--radius-panel) 0 0;
    scrollbar-gutter: stable;
  }
  .preview-pane {
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }
  /* The roller. Row one holds the score and the reading tools; row two the
   * paper settings. The sheet comes out from under it, so it sits above the
   * paper and drops a shadow on it. Children come from ScorePanel and
   * PreviewToolbar (display: contents) in the order they appear. */
  .pv-bar {
    position: relative;
    z-index: 6;
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    align-items: center;
    gap: var(--space-3) var(--space-4);
    margin: 0 var(--space-6);
    padding: var(--space-3) var(--space-5);
    border-radius: var(--radius-panel);
    box-shadow: var(--shadow-bar);
  }
  /* Its sheet on phones must cover the topbar too. */
  .pv-bar:has(:global(.scrim)) { z-index: 30; }
  /* The knobs you would turn to feed the paper. */
  .pv-bar::before,
  .pv-bar::after {
    content: '';
    position: absolute;
    top: 50%;
    width: 10px;
    height: 64px;
    background: var(--surface-platen);
    translate: 0 -50%;
  }
  .pv-bar::before { left: -13px; border-radius: 5px 0 0 5px; }
  .pv-bar::after { right: -13px; border-radius: 0 5px 5px 0; }
  .pv-bar > :global(.pv-tools > .pv-settings) { grid-column: 1 / -1; }
  .preview-pane > :global(.preview) {
    flex: 1;
    min-height: 0;
    /* Tucks the top edge of the sheet under the roller. */
    margin-top: calc(-1 * var(--space-3));
  }

  .drop-veil {
    position: fixed;
    inset: 0;
    z-index: 65;
    display: grid;
    place-items: center;
    background: color-mix(in oklch, var(--surface-casing) 88%, transparent);
    pointer-events: none;
    animation: fade-in var(--duration-feed) var(--ease-feed);
  }
  /* A sheet, tilted the way you would hold it over a tray. */
  .drop-veil-text {
    display: grid;
    place-items: center;
    width: min(300px, 70vw);
    aspect-ratio: 210 / 297;
    margin: 0;
    padding: var(--space-5);
    font-family: var(--font-display);
    font-size: var(--text-xl);
    font-weight: var(--weight-display);
    line-height: 1.2;
    text-align: center;
    color: var(--text-on-yolk);
    background: var(--petal);
    box-shadow: var(--shadow-sheet);
    rotate: -3deg;
  }

  .toast-region {
    position: fixed;
    bottom: var(--space-5);
    left: 50%;
    z-index: 70;
    display: flex;
    align-items: center;
    gap: var(--space-2);
    max-width: calc(100vw - 2 * var(--space-4));
    width: max-content;
    translate: -50% 0;
  }
  .toast {
    max-width: 520px;
    padding: var(--space-3) var(--space-5);
    font-size: var(--text-sm);
    font-weight: 700;
    color: var(--text-on-strong);
    background: var(--fill-strong);
    border-radius: var(--radius-panel);
    box-shadow: var(--shadow-overlay);
    animation: strike-in var(--duration-feed) var(--ease-feed);
  }
  .toast-action { flex-shrink: 0; min-height: var(--control-md); padding: 0 var(--space-4); box-shadow: var(--shadow-overlay); }
  @keyframes fade-in {
    from { opacity: 0; }
  }
  @keyframes strike-in {
    from { opacity: 0; transform: translateY(14px) scale(0.94); }
  }
  /* Between the two-pane layout and a comfortable desktop the roller loses
   * its side room before its controls do. */
  @media (max-width: 1240px) {
    .workspace { grid-template-columns: minmax(380px, 440px) minmax(0, 1fr); }
    .pv-bar { margin: 0 var(--space-5); padding: var(--space-3) var(--space-4); }
  }

  @media (max-width: 1023px) {
    .workspace { display: block; }
    .pane { display: none; }
    .pane.active { display: block; height: 100%; }
    .preview-pane.active { display: flex; }
    .editor-pane { margin-inline: 0; border-radius: var(--radius-panel) var(--radius-panel) 0 0; }
    .tabs {
      display: flex;
      gap: var(--space-1);
      padding: 0 var(--space-3) var(--space-2);
    }
    .tab {
      flex: 1;
      min-height: 44px;
      padding: 0 var(--space-2);
      font: inherit;
      font-family: var(--font-display);
      font-size: var(--text-md);
      font-weight: var(--weight-display);
      color: var(--text);
      background: transparent;
      border: none;
      border-radius: var(--radius-petal);
      cursor: pointer;
      transition: background-color var(--duration-strike) ease, color var(--duration-strike) ease;
    }
    .tab:hover { background: var(--surface-sunken); }
    .tab.active { color: var(--text-on-strong); background: var(--fill-strong); }
    .tab:focus-visible { outline-offset: -3px; }
    .tab.active:focus-visible { outline-color: var(--text-on-strong); }
  }
  @media (max-width: 1023px) and (forced-colors: active) {
    .tab.active { forced-color-adjust: none; color: HighlightText; background: Highlight; }
  }

  /* On a phone, or in a low laptop window, the roller would take a third of
   * the height or more. There the whole pane scrolls and the roller leaves
   * with it. 640px is a 1366x768 screen minus the browser's own bars. */
  @media (max-width: 600px), (max-height: 640px) {
    .preview-pane,
    .preview-pane.active { overflow-y: auto; scrollbar-color: var(--petal) transparent; scrollbar-width: thin; }
    .preview-pane > :global(.preview) { flex: none; }
    .pv-bar { flex: none; }
  }
  @media (max-width: 600px) {
    .pv-bar { grid-template-columns: minmax(0, 1fr); margin: 0 var(--space-3); padding: var(--space-3); }
    .pv-bar::before,
    .pv-bar::after { display: none; }
  }
</style>
