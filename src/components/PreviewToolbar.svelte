<script lang="ts">
  import { resume, ui, t } from '../lib/store.svelte';
  import { ACCENTS, PAPER_SIZES, TEMPLATE_IDS, type AccentId, type PaperSize } from '../lib/types';

  /** Everything on the roller besides the score: page count, reading tools,
   *  focus mode, and the paper settings. The root uses `display: contents`
   *  so the bar in App.svelte can lay these out on its grid. */
  let { onplaintext, onjobmatch }: { onplaintext?: () => void; onjobmatch?: () => void } = $props();

  const SIZES = Object.keys(PAPER_SIZES) as PaperSize[];
  const accents = Object.entries(ACCENTS) as Array<[AccentId, { hex: string }]>;

  const pageCount = $derived(ui.pages ?? 1);
  const pageLabel = $derived(
    new Intl.PluralRules(ui.lang).select(pageCount) === 'one' ? t('pv.page') : t('pv.pages'),
  );
</script>

<div class="pv-tools">
  <div class="reading">
    <p class="pages-note" aria-live="polite">
      ≈ {pageCount} {pageLabel}
      {#if pageCount >= 3}
        <span class="pages-warn">{t('pv.pagesWarn')}</span>
      {/if}
    </p>
    <div class="reading-tools">
      <button class="btn small" type="button" onclick={onjobmatch}>{t('job.open')}</button>
      <button class="btn small" type="button" onclick={onplaintext}>{t('txt.open')}</button>
      <button
        class="btn small focus-btn"
        class:active={ui.focus}
        type="button"
        onclick={() => (ui.focus = !ui.focus)}
        aria-pressed={ui.focus}
        title={ui.focus ? t('pv.focusExit') : t('pv.focus')}
      >
        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
          {#if ui.focus}
            <path d="M9.5 2.5 v4 h4 M6.5 13.5 v-4 h-4 M9.8 6.2 L13.5 2.5 M6.2 9.8 L2.5 13.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
          {:else}
            <path d="M2.5 6 V2.5 H6 M13.5 10 v3.5 H10 M2.5 2.5 L6.2 6.2 M13.5 13.5 L9.8 9.8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
          {/if}
        </svg>
        <span>{ui.focus ? t('pv.focusExit') : t('pv.focus')}</span>
      </button>
    </div>
  </div>

  <div class="pv-settings">
    <div class="tool-group" role="group" aria-label={t('pv.template')}>
      <span class="tool-label">{t('pv.template')}</span>
      <div class="seg">
        {#each TEMPLATE_IDS as id (id)}
          <button
            type="button"
            class="seg-btn"
            class:active={resume.meta.template === id}
            data-template={id}
            aria-pressed={resume.meta.template === id}
            onclick={() => (resume.meta.template = id)}
          >
            {t(`tpl.${id}`)}
          </button>
        {/each}
      </div>
    </div>

    <div class="tool-group" role="group" aria-label={t('pv.size')}>
      <span class="tool-label">{t('pv.size')}</span>
      <div class="seg">
        {#each SIZES as size (size)}
          <button
            type="button"
            class="seg-btn"
            class:active={resume.meta.size === size}
            aria-pressed={resume.meta.size === size}
            aria-label={t(`size.${size}`)}
            title={t(`size.${size}`)}
            onclick={() => (resume.meta.size = size)}
          >{size.toUpperCase()}</button>
        {/each}
      </div>
    </div>

    <div class="tool-group" role="group" aria-label={t('pv.accent')}>
      <span class="tool-label">{t('pv.accent')}</span>
      <div class="swatches">
        {#each accents as [id, accent] (id)}
          <button
            type="button"
            class="swatch"
            class:active={resume.meta.accent === id}
            style="--sw: {accent.hex}"
            aria-label={t(`accent.${id}`)}
            aria-pressed={resume.meta.accent === id}
            title="{t(`accent.${id}`)} {accent.hex}"
            onclick={() => (resume.meta.accent = id)}
          ></button>
        {/each}
      </div>
    </div>

    <div class="tool-group" role="group" aria-label={t('pv.paperLang')}>
      <span class="tool-label">{t('pv.paperLang')}</span>
      <div class="seg">
        {#each ['id', 'en'] as const as lang (lang)}
          <button
            type="button"
            class="seg-btn"
            class:active={resume.meta.paperLang === lang}
            aria-pressed={resume.meta.paperLang === lang}
            onclick={() => (resume.meta.paperLang = lang)}
          >{lang.toUpperCase()}</button>
        {/each}
      </div>
    </div>
  </div>
</div>

<style>
  .pv-tools { display: contents; }
  .reading { display: flex; flex-direction: column; align-items: flex-end; gap: var(--space-2); min-width: 0; }
  .reading-tools { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: var(--space-2); }
  .pv-settings {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-3) var(--space-5);
    padding-top: var(--space-2);
    border-top: 1px solid var(--border-rule);
  }
  .tool-group { display: flex; flex-direction: column; align-items: flex-start; gap: 3px; }
  .tool-label {
    font-size: var(--text-xs);
    font-weight: 600;
    color: var(--text-muted);
    white-space: nowrap;
  }

  /* As tall as the segmented controls beside it. */
  .swatches { display: inline-flex; align-items: center; gap: 2px; min-height: 35px; }
  /* A 28px target around an 18px chip. The chips keep a petal-white rim so
   * the darkest accents stay visible on the roller. */
  .swatch {
    display: grid;
    place-items: center;
    width: var(--control-xs);
    height: var(--control-xs);
    padding: 0;
    background: transparent;
    border: 2px solid transparent;
    border-radius: 50%;
    cursor: pointer;
    transition: border-color var(--duration-strike) ease, scale var(--duration-strike) var(--ease-feed);
  }
  .swatch::before {
    content: '';
    width: 18px;
    height: 18px;
    background: var(--sw);
    border: 2px solid var(--petal);
    border-radius: 50%;
    transition: scale var(--duration-feed) var(--ease-spin);
  }
  .swatch:hover::before { scale: 1.12; }
  .swatch:active { scale: 0.9; }
  .swatch.active { border-color: var(--yolk); }
  .swatch:focus-visible { outline-offset: 1px; }
  @media (forced-colors: active) {
    .swatch::before { forced-color-adjust: none; }
    .swatch.active { border-color: Highlight; }
  }

  .focus-btn.active { color: var(--text-on-strong); background: var(--fill-strong); border-color: var(--fill-strong); }
  @media (forced-colors: active) {
    .focus-btn.active {
      forced-color-adjust: none;
      color: HighlightText;
      background: Highlight;
    }
  }

  .pages-note {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 2px;
    min-width: 0;
    margin: 0;
    font-size: var(--text-sm);
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }
  .pages-warn {
    max-width: 320px;
    font-size: var(--text-xs);
    font-weight: 500;
    text-align: end;
    color: var(--yolk);
  }

  @media (max-width: 1023px) {
    .focus-btn { display: none; }
  }
  @media (max-width: 600px) {
    .reading { flex-flow: row wrap; align-items: center; justify-content: space-between; }
    .pages-note { align-items: flex-start; }
    .pages-warn { max-width: none; text-align: start; }
    .pv-settings { gap: var(--space-2) var(--space-3); }
    .pv-settings .seg-btn { padding: 0 10px; }
  }
</style>
