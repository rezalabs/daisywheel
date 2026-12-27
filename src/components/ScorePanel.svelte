<script lang="ts">
  import Popover from './Popover.svelte';
  import Wheel from './Wheel.svelte';
  import { t } from '../lib/store.svelte';
  import type { CheckKey } from '../lib/score';
  import { currentScore, goToCheck, petalStates } from '../lib/checks.svelte';
  import { petalPath } from '../lib/petal';

  /**
   * The wheel, the score's name, and the list behind it. The checks hang in
   * an overlay so they never push the A4 preview down. The `score-panel`
   * class is kept for tests and print rules.
   */
  const result = $derived(currentScore());
  const band = $derived(result.band);
  /** The list icon is one petal of the wheel, upright in a 16px box. */
  const TIP_PETAL = petalPath(0, 15, 9.6);

  let open = $state(false);

  const orderedChecks = $derived([...result.checks].sort((a, b) => Number(a.pass) - Number(b.pass)));

  function fix(key: CheckKey): void {
    open = false;
    void goToCheck(key);
  }
</script>

<div class="score-chip score-panel band{band}">
  <Wheel petals={petalStates()} value={result.total} />

  <div class="score-side">
    <p class="score-titles">
      <span class="score-band">{t(`sc.band${band}`)}</span>
      <span class="score-title">{t('sc.title')} ({t('sc.indicative')})</span>
    </p>
    <Popover bind:open class="tips-wrap" panelClass="tips-pop">
      {#snippet trigger()}
        <button class="btn small tips-toggle" class:primary={result.failed.length > 0} type="button" onclick={() => (open = !open)} aria-expanded={open}>
          {result.failed.length > 0 ? t('sc.toFix', { n: result.failed.length }) : t('sc.allPass')}
          <svg class="tips-caret" class:open viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
            <path d="M4 6 l4 4 4 -4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </button>
      {/snippet}
      <h2 class="tips-title">{t('sc.tips')}</h2>
      <p class="advice">{t(`sc.advice${band}`)}</p>
      <ul class="tips">
        {#each orderedChecks as check (check.key)}
          <li class="tip" class:fail={!check.pass}>
            <span class="tip-dot" aria-hidden="true"><svg viewBox="-8 -16 16 17" width="20" height="21"><path d={TIP_PETAL} /></svg><span class="tip-sign">{check.pass ? '✓' : '!'}</span></span>
            <div class="tip-body">
              <p class="tip-label">{t(`c.${check.key}`)}</p>
              {#if !check.pass}
                <p class="tip-text">{t(`c.${check.key}.tip`)}</p>
              {/if}
            </div>
            {#if !check.pass}
              <button class="btn small" type="button" onclick={() => fix(check.key)} aria-label="{check.key === 'length' ? t('sc.fixLength') : t('sc.fix')}: {t(`c.${check.key}`)}">
                {check.key === 'length' ? t('sc.fixLength') : t('sc.fix')}
              </button>
            {/if}
          </li>
        {/each}
      </ul>
    </Popover>
  </div>
</div>

<style>
  .score-chip { display: flex; align-items: center; gap: var(--space-3); }
  .score-side { display: flex; flex-direction: column; align-items: flex-start; gap: var(--space-2); }
  .score-titles { display: flex; flex-direction: column; margin: 0; line-height: 1.25; }
  .score-band { font-family: var(--font-display); font-size: var(--text-lg); font-weight: var(--weight-display); white-space: nowrap; }
  .score-title { font-size: var(--text-xs); color: var(--text-muted); white-space: nowrap; }
  :global(.tips-wrap) { position: relative; }
  .tips-toggle { font-variant-numeric: tabular-nums; }
  .tips-caret { transition: rotate var(--duration-feed) var(--ease-feed); }
  .tips-caret.open { rotate: 180deg; }

  .tips-title { margin: 0; font-family: var(--font-display); font-size: var(--text-lg); font-weight: var(--weight-display); line-height: 1.25; }
  .advice { margin: var(--space-1) 0 var(--space-3); font-size: var(--text-sm); color: var(--text-muted); }
  .tips { margin: 0; padding: 0; list-style: none; }
  .tip { display: flex; gap: var(--space-3); align-items: center; padding: var(--space-2) 0; border-top: 1px solid var(--border-rule); }
  .tip.fail { align-items: flex-start; }
  .tip-dot { position: relative; flex-shrink: 0; width: 20px; height: 21px; }
  .tip-dot svg { display: block; overflow: visible; }
  .tip-dot path { fill: var(--status-ok); }
  .tip.fail .tip-dot path { fill: var(--yolk); stroke: var(--text-on-yolk); stroke-width: 1.2; }
  .tip-sign {
    position: absolute;
    inset: 1px 0 auto;
    font-size: 11px;
    font-weight: 800;
    line-height: 12px;
    text-align: center;
    color: var(--text-on-strong);
  }
  .tip.fail .tip-sign { color: var(--text-on-yolk); }
  .tip-body { flex: 1; min-width: 0; }
  .tip-label { margin: 0; font-size: var(--text-sm); font-weight: 600; color: var(--text-muted); }
  .tip.fail .tip-label { font-weight: 700; color: var(--text); }
  .tip-text { margin: 2px 0 0; font-size: var(--text-xs); line-height: 1.5; color: var(--text-muted); }
</style>
