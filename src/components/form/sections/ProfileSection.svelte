<script lang="ts">
  import Field from '../Field.svelte';
  import SectionCard from '../SectionCard.svelte';
  import { resume, t } from '../../../lib/store.svelte';

  const p = $derived(resume.profile);
</script>

<SectionCard id="profile">
  <div class="grid">
    <Field class="span" label={t('f.name')} placeholder={t('ph.name')} data-check="contact" bind:value={p.name} autocomplete="name" />
    <Field class="span" label={t('f.title')} placeholder={t('ph.title')} data-check="title" bind:value={p.title} autocomplete="organization-title" />
    <Field label={t('f.email')} placeholder={t('ph.email')} data-check="contact" bind:value={p.email} autocomplete="email" type="email" inputmode="email" />
    <Field label={t('f.phone')} placeholder={t('ph.phone')} data-check="contact" bind:value={p.phone} autocomplete="tel" inputmode="tel" />
    <Field label={t('f.location')} placeholder={t('ph.location')} bind:value={p.location} />
    <Field label={t('f.website')} placeholder={t('ph.website')} data-check="links" bind:value={p.website} autocomplete="url" inputmode="url" />
    <Field label={t('f.linkedin')} placeholder={t('ph.linkedin')} data-check="links" bind:value={p.linkedin} inputmode="url" />
    <Field label={t('f.github')} placeholder={t('ph.github')} data-check="links" bind:value={p.github} inputmode="url" />
  </div>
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
