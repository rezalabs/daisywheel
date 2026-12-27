<script lang="ts">
  import { onMount } from 'svelte';
  import Modal from './Modal.svelte';

  /** Confirmation for destructive actions (reset, import overwrite). */
  let {
    title,
    body,
    yes,
    no,
    onconfirm,
    oncancel,
  }: {
    title: string;
    body: string;
    yes: string;
    no: string;
    onconfirm: () => void;
    oncancel: () => void;
  } = $props();

  let noBtn: HTMLButtonElement;

  /* The safe answer takes focus, so a stray Enter never erases anything. */
  onMount(() => noBtn.focus());
</script>

<Modal {title} onclose={oncancel} closable={false}>
  <p class="text">{body}</p>
  {#snippet actions()}
    <button class="btn" type="button" bind:this={noBtn} onclick={oncancel}>{no}</button>
    <button class="btn danger" type="button" onclick={onconfirm}>{yes}</button>
  {/snippet}
</Modal>

<style>
  .text { margin: 0; line-height: 1.55; color: var(--text-muted); }
</style>
