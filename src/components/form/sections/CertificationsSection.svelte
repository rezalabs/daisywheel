<script lang="ts">
  import { flip } from 'svelte/animate';
  import Field from '../Field.svelte';
  import EntryCard from '../EntryCard.svelte';
  import SectionCard from '../SectionCard.svelte';
  import { addEntry, resume, t } from '../../../lib/store.svelte';
  import { focusLastInput } from '../../../lib/focus';
  import { shuffle } from '../../../lib/motion';

  function handleAdd(event: MouseEvent): void {
    addEntry('certifications');
    void focusLastInput((event.currentTarget as HTMLElement).closest('section'));
  }

  const list = $derived(resume.certifications);
</script>

<SectionCard id="certifications">
  {#each list as entry (entry.id)}
    <div animate:flip={shuffle()}><EntryCard
      kind="certifications"
      id={entry.id}
      title={entry.name || t('f.cname')}
      subtitle={entry.issuer}
    >
      <div class="grid">
        <Field label={t('f.cname')} placeholder={t('ph.cname')} bind:value={entry.name} />
        <div class="two">
          <Field label={t('f.issuer')} placeholder={t('ph.issuer')} bind:value={entry.issuer} />
          <Field label={t('f.year')} placeholder={t('ph.year')} bind:value={entry.year} inputmode="numeric" />
        </div>
      </div>
    </EntryCard></div>
  {/each}
  <button class="add-btn" type="button" onclick={handleAdd}>
    + {t('add.certifications')}
  </button>
</SectionCard>

<style>
  .grid { display: grid; grid-template-columns: 1fr; gap: var(--space-3); }
  .two { display: grid; grid-template-columns: 2fr 1fr; gap: var(--space-3); }
</style>
