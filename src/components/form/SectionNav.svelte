<script lang="ts">
  import { tick } from 'svelte';
  import { resume, t, ui, type SectionId } from '../../lib/store.svelte';
  import { sectionChecks } from '../../lib/checks.svelte';
  import { petalPath } from '../../lib/petal';

  /** Jump strip above the form. It follows the scroll position, and its
   *  petals repeat which sections still have a check to pass. */
  const PETAL = petalPath(0, 11, 7);

  const ids = $derived<SectionId[]>(['profile', ...resume.sections.order]);
  let active = $state<SectionId>('profile');
  let nav: HTMLElement;
  /* The strip wraps to as many rows as the pane and the language need. */
  let stripHeight = $state(0);
  let paneHeight = $state(0);

  $effect(() => {
    const root = nav.closest<HTMLElement>('.editor-pane');
    if (!root || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => {
      stripHeight = nav.offsetHeight;
      paneHeight = root.clientHeight;
      /* Jumping to a section stops just under the strip. */
      root.style.setProperty('--strip-height', `${stripHeight}px`);
    });
    ro.observe(nav);
    ro.observe(root);
    return () => ro.disconnect();
  });

  /* The section whose head last crossed the band just under the strip is the
   * one being read. */
  $effect(() => {
    void ids;
    const root = nav.closest('.editor-pane');
    if (!root || typeof IntersectionObserver === 'undefined') return;
    const top = stripHeight + 8;
    const bottom = Math.max(0, paneHeight - top - 40);
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) active = entry.target.id.replace('sec-', '') as SectionId;
        }
      },
      { root, rootMargin: `-${top}px 0px -${bottom}px 0px` },
    );
    root.querySelectorAll('.sec-card').forEach((el) => io.observe(el));
    return () => io.disconnect();
  });

  /* Keep the current chip in view without touching the page scroll. */
  $effect(() => {
    const chip = nav.querySelector<HTMLElement>(`[data-id="${active}"]`);
    if (chip) nav.scrollTo?.({ left: chip.offsetLeft - nav.clientWidth / 2 + chip.offsetWidth / 2 });
  });

  async function jump(id: SectionId): Promise<void> {
    ui.folded[id] = false;
    await tick();
    const section = document.getElementById(`sec-${id}`);
    section?.scrollIntoView({ block: 'start' });
    section?.querySelector<HTMLElement>('.sec-toggle')?.focus({ preventScroll: true });
  }
</script>

<nav class="sec-nav" aria-label={t('nav.sections')} bind:this={nav}>
  {#each ids as id (id)}
    {@const checks = sectionChecks(id)}
    <button
      type="button"
      class="chip"
      class:active={active === id}
      class:off={id !== 'profile' && resume.sections.hidden[id]}
      data-id={id}
      aria-current={active === id ? 'true' : undefined}
      onclick={() => jump(id)}
    >
      {#if checks.length > 0}
        <svg class="chip-petal" class:open={checks.every((c) => c.pass)} viewBox="-5 -12 10 13" width="9" height="12" aria-hidden="true"><path d={PETAL} /></svg>
      {/if}
      {t(`sec.${id}`)}
    </button>
  {/each}
</nav>

<style>
  .sec-nav {
    position: sticky;
    top: 0;
    z-index: 5;
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-1);
    padding: var(--space-3) var(--space-5) var(--space-2);
    background: var(--surface-page);
    border-bottom: 1px solid var(--border-rule);
  }
  .chip {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    flex-shrink: 0;
    min-height: 32px;
    padding: 0 var(--space-3);
    font: inherit;
    font-size: var(--text-xs);
    font-weight: 700;
    color: var(--text-muted);
    background: transparent;
    border: none;
    border-radius: var(--radius-petal);
    cursor: pointer;
    transition: background-color var(--duration-strike) ease, color var(--duration-strike) ease;
  }
  .chip:hover { color: var(--text); background: var(--surface-selected); }
  .chip.active { color: var(--text-on-strong); background: var(--fill-strong); }
  .chip.off { text-decoration: line-through; }
  .chip:focus-visible { outline-offset: -3px; }
  .chip.active:focus-visible { outline-color: var(--yolk); }
  .chip-petal path { fill: none; stroke: currentcolor; stroke-width: 1.5; }
  .chip-petal.open path { fill: var(--yolk); stroke: currentcolor; }
  /* Tight enough for the eight shortcuts to take two rows in either language,
   * down to the narrowest editor pane. */
  @media (min-width: 601px) {
    .sec-nav { gap: 2px; padding-inline: var(--space-2); }
    .chip { gap: var(--space-1); padding-inline: var(--space-2); }
  }
  /* On a phone several rows would crowd the form: one row that swipes. */
  @media (max-width: 600px) {
    .sec-nav {
      flex-wrap: nowrap;
      overflow-x: auto;
      scroll-behavior: smooth;
      scrollbar-width: none;
      /* Fades the cut-off chip, so it reads as "there is more". */
      mask-image: linear-gradient(to right, #000 calc(100% - 40px), transparent);
    }
    .chip:last-child { margin-inline-end: 40px; }
  }
  @media (max-width: 480px) {
    .sec-nav { padding-inline: var(--space-4); }
    .chip { min-height: 38px; }
  }
</style>
