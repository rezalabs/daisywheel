<script lang="ts">
  import { untrack } from 'svelte';
  import { resume, ui, t } from '../lib/store.svelte';
  import { ACCENTS, PAPER_SIZES } from '../lib/types';
  import { PAPER } from '../lib/i18n';
  import { dateRange, splitItems } from '../lib/utils';
  import { paginate, type Block } from '../lib/paginate';
  import { PETAL_STEP, petalPath } from '../lib/petal';
  import { prefersReducedMotion } from '../lib/motion';

  /** A4 geometry. 210mm and 297mm in CSS pixels at 96dpi. */
  const A4_W_PX = 210 / 25.4 * 96;
  const A4_H_PX = 297 / 25.4 * 96;
  /** Printable height per page in print (A4 minus 2 x 14mm @page margin). */
  const A4_PRINTABLE_H_PX = (297 - 28) / 25.4 * 96;
  /** Paper padding in print, from global.css (0.5mm above, 2mm below). */
  const PRINT_PAD_TOP_PX = 0.5 / 25.4 * 96;
  const PRINT_PAD_BOTTOM_PX = 2 / 25.4 * 96;
  /** Focus mode may enlarge the paper beyond 100% for comfortable reading. */
  const FOCUS_MAX_SCALE = 1.35;

  /** Stops for the zoom buttons. 100% is the paper at its real size. */
  const ZOOM_STEPS = [0.5, 0.75, 1, 1.25, 1.5, 2];

  let scroller: HTMLDivElement;
  let stage: HTMLDivElement;
  let paper: HTMLElement;
  /** Width the paper may use: the scroll area minus its own padding. */
  let roomW = $state(A4_W_PX);
  let paperH = $state(A4_H_PX);
  /** Where each printed page after the first begins, on the screen paper. */
  let breaks = $state<number[]>([]);

  const scale = $derived(ui.zoom ?? Math.min(ui.focus ? FOCUS_MAX_SCALE : 1, roomW / A4_W_PX));
  const zoomOutTo = $derived(ZOOM_STEPS.findLast((z) => z < scale - 0.01));
  const zoomInTo = $derived(ZOOM_STEPS.find((z) => z > scale + 0.01));

  const meta = $derived(resume.meta);
  const accentHex = $derived(ACCENTS[meta.accent].hex);

  const visibleKinds = $derived(
    resume.sections.order.filter((k) => !resume.sections.hidden[k]),
  );

  const contactBits = $derived([
    resume.profile.email,
    resume.profile.phone,
    resume.profile.location,
    resume.profile.website,
    resume.profile.linkedin,
    resume.profile.github,
  ].filter((s) => s.trim().length > 0));

  const isEmptyPaper = $derived(
    !resume.profile.name &&
    !resume.profile.title &&
    contactBits.length === 0 &&
    visibleKinds.every((k) => !sectionHasContent(k)),
  );

  function sectionHasContent(kind: string): boolean {
    switch (kind) {
      case 'summary': return resume.profile.summary.trim().length > 0;
      case 'experience': return resume.experience.some((e) => e.role.trim() || e.company.trim());
      case 'education': return resume.education.some((e) => e.degree.trim() || e.school.trim());
      case 'skills': return resume.skills.some((g) => g.items.trim().length > 0);
      case 'projects': return resume.projects.some((p) => p.name.trim().length > 0);
      case 'certifications': return resume.certifications.some((c) => c.name.trim().length > 0);
      case 'languages': return resume.languages.some((l) => l.name.trim().length > 0);
    }
    return false;
  }

  $effect(() => {
    if (!scroller) return;
    const ro = new ResizeObserver(() => {
      const style = getComputedStyle(scroller);
      const padding = (parseFloat(style.paddingLeft) || 0) + (parseFloat(style.paddingRight) || 0);
      if (scroller.clientWidth > 0) roomW = scroller.clientWidth - padding;
    });
    ro.observe(scroller);
    return () => ro.disconnect();
  });

  /* Re-measure whenever the paper's size changes: content edits, template
   * and language switches, and the moment a hidden paper (the inactive
   * mobile tab) becomes visible. A hidden paper reports zero height, so it
   * is skipped instead of overwriting the estimate with one page. */
  function measurePaper(): void {
    const height = paper.offsetHeight;
    if (height === 0) return;
    paperH = height;

    /* Print drops the header's top padding, so page one starts at the first
     * line of the header, and every offset is counted from there. */
    const head = paper.querySelector<HTMLElement>('.p-head');
    if (!head) return;
    const origin = head.offsetTop + parseFloat(getComputedStyle(head).paddingTop) - PRINT_PAD_TOP_PX;
    const blocks: Block[] = Array.from(
      paper.querySelectorAll<HTMLElement>('.p-head, .p-h2, .p-summary, .p-entry, .p-skill-row, .p-sec > .p-detail'),
      (el) => ({
        top: el.offsetTop - origin,
        bottom: el.offsetTop + el.offsetHeight - origin,
        heading: el.classList.contains('p-h2'),
      }),
    );
    const last = blocks.at(-1);
    if (last) last.bottom += PRINT_PAD_BOTTOM_PX;
    breaks = paginate(blocks, A4_PRINTABLE_H_PX).map((y) => y + origin);
    ui.pages = breaks.length + 1;
  }

  $effect(() => {
    if (!paper) return;
    const ro = new ResizeObserver(measurePaper);
    ro.observe(paper);
    return () => ro.disconnect();
  });

  /* Content can move without changing the sheet's height (it has a minimum of
   * one page), so edits re-measure too, once the DOM has caught up. */
  $effect(() => {
    void JSON.stringify(resume);
    const frame = requestAnimationFrame(measurePaper);
    return () => cancelAnimationFrame(frame);
  });

  /* A new template, size, or paper language is a new sheet: it feeds out of
   * the roller. Typing is not, so the paper stays still under your words. */
  let sheet = '';
  $effect(() => {
    const next = `${meta.template} ${meta.size} ${meta.paperLang}`;
    untrack(() => {
      const isFirst = sheet === '';
      if (sheet === next) return;
      sheet = next;
      if (isFirst || prefersReducedMotion() || typeof stage?.animate !== 'function') return;
      const root = getComputedStyle(document.documentElement);
      stage.animate([{ transform: 'translateY(-28px)' }, { transform: 'none' }], {
        duration: parseFloat(root.getPropertyValue('--duration-feed')) || 0,
        easing: root.getPropertyValue('--ease-feed').trim() || 'ease-out',
      });
    });
  });

  const dict = $derived(PAPER[resume.meta.paperLang]);
  const present = $derived(dict.present);
</script>

<div class="preview">
  <!-- The paper can be wider and taller than the pane, so the scroll region
       itself must take keyboard focus for arrow-key scrolling (WCAG 2.1.1). -->
  <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
  <div class="preview-scroll" role="region" aria-label={t('pv.paperRegion')} tabindex="0" bind:this={scroller}>
    <div class="stage" bind:this={stage} style="width:{A4_W_PX * scale}px; height:{paperH * scale}px">
      <div class="paper-scale" style="transform: scale({scale})">
        <article
          class="paper tpl-{meta.template}"
          bind:this={paper}
          style="--paper-accent: {accentHex}; --paper-size: {PAPER_SIZES[meta.size]}"
        >
          <header class="p-head">
            {#if resume.profile.name.trim()}
              <h1 class="p-name">{resume.profile.name}</h1>
            {:else if !isEmptyPaper}
              <h1 class="p-name p-ghost">{t('ph.name')}</h1>
            {/if}
            {#if resume.profile.title.trim()}
              <p class="p-title">{resume.profile.title}</p>
            {/if}
            {#if contactBits.length > 0}
              <p class="p-contact">{contactBits.join('  ·  ')}</p>
            {/if}
          </header>

          {#if isEmptyPaper}
            <div class="paper-empty">
              <svg viewBox="-50 -50 100 100" width="132" height="132" aria-hidden="true">
                {#each { length: 360 / PETAL_STEP }, i (i)}
                  <path d={petalPath(6, 47, 18.5)} transform="rotate({i * PETAL_STEP})" />
                {/each}
                <circle r="17.5" />
              </svg>
              <p>{t('pv.empty')}</p>
            </div>
          {:else}
            {#each visibleKinds as kind (kind)}
              {#if kind === 'summary' && resume.profile.summary.trim()}
                <section class="p-sec">
                  <h2 class="p-h2">{dict.summary}</h2>
                  <p class="p-summary">{resume.profile.summary}</p>
                </section>
              {/if}

              {#if kind === 'experience'}
                {@const filled = resume.experience.filter((e) => e.role.trim() || e.company.trim())}
                {#if filled.length > 0}
                  <section class="p-sec">
                    <h2 class="p-h2">{dict.experience}</h2>
                    {#each filled as entry (entry.id)}
                      {@const when = dateRange(entry.start, entry.end, entry.current, present)}
                      <div class="p-entry">
                        <div class="p-entry-head">
                          <span class="p-entry-title">{entry.role}</span>
                          {#if when}<span class="p-date">{when}</span>{/if}
                        </div>
                        <div class="p-entry-sub">
                          <span>{[entry.company, entry.location].filter((s) => s.trim()).join(', ')}</span>
                        </div>
                        {#if entry.bullets.filter((b) => b.trim()).length > 0}
                          <ul class="p-bullets">
                            {#each entry.bullets.filter((b) => b.trim()) as bullet, i (i)}
                              <li>{bullet}</li>
                            {/each}
                          </ul>
                        {/if}
                      </div>
                    {/each}
                  </section>
                {/if}
              {/if}

              {#if kind === 'education'}
                {@const filled = resume.education.filter((e) => e.degree.trim() || e.school.trim())}
                {#if filled.length > 0}
                  <section class="p-sec">
                    <h2 class="p-h2">{dict.education}</h2>
                    {#each filled as entry (entry.id)}
                      {@const when = dateRange(entry.start, entry.end, false, present)}
                      <div class="p-entry">
                        <div class="p-entry-head">
                          <span class="p-entry-title">{entry.degree}</span>
                          {#if when}<span class="p-date">{when}</span>{/if}
                        </div>
                        <div class="p-entry-sub">
                          <span>{[entry.school, entry.location].filter((s) => s.trim()).join(', ')}</span>
                        </div>
                        {#if entry.detail.trim()}
                          <p class="p-detail">{entry.detail}</p>
                        {/if}
                      </div>
                    {/each}
                  </section>
                {/if}
              {/if}

              {#if kind === 'skills'}
                {@const groups = resume.skills.filter((g) => g.items.trim().length > 0)}
                {#if groups.length > 0}
                  <section class="p-sec">
                    <h2 class="p-h2">{dict.skills}</h2>
                    {#each groups as group (group.id)}
                      <p class="p-skill-row">
                        {#if group.group.trim()}<span class="p-skill-group">{group.group}: </span>{/if}
                        <span>{splitItems(group.items).join(', ')}</span>
                      </p>
                    {/each}
                  </section>
                {/if}
              {/if}

              {#if kind === 'projects'}
                {@const filled = resume.projects.filter((p) => p.name.trim())}
                {#if filled.length > 0}
                  <section class="p-sec">
                    <h2 class="p-h2">{dict.projects}</h2>
                    {#each filled as entry (entry.id)}
                      <div class="p-entry">
                        <div class="p-entry-head">
                          <span class="p-entry-title">{entry.name}</span>
                          {#if entry.link.trim()}<span class="p-date p-link">{entry.link}</span>{/if}
                        </div>
                        {#if entry.description.trim()}
                          <p class="p-detail">{entry.description}</p>
                        {/if}
                      </div>
                    {/each}
                  </section>
                {/if}
              {/if}

              {#if kind === 'certifications'}
                {@const filled = resume.certifications.filter((c) => c.name.trim())}
                {#if filled.length > 0}
                  <section class="p-sec">
                    <h2 class="p-h2">{dict.certifications}</h2>
                    {#each filled as entry (entry.id)}
                      {@const issued = [entry.issuer, entry.year].filter((s) => s.trim()).join(', ')}
                      <div class="p-entry p-entry-slim">
                        <div class="p-entry-head">
                          <span class="p-entry-title">{entry.name}</span>
                          {#if issued}<span class="p-date">{issued}</span>{/if}
                        </div>
                      </div>
                    {/each}
                  </section>
                {/if}
              {/if}

              {#if kind === 'languages'}
                {@const filled = resume.languages.filter((l) => l.name.trim())}
                {#if filled.length > 0}
                  <section class="p-sec">
                    <h2 class="p-h2">{dict.languages}</h2>
                    <p class="p-detail">
                      {#each filled as entry, i (entry.id)}
                        {#if i > 0}<span class="p-lang-sep"> · </span>{/if}<span><strong class="p-lang-name">{entry.name}</strong>{entry.level.trim() ? ` (${entry.level})` : ''}</span>
                      {/each}
                    </p>
                  </section>
                {/if}
              {/if}
            {/each}
          {/if}
        </article>
        {#each breaks as y, i (i)}
          <div class="page-break" style="top: {y}px" aria-hidden="true"><span>{t('pv.break', { n: i + 2 })}</span></div>
        {/each}
      </div>
    </div>
  </div>

  <div class="zoom on-platen" role="group" aria-label={t('pv.zoom')}>
    <button class="btn quiet icon" type="button" disabled={zoomOutTo === undefined} onclick={() => (ui.zoom = zoomOutTo ?? ui.zoom)} aria-label={t('pv.zoomOut')} title={t('pv.zoomOut')}>
      <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M3 8 h10" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" /></svg>
    </button>
    <button class="btn quiet zoom-fit" type="button" onclick={() => (ui.zoom = null)} aria-label="{t('pv.zoomFit')} ({Math.round(scale * 100)}%)" title={t('pv.zoomFit')}>{Math.round(scale * 100)}%</button>
    <button class="btn quiet icon" type="button" disabled={zoomInTo === undefined} onclick={() => (ui.zoom = zoomInTo ?? ui.zoom)} aria-label={t('pv.zoomIn')} title={t('pv.zoomIn')}>
      <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M3 8 h10 M8 3 v10" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" /></svg>
    </button>
  </div>
</div>

<style>
  .preview {
    position: relative;
    display: flex;
    flex-direction: column;
    flex: 1;
    min-height: 0;
  }

  /* No top padding: at rest the sheet comes straight out of the roller. */
  .preview-scroll {
    flex: 1;
    min-height: 0;
    overflow: auto;
    display: flex;
    padding: 0 var(--space-5) calc(var(--space-7) + var(--space-5));
    scrollbar-color: var(--petal) transparent;
  }
  .preview-scroll:focus-visible { outline: 3px solid var(--yolk); outline-offset: -4px; }
  @media (max-width: 1023px) {
    .preview-scroll { padding-inline: var(--space-3); }
  }
  /* Auto margins center the sheet, and unlike justify-content they keep its
   * left edge reachable once it is zoomed wider than the pane. */
  .stage { position: relative; flex: none; margin: 0 auto; }
  .paper-scale { position: relative; width: 793.7px; transform-origin: top left; }

  .page-break {
    position: absolute;
    inset-inline: 0;
    border-top: 2px dashed var(--page-break);
    pointer-events: none;
  }
  .page-break span {
    position: absolute;
    right: 0;
    bottom: 0;
    padding: 3px 10px;
    font-size: var(--text-xs);
    font-weight: 700;
    color: var(--text-on-yolk);
    background: var(--yolk);
    border-radius: 8px 0 0;
  }

  .zoom {
    position: absolute;
    right: var(--space-4);
    bottom: var(--space-4);
    display: flex;
    align-items: center;
    padding: 3px;
    border-radius: var(--radius-petal);
    box-shadow: var(--shadow-overlay);
  }
  /* Same condition as the scrolling pane in App.svelte: the zoom control
   * sticks to that pane's bottom edge instead of this one's. */
  @media (max-width: 600px), (max-height: 640px) {
    .preview-scroll { padding-bottom: var(--space-4); }
    .zoom { position: sticky; right: auto; width: max-content; margin-inline: auto var(--space-3); margin-bottom: var(--space-3); }
  }
  .zoom-fit { min-width: 56px; min-height: var(--control-sm); padding: 0 var(--space-1); font-size: var(--text-xs); font-variant-numeric: tabular-nums; }

  /* ---------------------------------------------------------------- */
  /* The A4 paper: shared base, then template skins. Paper colors are */
  /* print values, independent of the app tokens, because the sheet   */
  /* must look the same on screen and in the exported PDF.            */
  /* ---------------------------------------------------------------- */
  .paper {
    --paper-ink: #161b26;
    --paper-soft: #3c4454;
    --paper-faint: #6b7385;
    --paper-rule: #c5cad4;

    position: relative;
    width: 210mm;
    min-height: 297mm;
    background: #fff;
    color: var(--paper-ink);
    overflow: hidden;
    outline: 1px solid var(--edge-sheet);
    box-shadow: var(--shadow-sheet);
  }
  .paper-empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8mm;
    padding: 52mm 30mm 0;
    font-family: var(--font-ui);
    font-size: 17px;
    font-weight: 600;
    line-height: 1.5;
    text-align: center;
    /* Paper ink, not app ink: the sheet stays white in the dark theme. */
    color: var(--paper-soft);
  }
  /* A letterhead rule with nothing in it would look like a mistake. */
  .paper:has(.paper-empty) .p-head { visibility: hidden; }
  .paper-empty p { margin: 0; max-width: 34ch; }
  .paper-empty path { fill: none; stroke: var(--paper-rule); stroke-width: 1.4; }
  .paper-empty circle { fill: var(--yolk); }

  .p-head { padding-top: 15mm; }
  .p-sec { margin-top: 6mm; }
  .p-name { margin: 0; font-size: calc(25px * var(--paper-size)); line-height: 1.15; }
  .p-title { margin: 1.5mm 0 0; font-size: calc(13px * var(--paper-size)); color: var(--paper-soft); }
  .p-contact { margin: 2.2mm 0 0; font-size: calc(10.5px * var(--paper-size)); color: var(--paper-soft); overflow-wrap: anywhere; }
  /* Tracking wider than this makes PDF text extractors read a heading letter
   * by letter ("S K I L L S"), so no template may widen it. */
  .p-h2 { margin: 0 0 2.6mm; font-size: calc(11px * var(--paper-size)); font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; }
  .p-summary { margin: 0; font-size: calc(11.5px * var(--paper-size)); line-height: 1.55; }
  .p-entry { margin-bottom: 3.4mm; break-inside: avoid; }
  .p-entry-slim { margin-bottom: 1.6mm; }
  /* The line takes the title's size, or the larger inherited one pads it. */
  .p-entry-head { font-size: calc(12px * var(--paper-size)); }
  .p-entry-title { font-size: calc(12px * var(--paper-size)); font-weight: 700; }
  /* The date follows its title in the same line of text. Pushed to the far
   * edge, some PDF text extractors read all the dates as a separate column. */
  .p-date { margin-inline-start: 1mm; font-size: calc(10.5px * var(--paper-size)); color: var(--paper-soft); white-space: nowrap; font-variant-numeric: tabular-nums; }
  /* The empty alternative keeps screen readers from announcing the bar. */
  .p-date::before { content: '| '; content: '| ' / ''; }
  .p-link { overflow-wrap: anywhere; white-space: normal; }
  .p-entry-sub { margin-top: 0.6mm; font-size: calc(11px * var(--paper-size)); color: var(--paper-soft); }
  .p-detail { margin: 1mm 0 0; font-size: calc(10.8px * var(--paper-size)); line-height: 1.5; }
  .p-bullets { margin: 1.4mm 0 0; padding-left: 4.5mm; }
  .p-bullets li { margin-bottom: 0.9mm; padding-left: 0.8mm; font-size: calc(11px * var(--paper-size)); line-height: 1.5; break-inside: avoid; }
  .p-skill-row { margin: 0 0 1.2mm; font-size: calc(11px * var(--paper-size)); line-height: 1.5; }
  .p-skill-group { font-weight: 700; }
  .p-lang-name { font-weight: 700; }
  .p-lang-sep { color: var(--paper-accent); }
  .p-ghost { color: var(--paper-faint); }

  /* Classic: Georgia, centered letterhead closed by a double rule, ruled
   * section headings, ink only. */
  .tpl-classic { font-family: Georgia, 'Times New Roman', serif; padding: 0 18mm 16mm; }
  .tpl-classic .p-head {
    padding-bottom: 4mm;
    text-align: center;
    border-bottom: 1mm double var(--paper-ink);
  }
  .tpl-classic .p-name { font-size: calc(28px * var(--paper-size)); font-weight: 400; letter-spacing: 0.02em; }
  .tpl-classic .p-title { font-style: italic; }
  .tpl-classic .p-h2 {
    padding-bottom: 1.2mm;
    font-size: calc(11.5px * var(--paper-size));
    border-bottom: 0.3mm solid var(--paper-rule);
  }
  .tpl-classic .p-date { font-style: italic; }
  .tpl-classic .p-summary { text-align: justify; hyphens: auto; }

  /* Modern: Arial, an accent bar above the name, accent headings, and
   * accent bullet markers. */
  .tpl-modern { font-family: Arial, Helvetica, sans-serif; padding: 0 16mm 16mm; }
  .tpl-modern .p-head::before {
    content: '';
    display: block;
    width: 14mm;
    margin-bottom: 5mm;
    border-top: 1.2mm solid var(--paper-accent);
  }
  .tpl-modern .p-name { font-size: calc(27px * var(--paper-size)); font-weight: 700; letter-spacing: -0.01em; }
  .tpl-modern .p-title { font-size: calc(13px * var(--paper-size)); font-weight: 700; color: var(--paper-accent); }
  .tpl-modern .p-h2 {
    padding-bottom: 1.2mm;
    font-size: calc(10.5px * var(--paper-size));
    color: var(--paper-accent);
    border-bottom: 0.3mm solid var(--paper-rule);
  }
  .tpl-modern .p-bullets li::marker { color: var(--paper-accent); }

  /* Compact: Arial, tight margins and spacing for long careers. */
  .tpl-compact { font-family: Arial, Helvetica, sans-serif; padding: 0 13mm 12mm; }
  .tpl-compact .p-head { padding-top: 11mm; padding-bottom: 2.6mm; border-bottom: 0.5mm solid var(--paper-ink); }
  .tpl-compact .p-sec { margin-top: 4.2mm; }
  .tpl-compact .p-name { font-size: calc(20px * var(--paper-size)); font-weight: 700; }
  .tpl-compact .p-title { margin-top: 0.8mm; font-size: calc(11.5px * var(--paper-size)); }
  .tpl-compact .p-contact { margin-top: 1.4mm; font-size: calc(9.5px * var(--paper-size)); }
  .tpl-compact .p-h2 { margin-bottom: 1.8mm; font-size: calc(10px * var(--paper-size)); color: var(--paper-accent); }
  .tpl-compact .p-entry { margin-bottom: 2.2mm; }
  .tpl-compact .p-entry-head,
  .tpl-compact .p-entry-title { font-size: calc(11px * var(--paper-size)); }
  .tpl-compact .p-date { font-size: calc(9.5px * var(--paper-size)); }
  .tpl-compact .p-entry-sub { margin-top: 0.4mm; font-size: calc(10px * var(--paper-size)); }
  .tpl-compact .p-detail { font-size: calc(10px * var(--paper-size)); line-height: 1.45; }
  .tpl-compact .p-bullets { margin-top: 1mm; padding-left: 4mm; }
  .tpl-compact .p-bullets li { margin-bottom: 0.5mm; font-size: calc(10px * var(--paper-size)); line-height: 1.45; }
  .tpl-compact .p-skill-row { margin-bottom: 0.8mm; font-size: calc(10px * var(--paper-size)); }
  .tpl-compact .p-summary { font-size: calc(10.5px * var(--paper-size)); line-height: 1.5; }
</style>
