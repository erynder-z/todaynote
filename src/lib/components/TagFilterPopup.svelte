<script lang="ts">
  /**
   * Floating tag selector dropdown, anchored below the search input while
   * the unified query is exactly #. Keyboard-driven: the parent routes
   * ArrowUp/ArrowDown/Enter/Escape here via the highlighted index.
   */
  import { t } from '#lib';
  import type { TagSearchResult } from '#lib/interfaces/notes.ts';

  let {
    tags,
    activeTag,
    highlighted,
    onNavigate,
    onSelect,
    onClose,
  }: {
    tags: TagSearchResult[];
    activeTag: string | null;
    highlighted: number;
    onNavigate: (index: number) => void;
    onSelect: (tag: TagSearchResult) => void;
    onClose: () => void;
  } = $props();
</script>

<div class="tag-popup">
  <div class="popup-header">
    <span class="popup-hint">{$t('search.tag_popup_hint')}</span>
    <button
      class="popup-close"
      onclick={onClose}
      title={$t('search.footer.close')}
    >
      ×
    </button>
  </div>
  <div class="popup-list">
    {#each tags as tag, i (tag.name)}
      <button
        class="popup-tag"
        class:highlighted={i === highlighted}
        class:active={tag.name === activeTag}
        onclick={() => onSelect(tag)}
        onmouseenter={() => onNavigate(i)}
      >
        #{tag.name}
        <span class="popup-count">{tag.noteCount}</span>
      </button>
    {/each}
  </div>
</div>

<style>
  .tag-popup {
    position: absolute;
    top: 100%;
    left: 2rem;
    right: 2rem;
    z-index: 20;
    background-color: var(--bg-surface);
    border: 1px solid var(--border);
    border-radius: 0.5rem;
    box-shadow: 0 12px 32px rgba(0, 0, 0, 0.25);
    padding: 0.5rem;
  }

  :global(html.linux) .tag-popup {
    box-shadow: 0 4px 16px rgb(0 0 0 / 0.3);
  }

  .popup-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 0.4rem 0.4rem;
  }

  .popup-hint {
    font-size: 0.7rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--text-muted);
  }

  .popup-close {
    background: none;
    border: none;
    color: var(--text-muted);
    font-size: 1rem;
    cursor: pointer;
    line-height: 1;
    padding: 0.1rem 0.3rem;
    border-radius: 0.25rem;
  }

  .popup-close:hover {
    color: var(--text-main);
    background-color: var(--bg-main);
  }

  .popup-list {
    display: flex;
    flex-direction: column;
    gap: 0.15rem;
    max-height: 16rem;
    overflow-y: auto;
  }

  .popup-tag {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    width: 100%;
    padding: 0.4rem 0.6rem;
    background: none;
    border: none;
    border-radius: 0.35rem;
    color: var(--accent);
    font-size: 0.85rem;
    font-weight: 600;
    cursor: pointer;
    text-align: left;
  }

  .popup-tag.highlighted {
    background-color: color-mix(in srgb, var(--accent), transparent 88%);
  }

  .popup-tag.active {
    background-color: var(--accent);
    color: var(--accent-text);
  }

  .popup-count {
    font-size: 0.7rem;
    font-family: var(--font-mono);
    opacity: 0.75;
  }

  @media (max-width: 768px) {
    .tag-popup {
      left: 0.75rem;
      right: 0.75rem;
    }
  }
</style>
