<script lang="ts">
  import { onMount } from 'svelte';
  import Brand from './Brand.svelte';
  import HeroWheel from './HeroWheel.svelte';
  import LangSwitch from './LangSwitch.svelte';
  import ThemeButton from './ThemeButton.svelte';
  import { t } from '../lib/store.svelte';
  import { MAKER_URL, REPO_URL } from '../lib/site';

  let {
    onstart,
    onsample,
    onimport,
  }: {
    onstart: () => void;
    onsample: () => void;
    onimport: () => void;
  } = $props();

  let startBtn: HTMLButtonElement;

  /* Modal dialogs must take initial focus; the primary action is the
   * sensible landing spot for keyboard and screen reader users. App.svelte
   * makes everything behind this screen inert. */
  onMount(() => startBtn.focus({ preventScroll: true }));
</script>

<div class="welcome on-casing" role="dialog" aria-modal="true" aria-label={t('welcome.headline')}>
  <div class="welcome-inner">
    <div class="welcome-top">
      <Brand />
      <div class="welcome-prefs">
        <ThemeButton />
        <LangSwitch />
      </div>
    </div>

    <div class="welcome-hero">
      <div class="welcome-copy">
        <h1 class="welcome-headline">{t('welcome.headline')}</h1>
        <p class="welcome-sub">{t('welcome.sub')}</p>
        <div class="welcome-actions">
          <button class="btn large primary" type="button" bind:this={startBtn} onclick={onstart}>{t('welcome.start')}</button>
          <button class="btn large" type="button" onclick={onsample}>{t('welcome.sample')}</button>
          <button class="btn large quiet" type="button" onclick={onimport}>{t('welcome.open')}</button>
        </div>
        <p class="welcome-credits">
          <a class="welcome-source" href={REPO_URL} target="_blank" rel="noopener noreferrer">{t('app.source')}</a>
          <span class="welcome-sep">·</span>
          <a class="welcome-source" href={MAKER_URL} target="_blank" rel="noopener noreferrer">{t('app.maker')}</a>
        </p>
      </div>
      <HeroWheel />
    </div>
  </div>
</div>

<style>
  .welcome {
    position: fixed;
    inset: 0;
    z-index: 50;
    overflow: hidden auto;
    padding: var(--space-4) var(--space-6) var(--space-6);
  }
  .welcome-inner { display: flex; flex-direction: column; width: min(1360px, 100%); min-height: 100%; margin: 0 auto; }
  .welcome-top { display: flex; align-items: center; justify-content: space-between; gap: var(--space-3); }
  .welcome-prefs { display: flex; align-items: center; gap: var(--space-2); }
  .welcome-hero {
    flex: 1;
    display: grid;
    /* HeroWheel sizes itself to the window; the words take the rest. */
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    gap: var(--space-7);
    padding: var(--space-4) 0;
  }
  .welcome-headline {
    margin: 0;
    max-width: 16ch;
    font-family: var(--font-display);
    font-size: var(--text-3xl);
    font-weight: var(--weight-display);
    line-height: 1.04;
    letter-spacing: -0.015em;
    text-wrap: balance;
  }
  .welcome-sub { margin: var(--space-5) 0 0; max-width: 46ch; font-size: 17px; line-height: 1.55; }
  .welcome-actions { display: flex; flex-wrap: wrap; gap: var(--space-3); margin-top: var(--space-6); }
  .welcome-credits { margin: var(--space-5) 0 0; max-width: 60ch; font-size: var(--text-sm); color: var(--text-muted); }
  .welcome-sep { margin-inline: 0.25em; }
  .welcome-source { font-weight: 700; color: var(--text); text-underline-offset: 3px; border-radius: 2px; }
  .welcome-source:hover { color: var(--action-hover); }

  /* Low laptop windows: the browser's own bars take their share, so the
   * words close up to stay on one screen in both languages. */
  @media (min-width: 761px) and (max-height: 640px) {
    .welcome { padding-bottom: var(--space-4); }
    .welcome-hero { padding: var(--space-3) 0; }
    .welcome-sub { margin-top: var(--space-4); }
    .welcome-actions { gap: var(--space-2); margin-top: var(--space-5); }
    .welcome-actions .btn { padding: 0 20px; }
    .welcome-credits { margin-top: var(--space-4); }
  }
  /* The wheel follows the height, so a wide but low window would open a hole
   * beside it. Narrowing the page keeps the two together. */
  @media (min-width: 761px) and (max-width: 1199px) and (max-height: 640px) {
    .welcome-inner { width: min(940px, 100%); }
  }
  /* Large monitors: same composition, scaled up with HeroWheel. */
  @media (min-width: 1800px) and (min-height: 900px) {
    .welcome-inner { width: min(1660px, 100%); }
    .welcome-headline { font-size: var(--text-4xl); }
    .welcome-sub { font-size: var(--text-lg); }
  }
  @media (max-width: 760px) {
    .welcome { padding: var(--space-3) var(--space-4) var(--space-6); }
    .welcome-hero { grid-template-columns: minmax(0, 1fr); gap: var(--space-6); padding: var(--space-6) 0 0; }
    .welcome-headline { max-width: none; }
    .welcome-sub { margin-top: var(--space-4); font-size: var(--text-md); }
    .welcome-actions { margin-top: var(--space-5); }
  }
  @media (max-width: 480px) {
    .welcome-actions .btn { flex: 1 1 100%; }
  }
</style>
