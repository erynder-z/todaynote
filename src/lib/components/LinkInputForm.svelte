<script lang="ts">
  /**
   * Link URL entry form shown inside the floating toolbar while the link
   * button is active. Applies the entered URL to the selection, removes
   * an existing link, or cancels back to the format buttons.
   */
  import type { LinkInputFormProps } from '#lib/interfaces/editor.ts';
  import { t } from '#lib/utils/i18n.ts';
  import ToolbarButton from './ToolbarButton.svelte';

  let {
    linkUrl = $bindable(''),
    isLink = false,
    onApply,
    onCancel,
  }: LinkInputFormProps = $props();

  let inputElement = $state<HTMLInputElement | null>(null);

  // Focus and highlight the text inside the link input when shown
  $effect(() => {
    if (inputElement) {
      requestAnimationFrame(() => {
        inputElement?.focus();
        inputElement?.select();
      });
    }
  });
</script>

<form
  class="link-form"
  onsubmit={(e) => {
    e.preventDefault();
    onApply(linkUrl);
  }}
>
  <input
    bind:this={inputElement}
    type="text"
    placeholder={$t('note_formatter.link.placeholder')}
    bind:value={linkUrl}
    class="link-input"
    onkeydown={(e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCancel();
      }
    }}
    onmousedown={(e) => e.stopPropagation()}
  />

  <ToolbarButton
    type="submit"
    active
    title={$t('note_formatter.link.apply')}
    path="M382-240 154-468l57-57 171 171 367-367 57 57-424 424Z"
  />

  {#if isLink}
    <ToolbarButton
      danger
      title={$t('note_formatter.link.remove')}
      onclick={() => onApply('')}
      path="M280-440v-80h400v80H280Z"
    />
  {/if}

  <ToolbarButton
    title={$t('note_formatter.link.cancel')}
    onclick={onCancel}
    path="m256-200-56-56 224-224-224-224 56-56 224 224 224-224 56 56-224 224 224 224-56 56-224-224-224 224Z"
  />
</form>

<style>
  .link-form {
    display: flex;
    align-items: center;
    gap: 0.35rem;
  }

  .link-input {
    background: var(--bg-base);
    border: none;
    border-radius: 0.25rem;
    padding: 0.3rem 0.6rem;
    color: var(--text-main);
    font-family: inherit;
    font-size: 0.85rem;
    outline: none;
    transition:
      border-color 0.15s,
      box-shadow 0.15s;
  }

  .link-input:focus {
    border-color: var(--accent);
    box-shadow: 0 0 0 2px color-mix(in srgb, var(--accent) 20%, transparent);
  }
</style>
