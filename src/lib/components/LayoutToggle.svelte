<script lang="ts">
  /**
   * Layout toggle for switching between list and masonry views.
   */

  import type { LayoutToggleProps } from '#lib/interfaces/ui.ts';
  import { settings } from '../stores/settings.svelte.ts';

  let { onLayoutChange, disabled = false }: LayoutToggleProps = $props();
</script>

<div class="layout-toggle">
  <div class="toggle-group" class:disabled>
    <button
      class="toggle-btn"
      class:active={settings.notesListLayout === 'list'}
      onclick={() => onLayoutChange('list')}
      title="List View"
      {disabled}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        height="1.25rem"
        viewBox="0 -960 960 960"
        width="1.25rem"
        fill="currentColor"
      >
        <path
          d="M240-240v-120h480v120H240Zm0-200v-120h480v120H240Zm0-200v-120h480v120H240Z"
        />
      </svg>
    </button>
    <button
      class="toggle-btn"
      class:active={settings.notesListLayout === 'masonry'}
      onclick={() => onLayoutChange('masonry')}
      title="Masonry View"
      {disabled}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        height="1.25rem"
        viewBox="0 -960 960 960"
        width="1.25rem"
        fill="currentColor"
      >
        <path
          d="M200-120q-33 0-56.5-23.5T120-200v-560q0-33 23.5-56.5T200-840h560q33 0 56.5 23.5T840-760v560q0-33-23.5-56.5T760-120H200Zm0-80h240v-180H200v180Zm320 0h240v-300H520v300ZM200-460h240v-300H200v300Zm320 0h240v-180H520v180Z"
        />
      </svg>
    </button>
  </div>
</div>

<style>
  .layout-toggle {
    display: flex;
    align-items: center;
  }

  .toggle-group {
    display: flex;
    background-color: var(--bg-surface);
    border-radius: 0.5rem;
    padding: 2px;
    border: 1px solid var(--border);
  }

  .toggle-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0.3rem;
    background: none;
    border: none;
    border-radius: 0.35rem;
    color: var(--text-muted);
    cursor: pointer;
    transition:
      background-color 0.15s cubic-bezier(0.2, 0, 0, 1),
      color 0.15s cubic-bezier(0.2, 0, 0, 1);
  }

  .toggle-group.disabled {
    opacity: 0.45;
  }

  .toggle-btn:hover:not(:disabled) {
    color: var(--text-main);
  }

  .toggle-btn:disabled {
    cursor: default;
  }

  .toggle-btn.active {
    background-color: var(--accent);
    color: var(--accent-text);
  }
</style>
