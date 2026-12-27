<script lang="ts">
  /** Labeled input wrapper. `value` is bindable so parent state flows both
   *  ways through the component, and `textarea` swaps the control. The
   *  control itself is styled by .field-control in global.css. */
  let {
    label,
    value = $bindable(''),
    textarea = false,
    rows = 3,
    type = 'text',
    class: klass = '',
    ...rest
  }: {
    label: string;
    value?: string;
    textarea?: boolean;
    rows?: number;
    type?: 'text' | 'email' | 'url' | 'tel';
    class?: string;
  } & Record<string, unknown> = $props();
</script>

<label class="field {klass}">
  <span class="field-label">{label}</span>
  {#if textarea}
    <textarea class="field-control" {rows} bind:value {...rest}></textarea>
  {:else}
    <input class="field-control" {type} bind:value {...rest} />
  {/if}
</label>

<style>
  .field { display: flex; flex-direction: column; gap: 5px; min-width: 0; }
  .field-label { font-size: var(--text-sm); font-weight: 600; color: var(--text-muted); }
  .field:focus-within .field-label { color: var(--text); }
</style>
