<script lang="ts">
  import type { Snippet } from 'svelte';

  /** A panel that hangs from its trigger. Escape closes it and returns
   *  focus; so does a click or a Tab that leaves it. */
  let {
    open = $bindable(false),
    trigger,
    children,
    panelClass = '',
    ...rest
  }: {
    open?: boolean;
    trigger: Snippet;
    children: Snippet;
    panelClass?: string;
  } & Record<string, unknown> = $props();

  let root: HTMLElement;

  function onkeydown(event: KeyboardEvent): void {
    if (!open || event.key !== 'Escape') return;
    open = false;
    root.querySelector<HTMLElement>('[aria-expanded]')?.focus();
  }
  function onclick(event: MouseEvent): void {
    /* composedPath, because the click may have removed its own target. */
    if (open && !event.composedPath().includes(root)) open = false;
  }
  function onfocusout(event: FocusEvent): void {
    if (event.relatedTarget instanceof Node && !root.contains(event.relatedTarget)) open = false;
  }
</script>

<svelte:window {onkeydown} {onclick} />

<div {...rest} bind:this={root} {onfocusout}>
  {@render trigger()}
  {#if open}
    <!-- Only drawn on phones, where it also stops a tap that closes the
         sheet from pressing what lies underneath. -->
    <div class="scrim" role="presentation" onclick={() => (open = false)}></div>
    <div class="panel on-panel scroll-y {panelClass}">{@render children()}</div>
  {/if}
</div>

<style>
  div:has(> .panel) { z-index: 40; }
  .scrim { display: none; position: fixed; inset: 0; z-index: 29; background: var(--scrim); }
  .panel {
    position: absolute;
    top: calc(100% + var(--space-2));
    left: 0;
    z-index: 30;
    width: min(440px, calc(100vw - 2 * var(--space-4)));
    max-height: min(620px, 70dvh);
    overflow: auto;
    padding: var(--space-4);
    background: var(--surface-page);
    border-radius: var(--radius-panel);
    box-shadow: var(--shadow-overlay);
    animation: feed-in var(--duration-feed) var(--ease-feed);
  }
  @keyframes feed-in {
    from { opacity: 0; transform: translateY(-8px); }
  }
  /* Phones: a sheet at the bottom edge, whatever corner the trigger is in. */
  @media (max-width: 600px) {
    .scrim { display: block; }
    .panel {
      position: fixed;
      inset: auto var(--space-3) var(--space-3);
      width: auto;
      max-width: none;
      max-height: 74dvh;
      animation-name: sheet-in;
    }
  }
  @keyframes sheet-in {
    from { opacity: 0; transform: translateY(24px); }
  }
  /* The base reset in global.css covers this too; repeated here because the
   * scoped keyframe name would otherwise still be computed. */
  @media (prefers-reduced-motion: reduce) {
    .panel { animation: none; }
  }
</style>
