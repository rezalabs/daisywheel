<script lang="ts">
  import { MediaQuery } from 'svelte/reactivity';
  import { t } from '../lib/store.svelte';
  import { CHECK_KEYS, WEIGHTS } from '../lib/score';
  import { PETAL_STEP, petalPath } from '../lib/petal';

  /**
   * The welcome wheel. Each petal carries one of the twelve checks; picking
   * one spins it to the strike position and prints what it looks for on the
   * slip. Where there is room beside the wheel the slip hangs at its right
   * and the petal strikes at three o'clock; otherwise the slip sits below and
   * the petal points at the headline.
   */
  const PETAL = petalPath(30, 274, 108);
  /** How far the struck petal slides out of the wheel, in viewBox units. */
  const STRIKE_TRAVEL = 24;

  let selected = $state(0);
  /** Rotation from picking petals. CSS adds the strike position to it, so
   *  the prerendered page is right before any script runs. */
  let turn = $state(0);
  const beside = new MediaQuery('(min-width: 1200px)', true);

  function select(index: number): void {
    const target = -index * PETAL_STEP;
    turn += ((((target - turn) % 360) + 540) % 360) - 180;
    selected = index;
  }

  /** Labels on the left half are turned round so nothing is upside down. */
  function isLeft(index: number): boolean {
    const strike = beside.current ? 90 : 270;
    const at = (((index * PETAL_STEP + turn + strike) % 360) + 360) % 360;
    return at > 180;
  }

  const key = $derived(CHECK_KEYS[selected]);
</script>

<div class="hero-wheel">
  <!-- Real radio buttons do the work (arrow keys, names, focus); the drawing
       mirrors them and adds a pointer target the size of a petal. -->
  <fieldset class="dial">
    <legend class="sr-only">{t('welcome.wheel')}</legend>
    {#each CHECK_KEYS as check, i (check)}
      <input class="sr-only" type="radio" name="petal" checked={i === selected} aria-label={t(`c.${check}`)} onchange={() => select(i)} />
    {/each}
    <svg viewBox="-300 -300 600 600" aria-hidden="true">
      <g class="spin" style="--turn: {turn}deg">
        {#each CHECK_KEYS as check, i (check)}
          <g transform="rotate({i * PETAL_STEP})">
            <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
            <g class="petal" class:struck-out={i === selected} style="--travel: {-STRIKE_TRAVEL}px" onclick={() => select(i)}>
              <path d={PETAL} />
              <text class="petal-label" transform="translate(0 -186) rotate({isLeft(i) ? 90 : -90})" dy="0.35em">{t(`c.${check}`)}</text>
            </g>
          </g>
        {/each}
      </g>
      <circle class="hub" r="98" />
      <text class="hub-num" y="6">{WEIGHTS[key]}</text>
      <text class="hub-note" y="38">{t('welcome.points')}</text>
    </svg>
  </fieldset>
  <div class="slip" aria-live="polite">
    <p class="slip-title">{t(`c.${key}`)}</p>
    <p class="slip-text">{t(`c.${key}.tip`)}</p>
  </div>
</div>

<style>
  /* --wheel fits the window both ways. 130px is the top row and the page
   * padding; the slip needs 130px more when it sits below. Under 300px the
   * petals would be too small to hit, so a very low window scrolls instead. */
  .hero-wheel {
    --wheel: max(300px, min(520px, 36vw, 100dvh - 130px));
    --strike: 90deg;

    display: flex;
    align-items: center;
    gap: var(--space-2);
  }
  .dial { position: relative; flex: none; width: var(--wheel); min-width: 0; margin: 0; padding: 0; border: none; container-type: inline-size; }
  svg { display: block; width: 100%; height: auto; overflow: visible; }
  .spin {
    rotate: calc(var(--strike) + var(--turn));
    transition: rotate var(--duration-spin) var(--ease-spin);
    animation: arrive calc(var(--duration-spin) * 1.6) var(--ease-spin);
  }
  @keyframes arrive {
    from { transform: rotate(-120deg); }
  }
  .petal {
    cursor: pointer;
    transition: translate var(--duration-feed) var(--ease-feed);
  }
  .petal path { fill: var(--petal); transition: fill var(--duration-feed) ease; }
  .petal:hover { translate: 0 calc(var(--travel) / 3); }
  .petal.struck-out { translate: 0 var(--travel); }
  .petal.struck-out path { fill: var(--yolk); }
  .dial:has(:focus-visible) .struck-out path { stroke: var(--text-on-yolk); stroke-width: 6; }
  .petal-label {
    font-family: var(--font-ui);
    font-size: 15px;
    font-weight: 700;
    text-anchor: middle;
    fill: var(--text-on-yolk);
    pointer-events: none;
  }
  .hub { fill: var(--yolk); }
  .hub-num {
    font-family: var(--font-display);
    font-size: 78px;
    font-weight: var(--weight-display);
    text-anchor: middle;
    fill: var(--text-on-yolk);
  }
  .hub-note { font-size: 17px; font-weight: 700; text-anchor: middle; fill: var(--text-on-yolk); }

  /* The slip is paper: white, square, in both themes. The minimum height is
   * the longest tip in either language, so nothing moves while tips come and go. */
  .slip {
    flex: none;
    width: 200px;
    min-height: 134px;
    padding: var(--space-4);
    color: var(--text-on-yolk);
    background: var(--petal);
    box-shadow: var(--shadow-sheet);
  }
  .slip-title { margin: 0; font-family: var(--font-display); font-weight: var(--weight-display); font-size: var(--text-md); }
  .slip-text { margin: var(--space-1) 0 0; font-size: var(--text-sm); line-height: 1.45; }

  /* Under this width the labels would print below 10px. The slip carries the
   * name of the picked petal, and screen readers have all of them. */
  @container (max-width: 390px) {
    .petal-label { display: none; }
  }

  @media (min-width: 1800px) and (min-height: 900px) {
    .hero-wheel { --wheel: min(680px, 100dvh - 130px); }
    .slip { width: 240px; }
    .slip-title { font-size: var(--text-lg); }
    .slip-text { font-size: var(--text-md); }
  }
  @media (max-width: 1199px) {
    .hero-wheel {
      --wheel: max(300px, min(480px, 44vw, 100dvh - 260px));
      --strike: 270deg;

      flex-direction: column;
      gap: var(--space-4);
    }
    .slip { width: min(400px, var(--wheel)); min-height: 88px; padding: var(--space-3) var(--space-4); }
  }
  @media (max-width: 760px) {
    .hero-wheel { --wheel: min(420px, 100vw - 2 * var(--space-4)); }
  }
</style>
