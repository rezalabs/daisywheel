<script lang="ts">
  import { tick } from 'svelte';
  import { t } from '../../lib/store.svelte';
  import { autosize } from '../../lib/autosize';
  import { focusLastInput } from '../../lib/focus';
  import { splitPastedList } from '../../lib/utils';

  /**
   * Achievement bullets of one job, edited like a list in a word processor:
   * Enter splits, Backspace in an empty bullet removes it, Alt with an arrow
   * moves it, and pasting several lines makes several bullets.
   */
  let { bullets = $bindable() }: { bullets: string[] } = $props();

  let root: HTMLElement;

  async function focusBullet(index: number, caret: number): Promise<void> {
    await tick();
    const input = root.querySelectorAll<HTMLTextAreaElement>('.bullet-input')[index];
    input?.focus();
    input?.setSelectionRange(caret, caret);
  }

  function move(index: number, by: -1 | 1, caret?: number): void {
    const target = index + by;
    if (target < 0 || target >= bullets.length) return;
    const [bullet] = bullets.splice(index, 1);
    bullets.splice(target, 0, bullet);
    if (caret !== undefined) void focusBullet(target, caret);
  }

  function onkeydown(event: KeyboardEvent, index: number): void {
    const input = event.currentTarget as HTMLTextAreaElement;
    if (event.isComposing) return;
    if (event.key === 'Enter') {
      event.preventDefault();
      const before = input.value.slice(0, input.selectionStart).trimEnd();
      const after = input.value.slice(input.selectionEnd).trimStart();
      bullets.splice(index, 1, before, after);
      void focusBullet(index + 1, 0);
    } else if (event.key === 'Backspace' && input.value === '' && bullets.length > 1) {
      event.preventDefault();
      bullets.splice(index, 1);
      const previous = Math.max(0, index - 1);
      void focusBullet(previous, bullets[previous].length);
    } else if (event.altKey && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) {
      event.preventDefault();
      move(index, event.key === 'ArrowUp' ? -1 : 1, input.selectionStart);
    }
  }

  function onpaste(event: ClipboardEvent, index: number): void {
    const lines = splitPastedList(event.clipboardData?.getData('text/plain') ?? '');
    if (lines.length < 2) return;
    event.preventDefault();
    const input = event.currentTarget as HTMLTextAreaElement;
    const head = input.value.slice(0, input.selectionStart);
    const tail = input.value.slice(input.selectionEnd);
    const last = lines.length - 1;
    const end = lines[last].length;
    lines[0] = head + lines[0];
    lines[last] += tail;
    bullets.splice(index, 1, ...lines);
    void focusBullet(index + last, end);
  }

  function add(button: HTMLElement): void {
    bullets.push('');
    void focusLastInput(button.closest('.bullets'), '.bullet-input');
  }
</script>

<div class="bullets" bind:this={root}>
  <span class="bullets-label">{t('f.bullets')}</span>
  {#each bullets as _bullet, j (j)}
    <div class="bullet-row">
      <span class="bullet-dot" aria-hidden="true"></span>
      <textarea
        class="field-control bullet-input"
        rows="1"
        aria-label={t('f.bulletN', { n: j + 1 })}
        placeholder={t('ph.bullet')}
        data-check="bullets quant verbs"
        bind:value={bullets[j]}
        use:autosize={bullets[j]}
        onkeydown={(e) => onkeydown(e, j)}
        onpaste={(e) => onpaste(e, j)}
      ></textarea>
      <div class="bullet-tools">
        <button class="btn quiet icon" type="button" disabled={j === 0} onclick={() => move(j, -1)} aria-label="{t('common.moveUp')}: {t('f.bulletN', { n: j + 1 })}" title="{t('common.moveUp')} (Alt+↑)">
          <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><path d="M3.5 10 L8 5.5 L12.5 10" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" /></svg>
        </button>
        <button class="btn quiet icon" type="button" disabled={j === bullets.length - 1} onclick={() => move(j, 1)} aria-label="{t('common.moveDown')}: {t('f.bulletN', { n: j + 1 })}" title="{t('common.moveDown')} (Alt+↓)">
          <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><path d="M3.5 6 L8 10.5 L12.5 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" /></svg>
        </button>
        <button class="btn quiet icon warnish" type="button" onclick={() => bullets.splice(j, 1)} aria-label="{t('common.delete')}: {t('f.bulletN', { n: j + 1 })}" title={t('common.delete')}>
          <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><path d="M3.5 3.5 l9 9 M12.5 3.5 l-9 9" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" /></svg>
        </button>
      </div>
    </div>
  {/each}
  <div class="bullet-foot">
    <button class="btn small bullet-add" type="button" onclick={(e) => add(e.currentTarget)}>+ {t('f.addBullet')}</button>
    <p class="field-note">{t('f.bulletHint')}</p>
  </div>
</div>

<style>
  .bullets { display: flex; flex-direction: column; gap: var(--space-2); }
  .bullets-label { font-size: var(--text-sm); font-weight: 600; color: var(--text-muted); }
  .bullet-row { display: flex; align-items: flex-start; gap: var(--space-2); }
  .bullet-dot { flex-shrink: 0; width: 6px; height: 6px; margin-top: 16px; background: var(--text-muted); border-radius: 50%; }
  .bullet-row:focus-within .bullet-dot { background: var(--text); scale: 1.4; }
  .bullet-input {
    flex: 1;
    min-width: 0;
    min-height: 38px;
    font-size: var(--text-sm);
    line-height: 1.45;
    resize: none;
    overflow: hidden;
    field-sizing: content;
  }
  .bullet-tools { display: flex; flex-shrink: 0; padding-top: 5px; }
  /* 28px targets: three fit beside a bullet without squeezing its text. */
  .bullet-tools .btn { width: var(--control-xs); min-height: var(--control-xs); }
  .bullet-foot { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-2) var(--space-3); margin-inline-start: 14px; }
  .bullet-foot .field-note { flex: 1 1 200px; }
  @media (max-width: 480px) {
    .bullet-row { flex-wrap: wrap; justify-content: flex-end; }
    .bullet-input { flex-basis: calc(100% - 14px); }
    .bullet-tools { padding-top: 0; margin-top: calc(-1 * var(--space-1)); }
  }
</style>
