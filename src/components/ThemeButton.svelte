<script lang="ts">
  import { setTheme, t, ui, type Theme } from '../lib/store.svelte';

  /** Steps through device, day, and night. The label names the current one. */
  const NEXT_THEME: Record<Theme, Theme> = { auto: 'light', light: 'dark', dark: 'auto' };
</script>

<button class="btn quiet icon" type="button" onclick={() => setTheme(NEXT_THEME[ui.theme])} aria-label={t(`theme.${ui.theme}`)} title={t(`theme.${ui.theme}`)}>
  <svg viewBox="0 0 16 16" width="17" height="17" aria-hidden="true">
    {#if ui.theme === 'light'}
      <circle cx="8" cy="8" r="3" fill="currentColor" />
      <path d="M8 1.2 v1.8 M8 13 v1.8 M1.2 8 h1.8 M13 8 h1.8 M3.2 3.2 l1.2 1.2 M11.6 11.6 l1.2 1.2 M12.8 3.2 l-1.2 1.2 M4.4 11.6 l-1.2 1.2" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" />
    {:else if ui.theme === 'dark'}
      <path d="M13.5 9.8 A6 6 0 1 1 6.2 2.5 A4.8 4.8 0 0 0 13.5 9.8 Z" fill="currentColor" />
    {:else}
      <circle cx="8" cy="8" r="5.6" fill="none" stroke="currentColor" stroke-width="1.7" />
      <path d="M8 2.4 a5.6 5.6 0 0 1 0 11.2 z" fill="currentColor" />
    {/if}
  </svg>
</button>
