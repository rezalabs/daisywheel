<script lang="ts">
  import { untrack } from 'svelte';
  import { PETAL_STEP, petalPath } from '../lib/petal';

  /**
   * The score as a daisy wheel: one petal per check, open when it passes.
   * Like the printer part it is named after, it spins the petal that just
   * changed to the top, which shows what your last edit did.
   */
  let { petals, value }: { petals: boolean[]; value: number } = $props();

  const PETAL = petalPath(6, 47, 18.5);
  /** More changes than this at once (sample, import, undo) earn a full turn. */
  const FULL_TURN_AT = 4;

  let angle = $state(0);
  let bloom = $state(false);
  let previous: boolean[] | null = null;

  /** Shortest way round to `target`, so the wheel never winds backwards
   *  through eleven petals to reach its neighbour. */
  const nearest = (from: number, target: number) => from + ((((target - from) % 360) + 540) % 360) - 180;

  $effect(() => {
    const now = petals;
    const before = previous;
    previous = now;
    if (!before) return;
    const changed = now.flatMap((open, i) => (open === before[i] ? [] : [i]));
    if (changed.length === 0) return;
    untrack(() => {
      angle = nearest(angle, -changed[0] * PETAL_STEP) + (changed.length >= FULL_TURN_AT ? 360 : 0);
    });
    bloom = now.every(Boolean);
  });
</script>

<div class="wheel">
  <svg viewBox="-50 -50 100 100" aria-hidden="true">
    <g class="spin" style="rotate: {angle}deg">
      {#each petals as open, i (i)}
        <g transform="rotate({i * PETAL_STEP})">
          <path class="petal" class:open class:bloom style="--i: {i}" d={PETAL} />
        </g>
      {/each}
    </g>
    <circle class="hub" r="17.5" />
  </svg>
  <span class="ring-num" aria-live="polite">{value}</span>
</div>

<style>
  .wheel { position: relative; width: var(--wheel-size, 84px); aspect-ratio: 1; flex-shrink: 0; }
  svg { display: block; width: 100%; height: 100%; overflow: visible; }
  .spin { transition: rotate var(--duration-spin) var(--ease-spin); }
  .petal {
    fill: transparent;
    stroke: var(--border-control);
    stroke-width: 1.4;
    scale: 0.84;
    transition:
      scale var(--duration-spin) var(--ease-spin),
      fill var(--duration-feed) ease,
      stroke var(--duration-feed) ease;
  }
  .petal.open { fill: var(--petal); stroke: var(--petal); scale: 1; }
  /* All twelve: the petals ripple once around the hub. */
  .petal.bloom { animation: bloom calc(var(--duration-spin) * 0.8) var(--ease-feed) calc(var(--i) * 45ms + 260ms); }
  @keyframes bloom {
    40% { scale: 1.16; }
  }
  .hub { fill: var(--yolk); }
  .ring-num {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    font-family: var(--font-display);
    /* The hub is 35% of the wheel; three digits must fit across it. */
    font-size: calc(var(--wheel-size, 84px) * 0.17);
    font-weight: var(--weight-display);
    font-variant-numeric: tabular-nums;
    line-height: 1;
    color: var(--text-on-yolk);
  }
  @media (forced-colors: active) {
    .petal.open { fill: CanvasText; }
    .hub { fill: Canvas; }
    .ring-num { color: CanvasText; }
  }
</style>
