<script lang="ts">
  import { flip } from 'svelte/animate';
  import Field from '../Field.svelte';
  import BulletList from '../BulletList.svelte';
  import EntryCard from '../EntryCard.svelte';
  import SectionCard from '../SectionCard.svelte';
  import { addEntry, resume, t } from '../../../lib/store.svelte';
  import { focusLastInput } from '../../../lib/focus';
  import { shuffle } from '../../../lib/motion';

  function handleAdd(event: MouseEvent): void {
    addEntry('experience');
    void focusLastInput((event.currentTarget as HTMLElement).closest('section'));
  }

  const list = $derived(resume.experience);
</script>

<SectionCard id="experience">
  {#each list as entry (entry.id)}
    <div animate:flip={shuffle()}><EntryCard
      kind="experience"
      id={entry.id}
      title={entry.role || t('f.role')}
      subtitle={entry.company}
    >
      <div class="grid">
        <Field label={t('f.role')} placeholder={t('ph.role')} data-check="experience" bind:value={entry.role} />
        <Field label={t('f.company')} placeholder={t('ph.company')} bind:value={entry.company} />
        <Field label={t('f.loc')} placeholder={t('ph.loc')} bind:value={entry.location} />
        <div class="dates">
          <Field label={t('f.start')} placeholder={t('ph.start')} data-check="dates" bind:value={entry.start} />
          <Field label={t('f.end')} placeholder={t('ph.end')} data-check="dates" bind:value={entry.end} disabled={entry.current} />
          <label class="current">
            <input type="checkbox" bind:checked={entry.current} />
            <span>{t('f.current')}</span>
          </label>
        </div>
      </div>
      <BulletList bind:bullets={entry.bullets} />
    </EntryCard></div>
  {/each}
  <button class="add-btn" type="button" onclick={handleAdd}>
    + {t('add.experience')}
  </button>
</SectionCard>

<style>
  .grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--space-3);
  }
  .dates {
    grid-column: 1 / -1;
    display: grid;
    grid-template-columns: 1fr 1fr auto;
    gap: var(--space-3);
    align-items: end;
  }
  .current {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    min-height: var(--control-md);
    font-size: var(--text-sm);
    font-weight: 600;
    color: var(--text-muted);
    white-space: nowrap;
    cursor: pointer;
  }
  .current input { width: 20px; height: 20px; margin: 0; accent-color: var(--action); cursor: pointer; }
  @media (max-width: 480px) {
    .grid { grid-template-columns: 1fr; }
    .dates { grid-template-columns: 1fr 1fr; }
    .current { grid-column: 1 / -1; min-height: 0; }
  }
</style>
