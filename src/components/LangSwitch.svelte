<script lang="ts">
  import { setLang, t, ui } from '../lib/store.svelte';
</script>

<div class="seg" role="group" aria-label={t('topbar.lang')}>
  {#each ['id', 'en'] as const as lang (lang)}
    <button
      type="button"
      class="seg-btn"
      class:active={ui.lang === lang}
      aria-pressed={ui.lang === lang}
      onclick={() => setLang(lang)}
    >{lang.toUpperCase()}</button>
  {/each}
</div>
