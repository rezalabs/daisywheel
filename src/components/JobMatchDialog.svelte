<script lang="ts">
  import Modal from './Modal.svelte';
  import { resume, t } from '../lib/store.svelte';
  import { activeEntry, setJobAd } from '../lib/library.svelte';
  import { matchJobAd } from '../lib/match';

  let { onclose }: { onclose: () => void } = $props();

  /* The ad is stored with this CV, so a tailored copy remembers its job. */
  let ad = $state(activeEntry().job);
  const result = $derived(matchJobAd(ad, resume));
  const total = $derived(result ? result.matched.length + result.missing.length : 0);

  function close(): void {
    setJobAd(ad);
    onclose();
  }
</script>

<svelte:window onpagehide={() => setJobAd(ad)} />

<Modal title={t('job.title')} onclose={close} wide>
  <p class="intro">{t('job.body')}</p>
  <textarea class="field-control" rows="7" aria-label={t('job.label')} placeholder={t('job.ph')} bind:value={ad}></textarea>

  <div class="result" aria-live="polite">
    {#if ad.trim() === ''}
      <p class="empty">{t('job.empty')}</p>
    {:else if !result || total === 0}
      <p class="empty">{t('job.short')}</p>
    {:else}
      <p class="count">{t('job.count', { a: result.matched.length, b: total })}</p>
      <div class="cols">
        <section>
          <h3>{t('job.out')}</h3>
          {#if result.missing.length > 0}
            <ul>{#each result.missing as word (word)}<li class="out">{word}</li>{/each}</ul>
            <p class="honest">{t('job.honest')}</p>
          {:else}
            <p class="honest">{t('job.all')}</p>
          {/if}
        </section>
        <section>
          <h3>{t('job.in')}</h3>
          {#if result.matched.length > 0}
            <ul>{#each result.matched as word (word)}<li class="in"><span aria-hidden="true">✓</span>{word}</li>{/each}</ul>
          {:else}
            <p class="honest">{t('job.none')}</p>
          {/if}
        </section>
      </div>
    {/if}
  </div>

  {#snippet actions()}
    {#if ad}<button class="btn" type="button" onclick={() => (ad = '')}>{t('job.clear')}</button>{/if}
    <button class="btn primary" type="button" onclick={close}>{t('common.close')}</button>
  {/snippet}
</Modal>

<style>
  .intro { margin: 0 0 var(--space-4); max-width: 62ch; color: var(--text-muted); }
  .result { margin-top: var(--space-4); }
  .empty { margin: 0; padding: var(--space-5) var(--space-4); text-align: center; color: var(--text-muted); background: var(--surface-sunken); border-radius: var(--radius-control); }
  .count { margin: 0 0 var(--space-4); font-family: var(--font-display); font-size: var(--text-lg); font-weight: var(--weight-display); }
  .cols { display: grid; grid-template-columns: 1fr 1fr; gap: var(--space-5); }
  h3 { margin: 0 0 var(--space-2); font-size: var(--text-sm); font-weight: 700; }
  ul { display: flex; flex-wrap: wrap; gap: var(--space-2); margin: 0; padding: 0; list-style: none; }
  li {
    display: inline-flex;
    gap: var(--space-1);
    padding: 3px var(--space-3);
    font-size: var(--text-sm);
    font-weight: 600;
    border: 1.5px solid transparent;
    border-radius: var(--radius-petal);
    overflow-wrap: anywhere;
  }
  /* Same code as the wheel: hollow petals are missing, filled ones are in. */
  .out { border-color: var(--border-control); }
  .in { color: var(--text-on-strong); background: var(--fill-strong); }
  .honest { margin: var(--space-3) 0 0; font-size: var(--text-xs); color: var(--text-muted); }
  @media (max-width: 560px) {
    .cols { grid-template-columns: 1fr; gap: var(--space-4); }
  }
</style>
