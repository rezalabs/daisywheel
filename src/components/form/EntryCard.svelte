<script lang="ts">
  import { removeEntry, moveEntry, resume, t } from '../../lib/store.svelte';
  import { checkpoint, undo } from '../../lib/history.svelte';
  import { showToast } from '../../lib/toast.svelte';
  import type { ListKind } from '../../lib/types';

  /** Card for one entry inside a section list: reorder buttons plus a
   *  two-step delete (click once to arm, click again to confirm). */
  let {
    kind,
    id,
    title,
    subtitle = '',
    children,
  }: {
    kind: ListKind;
    id: string;
    title: string;
    subtitle?: string;
    children: import('svelte').Snippet;
  } = $props();

  const index = $derived((resume[kind] as Array<{ id: string }>).findIndex((entry) => entry.id === id));
  const last = $derived(resume[kind].length - 1);

  let armed = $state(false);
  let disarmTimer: ReturnType<typeof setTimeout>;

  $effect(() => () => clearTimeout(disarmTimer));

  function armDelete(): void {
    if (armed) {
      checkpoint();
      removeEntry(kind, id);
      showToast(t('toast.deleted'), { action: { label: t('undo.action'), run: undo } });
      return;
    }
    armed = true;
    clearTimeout(disarmTimer);
    disarmTimer = setTimeout(() => (armed = false), 2600);
  }
</script>

<article class="entry">
  <header class="entry-head">
    <div class="entry-titles">
      <h3 class="entry-title">{title}</h3>
      {#if subtitle}<span class="entry-sub">{subtitle}</span>{/if}
    </div>
    <div class="entry-actions">
      <button class="btn quiet icon" type="button" onclick={() => moveEntry(kind, id, -1)} disabled={index <= 0} title={t('common.moveUp')} aria-label={t('common.moveUp')}>
        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
          <path d="M8 13 V3.5 M4 7 L8 3 L12 7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </button>
      <button class="btn quiet icon" type="button" onclick={() => moveEntry(kind, id, 1)} disabled={index >= last} title={t('common.moveDown')} aria-label={t('common.moveDown')}>
        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
          <path d="M8 3 V12.5 M4 9 L8 13 L12 9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </button>
      <button
        class="btn small delete-btn {armed ? 'danger armed' : 'quiet warnish'}"
        type="button"
        onclick={armDelete}
        title={t('common.delete')}
        aria-label={armed ? t('common.sure') : t('common.delete')}
      >
        {armed ? t('common.sure') : ''}
        <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true">
          <path d="M3 4.5 h10 M6.5 4.5 V3 h3 v1.5 M4.5 4.5 l.7 8 h5.6 l.7 -8 M6.7 7 v3.5 M9.3 7 v3.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </button>
    </div>
  </header>
  <div class="entry-body">{@render children()}</div>
</article>

<style>
  /* Entries are slips lying on the panel. The one being edited gets the
   * strike color along its top edge. */
  .entry {
    padding: var(--space-3) var(--space-4) var(--space-4);
    background: var(--surface-sunken);
    border-radius: var(--radius-control);
    box-shadow: inset 0 0 0 0 var(--yolk);
    transition: box-shadow var(--duration-feed) var(--ease-feed);
  }
  .entry:focus-within { box-shadow: inset 0 4px 0 0 var(--yolk); }
  .entry-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2);
    margin-bottom: var(--space-2);
  }
  .entry-titles { min-width: 0; line-height: 1.3; }
  .entry-title,
  .entry-sub { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .entry-title { margin: 0; font-size: var(--text-md); font-weight: 700; color: var(--text); }
  .entry-sub { display: block; font-size: var(--text-xs); color: var(--text-muted); }
  .entry-actions { display: flex; flex-shrink: 0; margin-inline-end: calc(-1 * var(--space-2)); }
  .entry-body { display: flex; flex-direction: column; gap: var(--space-4); }
  .delete-btn { min-width: var(--control-sm); padding: 0 var(--space-2); }
  .delete-btn.armed { padding-inline-start: var(--space-3); }
  @media (max-width: 480px) {
    .entry { padding-inline: var(--space-3); }
  }
</style>
