<script lang="ts">
  import { moveSection, toggleSection, resume, t, ui, type SectionId } from '../../lib/store.svelte';
  import { sectionChecks } from '../../lib/checks.svelte';
  import { petalPath } from '../../lib/petal';

  /** Collapsible shell shared by every editor section. */
  let {
    id,
    children,
  }: {
    id: SectionId;
    children: import('svelte').Snippet;
  } = $props();

  const PETAL = petalPath(0, 13, 8);

  /** The profile is fixed at the top and always printed. */
  const kind = $derived(id === 'profile' ? null : id);
  const hidden = $derived(kind !== null && resume.sections.hidden[kind]);
  const open = $derived(!ui.folded[id]);
  const checks = $derived(sectionChecks(id));

  /* Position inside the section order, so move controls can honestly
   * disable at the bounds instead of silently doing nothing. */
  const orderIndex = $derived(kind ? resume.sections.order.indexOf(kind) : -1);
  const orderLast = $derived(resume.sections.order.length - 1);
</script>

<section class="sec-card" class:is-hidden={hidden} id="sec-{id}">
  <header class="sec-head">
    <button class="sec-toggle" type="button" onclick={() => (ui.folded[id] = open)} aria-expanded={open}>
      <span class="sec-caret" class:open aria-hidden="true">
        <svg viewBox="0 0 16 16" width="14" height="14">
          <path d="M4 6 l4 4 4 -4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </span>
      <span class="sec-titles">
        <h2 class="sec-title">{t(`sec.${id}`)}</h2>
        <span class="sec-desc">{t(`sec.desc.${id}`)}</span>
      </span>
    </button>
    <div class="sec-tools">
      {#if checks.length > 0}
        <span class="petals" title={t('sec.checks', { a: checks.filter((c) => c.pass).length, b: checks.length })}>
          {#each checks as check (check.key)}
            <svg class="petal" class:open={check.pass} viewBox="-5.5 -14 11 15" width="11" height="15" aria-hidden="true"><path d={PETAL} /></svg>
          {/each}
          <span class="sr-only">{t('sec.checks', { a: checks.filter((c) => c.pass).length, b: checks.length })}</span>
        </span>
      {/if}
      {#if kind}
        <button
          class="btn quiet icon"
          type="button"
          onclick={() => toggleSection(kind)}
          aria-label={hidden ? t('common.show') : t('common.hide')}
          title={hidden ? t('common.show') : t('common.hide')}
        >
          <svg viewBox="0 0 16 16" width="17" height="17" aria-hidden="true">
            <path d="M1.5 8 C3.6 4.7 5.7 3.4 8 3.4 s4.4 1.3 6.5 4.6 C12.4 11.3 10.3 12.6 8 12.6 S3.6 11.3 1.5 8 Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" />
            <circle cx="8" cy="8" r="2" fill="currentColor" />
            {#if hidden}<path d="M2.8 13.2 L13.2 2.8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />{/if}
          </svg>
        </button>
        <button
          class="btn quiet icon"
          type="button"
          onclick={() => moveSection(kind, -1)}
          disabled={orderIndex <= 0}
          aria-label={t('common.moveUp')}
          title={t('common.moveUp')}
        >
          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
            <path d="M8 13 V3.5 M4 7 L8 3 L12 7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </button>
        <button
          class="btn quiet icon"
          type="button"
          onclick={() => moveSection(kind, 1)}
          disabled={orderIndex === -1 || orderIndex >= orderLast}
          aria-label={t('common.moveDown')}
          title={t('common.moveDown')}
        >
          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
            <path d="M8 3 V12.5 M4 9 L8 13 L12 9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </button>
      {/if}
    </div>
  </header>
  {#if open}
    <div class="sec-body" class:dimmed={hidden}>
      {@render children()}
    </div>
  {/if}
</section>

<style>
  /* Jumping to a section must clear the sticky chip strip, whose height
   * SectionNav measures; one row is 56px. */
  .sec-card { scroll-margin-top: calc(var(--strip-height, 56px) + 4px); border-top: 1px solid var(--border-rule); }
  #sec-profile { border-top: none; }
  .sec-card.is-hidden { border-top-style: dashed; }
  .sec-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2);
    padding: var(--space-5) 0 var(--space-4);
  }
  .sec-toggle {
    display: flex;
    align-items: flex-start;
    gap: var(--space-2);
    min-width: 0;
    padding: 0;
    font: inherit;
    color: inherit;
    text-align: start;
    background: none;
    border: none;
    border-radius: var(--radius-control);
    cursor: pointer;
  }
  .sec-caret {
    display: grid;
    place-items: center;
    flex-shrink: 0;
    width: 24px;
    height: 24px;
    margin-inline-start: -5px;
    border-radius: 50%;
    transition: rotate var(--duration-feed) var(--ease-feed), background-color var(--duration-strike) ease;
  }
  .sec-caret:not(.open) { rotate: -90deg; }
  .sec-toggle:hover .sec-caret { background: var(--surface-selected); }
  .sec-titles { display: flex; flex-direction: column; min-width: 0; }
  .sec-title {
    margin: 0;
    font-family: var(--font-display);
    font-size: var(--text-lg);
    font-weight: var(--weight-display);
    line-height: 1.25;
    color: var(--text);
  }
  .is-hidden .sec-title { color: var(--text-muted); text-decoration: line-through; text-decoration-thickness: 2px; }
  .sec-desc { margin-top: 2px; font-size: var(--text-xs); color: var(--text-muted); }
  .sec-tools { display: flex; align-items: center; gap: 0; flex-shrink: 0; }
  .petals { position: relative; display: inline-flex; gap: 1px; margin-inline-end: var(--space-2); }
  .petal path {
    fill: transparent;
    stroke: var(--border-control);
    stroke-width: 1.4;
    transition: fill var(--duration-feed) ease;
  }
  .petal.open path { fill: var(--yolk); stroke: var(--text); }
  .petal.open { animation: open-petal var(--duration-spin) var(--ease-spin); transform-origin: 50% 100%; }
  @keyframes open-petal {
    from { scale: 0.3; }
  }
  .sec-body {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
    padding: 0 0 var(--space-6);
  }
  .sec-body.dimmed { opacity: 0.6; }
  /* The longest title needs a row of its own on the smallest phones. */
  @media (max-width: 400px) {
    .sec-head { flex-wrap: wrap; }
    .sec-toggle { flex: 1 1 100%; }
    .sec-tools { flex: 1; justify-content: flex-end; }
    .petals { margin-inline: 27px auto; }
  }
</style>
