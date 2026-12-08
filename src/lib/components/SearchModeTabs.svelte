<script lang="ts">
  /**
   * Segmented control for switching the search mode (notes, threads,
   * tags). Replaces the old sidebar as a compact tab row.
   */
  import { t } from '#lib';
  import type { SearchMode } from '#lib/types/other.ts';

  let {
    searchMode,
    selectedTag,
    onModeChange,
  }: {
    searchMode: SearchMode;
    selectedTag: string | null;
    onModeChange: (mode: SearchMode) => void;
  } = $props();

  const tabs: { mode: SearchMode; labelKey: string }[] = [
    { mode: 'notes', labelKey: 'search.tab.notes' },
    { mode: 'threads', labelKey: 'search.tab.threads' },
    { mode: 'tags', labelKey: 'search.tab.tags' },
    { mode: 'unified', labelKey: 'search.unified' },
  ];
</script>

<nav class="mode-tabs">
  {#each tabs as tab}
    <button
      class="tab"
      class:active={(searchMode === tab.mode && !selectedTag) ||
        (tab.mode === 'tags' && selectedTag !== null)}
      onclick={() => onModeChange(tab.mode)}
    >
      {$t(tab.labelKey)}
    </button>
  {/each}
</nav>

<style>
  .mode-tabs {
    display: flex;
    gap: 0.25rem;
    padding: 0.5rem 2rem;
    background-color: var(--bg-surface);
    border-bottom: 1px solid var(--border);
  }

  .tab {
    padding: 0.3rem 0.9rem;
    background: none;
    border: none;
    border-radius: 1rem;
    color: var(--text-muted);
    font-weight: 600;
    font-size: 0.8rem;
    cursor: pointer;
    transition:
      background-color 0.15s cubic-bezier(0.2, 0, 0, 1),
      color 0.15s cubic-bezier(0.2, 0, 0, 1);
  }

  .tab:hover {
    color: var(--text-main);
  }

  .tab.active {
    background-color: color-mix(in srgb, var(--accent), transparent 90%);
    color: var(--accent);
  }

  @media (max-width: 768px) {
    .mode-tabs {
      padding: 0.4rem 0.75rem;
      overflow-x: auto;
    }
  }
</style>
