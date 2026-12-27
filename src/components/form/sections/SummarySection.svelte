<script lang="ts">
  import SectionCard from '../SectionCard.svelte';
  import { resume, t } from '../../../lib/store.svelte';
  import { MIN_SUMMARY_WORDS } from '../../../lib/score';
  import { countWords } from '../../../lib/utils';

  const count = $derived(countWords(resume.profile.summary));
  const met = $derived(count >= MIN_SUMMARY_WORDS);
</script>

<SectionCard id="summary">
  <div class="summary">
    <textarea
      class="field-control summary-input"
      rows="4"
      aria-label={t('f.summary')}
      placeholder={t('f.summaryPh')}
      data-check="summary"
      bind:value={resume.profile.summary}
    ></textarea>
    <p class="field-note" class:met>{t(met ? 'f.summaryMet' : 'f.summaryCount', { n: count, min: MIN_SUMMARY_WORDS })}</p>
  </div>
</SectionCard>

<style>
  .summary { display: flex; flex-direction: column; gap: var(--space-1); }
  .summary-input { min-height: 112px; line-height: 1.55; }
</style>
