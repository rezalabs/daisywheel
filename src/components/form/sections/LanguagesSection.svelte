<script lang="ts">
  import { flip } from 'svelte/animate';
  import Field from '../Field.svelte';
  import EntryCard from '../EntryCard.svelte';
  import SectionCard from '../SectionCard.svelte';
  import { addEntry, resume, t } from '../../../lib/store.svelte';
  import { focusLastInput } from '../../../lib/focus';
  import { shuffle } from '../../../lib/motion';

  function handleAdd(event: MouseEvent): void {
    addEntry('languages');
    void focusLastInput((event.currentTarget as HTMLElement).closest('section'));
  }

  const list = $derived(resume.languages);
</script>

<SectionCard id="languages">
  {#each list as entry (entry.id)}
    <div animate:flip={shuffle()}><EntryCard
      kind="languages"
      id={entry.id}
      title={entry.name || t('f.lname')}
      subtitle={entry.level}
    >
      <div class="grid">
        <Field label={t('f.lname')} placeholder={t('ph.lname')} bind:value={entry.name} />
        <Field label={t('f.level')} placeholder={t('ph.level')} bind:value={entry.level} />
      </div>
    </EntryCard></div>
  {/each}
  <button class="add-btn" type="button" onclick={handleAdd}>
    + {t('add.languages')}
  </button>
</SectionCard>

<style>
  .grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--space-3);
  }
  @media (max-width: 480px) {
    .grid { grid-template-columns: 1fr; }
  }
</style>
