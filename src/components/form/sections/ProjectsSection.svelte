<script lang="ts">
  import { flip } from 'svelte/animate';
  import Field from '../Field.svelte';
  import EntryCard from '../EntryCard.svelte';
  import SectionCard from '../SectionCard.svelte';
  import { addEntry, resume, t } from '../../../lib/store.svelte';
  import { focusLastInput } from '../../../lib/focus';
  import { shuffle } from '../../../lib/motion';

  function handleAdd(event: MouseEvent): void {
    addEntry('projects');
    void focusLastInput((event.currentTarget as HTMLElement).closest('section'));
  }

  const list = $derived(resume.projects);
</script>

<SectionCard id="projects">
  {#each list as entry (entry.id)}
    <div animate:flip={shuffle()}><EntryCard
      kind="projects"
      id={entry.id}
      title={entry.name || t('f.pname')}
      subtitle={entry.link}
    >
      <div class="grid">
        <Field label={t('f.pname')} placeholder={t('ph.pname')} bind:value={entry.name} />
        <Field label={t('f.link')} placeholder={t('ph.link')} bind:value={entry.link} inputmode="url" />
        <Field class="span" label={t('f.pdesc')} placeholder={t('ph.pdesc')} textarea rows={2} bind:value={entry.description} />
      </div>
    </EntryCard></div>
  {/each}
  <button class="add-btn" type="button" onclick={handleAdd}>
    + {t('add.projects')}
  </button>
</SectionCard>

<style>
  .grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--space-3);
  }
  .grid :global(.span) { grid-column: 1 / -1; }
  @media (max-width: 480px) {
    .grid { grid-template-columns: 1fr; }
  }
</style>
