<script lang="ts">
  /**
   * A single thread search result, rendered as a row (list layout)
   * or a card (masonry layout) with an IdentIcon.
   */
  import type { ThreadTagResultItemProps } from '#lib/interfaces/ui.ts';
  import { t } from '../utils/i18n.ts';
  import IdentIcon from './IdentIcon.svelte';

  let { item, variant }: ThreadTagResultItemProps = $props();

  const countLabel = $derived(
    $t(
      item.noteCount === 1
        ? 'search.thread_count_single'
        : 'search.thread_count_multiple',
      { count: item.noteCount },
    ),
  );
</script>

{#if variant === 'list'}
  <div class="list-thread-tag-item">
    <div class="item-icon">
      <IdentIcon title={item.name} size={2} />
    </div>
    <span class="item-name">{item.name}</span>
    <span class="item-count">{countLabel}</span>
  </div>
{:else}
  <div class="masonry-thread-tag-item">
    <div class="card-icon">
      <IdentIcon title={item.name} size={2.5} />
    </div>
    <span class="item-name">{item.name}</span>
    <div class="item-count">{countLabel}</div>
  </div>
{/if}

<style>
  .list-thread-tag-item {
    display: flex;
    align-items: center;
    gap: 1rem;
    padding: 0.85rem 1.5rem;
    width: 100%;
  }

  .masonry-thread-tag-item {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 1.5rem 1rem;
    width: 100%;
    gap: 0.5rem;
    text-align: center;
  }

  .item-icon {
    color: var(--accent);
    opacity: 0.7;
    display: flex;
    align-items: center;
    min-width: 1.2rem;
  }

  .card-icon {
    width: auto;
    color: var(--accent);
    opacity: 0.7;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .item-name {
    min-width: 0;
    font-size: 1rem;
    font-weight: 600;
    color: var(--text-main);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    max-width: 100%;
  }

  .item-count {
    font-size: 0.75rem;
    color: var(--text-muted);
    font-family: var(--font-mono);
  }
</style>
