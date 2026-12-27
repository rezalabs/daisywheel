<script lang="ts">
  import Popover from './Popover.svelte';
  import { t, ui } from '../lib/store.svelte';
  import {
    createDoc,
    docName,
    duplicateDoc,
    library,
    activeEntry,
    openDoc,
    removeDoc,
    renameDoc,
    restoreDoc,
    type LibraryEntry,
  } from '../lib/library.svelte';
  import { showToast } from '../lib/toast.svelte';
  import { MAKER_URL, REPO_URL } from '../lib/site';

  let {
    onimport,
    onexport,
    onsample,
    onreset,
  }: {
    onimport: () => void;
    onexport: () => void;
    onsample: () => void;
    onreset: () => void;
  } = $props();

  let open = $state(false);
  let renaming = $state<string | null>(null);
  let draft = $state('');

  const dates = $derived(new Intl.DateTimeFormat(ui.lang, { day: 'numeric', month: 'short', year: 'numeric' }));
  const name = $derived(docName(activeEntry()));

  /** Runs a library operation and says so when the browser refuses it. */
  function attempt(ok: boolean, close = true): void {
    if (!ok) showToast(t('lib.failed'), { ms: 6000 });
    else if (close) open = false;
  }

  function choose(entry: LibraryEntry): void {
    if (entry.id === library.activeId) {
      open = false;
      return;
    }
    const ok = openDoc(entry.id);
    attempt(ok);
    if (ok) showToast(t('lib.opened', { name: docName(entry) }));
  }

  function remove(entry: LibraryEntry): void {
    const label = docName(entry);
    const removed = removeDoc(entry.id);
    if (!removed) {
      attempt(false);
      return;
    }
    showToast(t('lib.deleted', { name: label }), {
      action: { label: t('undo.action'), run: () => attempt(restoreDoc(removed), false) },
    });
  }

  function startRename(entry: LibraryEntry): void {
    renaming = entry.id;
    draft = docName(entry);
  }

  function finishRename(save: boolean): void {
    if (renaming !== null && save) renameDoc(renaming, draft);
    renaming = null;
  }

  function onrenamekey(event: KeyboardEvent): void {
    if (event.key === 'Enter') finishRename(true);
    else if (event.key === 'Escape') {
      /* Only the rename ends; the menu stays open. */
      event.stopPropagation();
      finishRename(false);
    }
  }

  function selectAll(node: HTMLInputElement): void {
    node.focus();
    node.select();
  }

  function run(action: () => void): void {
    open = false;
    action();
  }
</script>

<Popover bind:open class="library" panelClass="library-panel">
  {#snippet trigger()}
    <button class="btn switcher" type="button" aria-expanded={open} onclick={() => (open = !open)} title={t('lib.title')}>
      <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
        <path d="M5 4.5 V2 h8.5 v9.5 h-2.5 M2.5 4.5 h8.5 v9.5 h-8.5 z M5 8 h3.5 M5 10.8 h3.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" />
      </svg>
      <span class="sr-only">{t('lib.title')}:</span>
      <span class="switcher-name">{name}</span>
      <svg class="caret" class:open viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
        <path d="M4 6 l4 4 4 -4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
    </button>
  {/snippet}

  <h2 class="title">{t('lib.title')}</h2>
  <ul class="docs">
    {#each library.docs as entry (entry.id)}
      {@const current = entry.id === library.activeId}
      <li class="doc" class:current>
        {#if renaming === entry.id}
          <input
            class="field-control"
            aria-label={t('lib.name')}
            maxlength="80"
            bind:value={draft}
            onkeydown={onrenamekey}
            onblur={() => finishRename(true)}
            use:selectAll
          />
        {:else}
          <button class="doc-open" type="button" aria-current={current ? 'true' : undefined} onclick={() => choose(entry)}>
            <span class="doc-name">{docName(entry)}</span>
            <span class="doc-meta">{current ? t('lib.current') : t('lib.edited', { date: dates.format(entry.updatedAt) })}</span>
          </button>
          <div class="doc-tools">
            <button class="btn quiet icon" type="button" onclick={() => startRename(entry)} aria-label="{t('lib.rename')}: {docName(entry)}" title={t('lib.rename')}>
              <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true"><path d="M3 13 l0.6 -3 L10.8 2.8 l2.4 2.4 L6 12.4 z M9.2 4.4 l2.4 2.4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" /></svg>
            </button>
            <button class="btn quiet icon" type="button" onclick={() => attempt(duplicateDoc(entry.id))} aria-label="{t('lib.duplicate')}: {docName(entry)}" title={t('lib.duplicate')}>
              <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true"><path d="M5.5 5.5 h8 v8 h-8 z M3 10.5 h-0.5 v-8 h8 v0.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" /></svg>
            </button>
            {#if library.docs.length > 1}
              <button class="btn quiet icon warnish" type="button" onclick={() => remove(entry)} aria-label="{t('lib.delete')}: {docName(entry)}" title={t('lib.delete')}>
                <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true"><path d="M3 4.5 h10 M6.5 4.5 V3 h3 v1.5 M4.5 4.5 l.7 8 h5.6 l.7 -8" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" /></svg>
              </button>
            {/if}
          </div>
        {/if}
      </li>
    {/each}
  </ul>
  <button class="add-btn" type="button" onclick={() => attempt(createDoc())}>+ {t('lib.new')}</button>
  <p class="field-note hint">{t('lib.hint')}</p>

  <h3 class="group">{t('lib.file')}</h3>
  <div class="rows">
    <button class="btn small" type="button" onclick={() => run(onimport)}>{t('topbar.import')}</button>
    <button class="btn small" type="button" onclick={() => run(onexport)}>{t('topbar.export')}</button>
    <button class="btn small" type="button" onclick={() => run(onsample)}>{t('topbar.sample')}</button>
    <button class="btn small quiet warnish" type="button" onclick={() => run(onreset)} title={t('topbar.reset')}>{t('topbar.reset')}</button>
  </div>
  <div class="credits">
    <a class="source" href={REPO_URL} target="_blank" rel="noopener noreferrer">
      <!-- GitHub mark from Primer Octicons (MIT). -->
      <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
        <path fill="currentColor" d="M6.766 11.328c-2.063-.25-3.516-1.734-3.516-3.656 0-.781.281-1.625.75-2.188-.203-.515-.172-1.609.063-2.062.625-.078 1.468.25 1.968.703.594-.187 1.219-.281 1.985-.281.765 0 1.39.094 1.953.265.484-.437 1.344-.765 1.969-.687.218.422.25 1.515.046 2.047.5.593.766 1.39.766 2.203 0 1.922-1.453 3.375-3.547 3.64.531.344.89 1.094.89 1.954v1.625c0 .468.391.734.86.547C13.781 14.359 16 11.53 16 8.03 16 3.61 12.406 0 7.984 0 3.563 0 0 3.61 0 8.031a7.88 7.88 0 0 0 5.172 7.422c.422.156.828-.125.828-.547v-1.25c-.219.094-.5.156-.75.156-1.031 0-1.64-.562-2.078-1.609-.172-.422-.36-.672-.719-.719-.187-.015-.25-.093-.25-.187 0-.188.313-.328.625-.328.453 0 .844.281 1.25.86.313.452.64.655 1.031.655s.641-.14 1-.5c.266-.265.47-.5.657-.656" />
      </svg>
      {t('app.source')}
    </a>
    <a class="source" href={MAKER_URL} target="_blank" rel="noopener noreferrer">{t('app.maker')}</a>
  </div>
</Popover>

<style>
  :global(.library) { position: relative; min-width: 0; }
  @media (min-width: 601px) {
    :global(.library-panel) { max-width: 400px; }
  }
  .switcher { max-width: 240px; min-height: 38px; padding: 0 var(--space-3); }
  .switcher-name { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
  .caret { transition: rotate var(--duration-feed) var(--ease-feed); }
  .caret.open { rotate: 180deg; }

  .title { margin: 0 0 var(--space-2); font-family: var(--font-display); font-size: var(--text-lg); font-weight: var(--weight-display); }
  .docs { display: flex; flex-direction: column; gap: var(--space-1); margin: 0 0 var(--space-3); padding: 0; list-style: none; }
  .doc { display: flex; align-items: center; gap: var(--space-1); min-height: 52px; padding: var(--space-1); border-radius: var(--radius-control); }
  .doc.current { background: var(--surface-selected); }
  .doc-open {
    flex: 1;
    display: flex;
    flex-direction: column;
    min-width: 0;
    padding: var(--space-1) var(--space-2);
    font: inherit;
    color: inherit;
    text-align: start;
    background: none;
    border: none;
    border-radius: var(--radius-control);
    cursor: pointer;
  }
  .doc-name { overflow: hidden; font-weight: 700; text-overflow: ellipsis; white-space: nowrap; }
  .doc-open:hover .doc-name { text-decoration: underline; text-decoration-thickness: 2px; text-underline-offset: 3px; }
  .doc-meta { font-size: var(--text-xs); color: var(--text-muted); }
  .doc-tools { display: flex; flex-shrink: 0; }
  .hint { margin-top: var(--space-2); }
  .group { margin: var(--space-4) 0 var(--space-2); padding-top: var(--space-4); font-size: var(--text-sm); font-weight: 700; border-top: 1px solid var(--border-rule); }
  .rows { display: flex; flex-wrap: wrap; gap: var(--space-2); }
  .credits {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2) var(--space-4);
    margin-top: var(--space-4);
  }
  .source {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    font-size: var(--text-sm);
    font-weight: 600;
    color: var(--action);
    text-underline-offset: 3px;
    border-radius: 4px;
  }
  @media (max-width: 600px) {
    .switcher { width: 100%; max-width: none; justify-content: flex-start; }
    .caret { margin-inline-start: auto; }
  }
</style>
