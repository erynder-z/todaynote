<script lang="ts">
  /**
   * A single shortcut row in the shortcut list modal: description label
   * plus the key caps. Renders nothing when no shortcut is configured.
   */
  import type { ShortcutItemProps } from '#lib/interfaces/ui.ts';
  import KeyboardShortcut from './KeyboardShortcut.svelte';

  let {
    description,
    shortcut,
    uppercase = false,
  }: ShortcutItemProps = $props();
</script>

{#if shortcut}
  <div class="shortcut-item">
    <span class="shortcut-description">{description}</span>
    <div class="shortcut-keys">
      <KeyboardShortcut
        primary={shortcut.primary}
        secondary={shortcut.secondary}
        key={uppercase ? shortcut.key.toUpperCase() : shortcut.key}
      />
    </div>
  </div>
{/if}

<style>
  .shortcut-item {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 0.5rem 0;
    border-bottom: 1px solid var(--border);
  }

  .shortcut-item:last-child {
    border-bottom: none;
  }

  .shortcut-description {
    font-size: 0.95rem;
    color: var(--text-muted);
  }

  .shortcut-keys {
    display: flex;
    align-items: center;
    gap: 0.4rem;
  }
</style>
