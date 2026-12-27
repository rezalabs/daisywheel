<script lang="ts">
  import { flip } from 'svelte/animate';
  import Field from '../Field.svelte';
  import EntryCard from '../EntryCard.svelte';
  import SectionCard from '../SectionCard.svelte';
  import { addEntry, resume, t } from '../../../lib/store.svelte';
  import { MIN_SKILLS } from '../../../lib/score';
  import { splitItems } from '../../../lib/utils';
  import { focusLastInput } from '../../../lib/focus';
  import { shuffle } from '../../../lib/motion';

  function handleAdd(event: MouseEvent): void {
    addEntry('skills');
    void focusLastInput((event.currentTarget as HTMLElement).closest('section'));
  }

  const list = $derived(resume.skills);
  const count = $derived(list.reduce((n, g) => n + splitItems(g.items).length, 0));
</script>

<SectionCard id="skills">
  {#each list as entry (entry.id)}
    <div animate:flip={shuffle()}><EntryCard
      kind="skills"
      id={entry.id}
      title={entry.group || t('f.group')}
      subtitle={entry.items}
    >
      <div class="grid">
        <Field label={t('f.group')} placeholder={t('ph.group')} bind:value={entry.group} />
        <Field class="span" label={t('f.items')} placeholder={t('ph.items')} data-check="skills" bind:value={entry.items} />
      </div>
    </EntryCard></div>
  {/each}
  {#if list.length > 0}
    <p class="field-note" class:met={count >= MIN_SKILLS}>
      {t(count >= MIN_SKILLS ? 'f.skillMet' : 'f.skillCount', { n: count, min: MIN_SKILLS })}
    </p>
  {/if}
  <button class="add-btn" type="button" onclick={handleAdd}>
    + {t('add.skills')}
  </button>
</SectionCard>

<style>
  .grid {
    display: grid;
    grid-template-columns: 1fr;
    gap: var(--space-3);
  }
</style>
