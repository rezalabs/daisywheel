<script lang="ts">
  import Modal from './Modal.svelte';
  import { resume, t } from '../lib/store.svelte';
  import { toPlainText } from '../lib/plaintext';
  import { showToast } from '../lib/toast.svelte';
  import { APP_SLUG } from '../lib/site';
  import { downloadFile, slugifyName, todayStamp } from '../lib/utils';

  let { onclose }: { onclose: () => void } = $props();

  const text = $derived(toPlainText(resume));
  let copied = $state<'idle' | 'done' | 'failed'>('idle');
  let area: HTMLTextAreaElement | undefined = $state();

  async function copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(text);
      copied = 'done';
    } catch {
      /* Leave the text selected, so the manual way is one shortcut away. */
      copied = 'failed';
      area?.select();
    }
  }

  function download(): void {
    downloadFile(`${APP_SLUG}-${slugifyName(resume.profile.name)}-${todayStamp()}.txt`, text, 'text/plain;charset=utf-8');
    showToast(t('txt.downloaded'));
    onclose();
  }
</script>

<Modal title={t('txt.title')} {onclose} wide>
  <p class="intro">{t('txt.body')}</p>
  {#if text}
    <textarea class="field-control plain" readonly rows="16" aria-label={t('txt.title')} bind:this={area} value={text}></textarea>
  {:else}
    <p class="empty">{t('txt.empty')}</p>
  {/if}
  <p class="status" role="status">
    {copied === 'done' ? t('txt.copied') : copied === 'failed' ? t('txt.copyFail') : ''}
  </p>
  {#snippet actions()}
    <button class="btn" type="button" disabled={!text} onclick={download}>{t('txt.download')}</button>
    <button class="btn primary" type="button" disabled={!text} onclick={copy}>{t('txt.copy')}</button>
  {/snippet}
</Modal>

<style>
  .intro { margin: 0 0 var(--space-4); max-width: 62ch; color: var(--text-muted); }
  .plain { font-family: var(--font-plain); font-size: var(--text-sm); line-height: 1.55; resize: none; }
  .empty {
    margin: 0;
    padding: var(--space-6) var(--space-4);
    text-align: center;
    color: var(--text-muted);
    background: var(--surface-sunken);
    border-radius: var(--radius-control);
  }
  /* Reserves its line, so the buttons do not jump when it speaks. */
  .status { min-height: 1.5em; margin: var(--space-2) 0 0; font-size: var(--text-sm); font-weight: 600; color: var(--action); }
</style>
