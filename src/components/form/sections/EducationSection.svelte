<script lang="ts">
  import { flip } from 'svelte/animate';
  import Field from '../Field.svelte';
  import EntryCard from '../EntryCard.svelte';
  import SectionCard from '../SectionCard.svelte';
  import { addEntry, resume, t } from '../../../lib/store.svelte';
  import { focusLastInput } from '../../../lib/focus';
  import { shuffle } from '../../../lib/motion';

  function handleAdd(event: MouseEvent): void {
    addEntry('education');
    void focusLastInput((event.currentTarget as HTMLElement).closest('section'));
  }

  const list = $derived(resume.education);
</script>

<SectionCard id="education">
  {#each list as entry (entry.id)}
    <div animate:flip={shuffle()}><EntryCard
      kind="education"
      id={entry.id}
      title={entry.degree || t('f.degree')}
      subtitle={entry.school}
    >
      <div class="grid">
        <Field label={t('f.degree')} placeholder={t('ph.degree')} data-check="education" bind:value={entry.degree} />
        <Field label={t('f.school')} placeholder={t('ph.school')} bind:value={entry.school} />
        <Field label={t('f.loc')} placeholder={t('ph.loc')} bind:value={entry.location} />
        <div class="two">
          <Field label={t('f.start')} placeholder="2013" data-check="dates" bind:value={entry.start} />
          <Field label={t('f.end')} placeholder="2017" bind:value={entry.end} />
        </div>
        <Field
          class="span"
          label={t('f.detail')}
          placeholder={t('f.detailPh')}
          textarea
          rows={2}
          bind:value={entry.detail}
        />
      </div>
    </EntryCard></div>
  {/each}
  <button class="add-btn" type="button" onclick={handleAdd}>
    + {t('add.education')}
  </button>
</SectionCard>

<style>
  .grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--space-3);
  }
  .grid :global(.span) { grid-column: 1 / -1; }
  .two { display: grid; grid-template-columns: 1fr 1fr; gap: var(--space-3); }
  @media (max-width: 480px) {
    .grid { grid-template-columns: 1fr; }
  }
</style>
