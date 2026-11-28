<script lang="ts">
  /**
   * A single thread/tag search result, rendered as a row (list layout)
   * or a card (masonry layout). Threads show an IdentIcon, tags render
   * as a pill.
   */
  import type { ThreadTagResultItemProps } from '#lib/interfaces/ui.ts';
  import { t } from '../utils/i18n.ts';
  import IdentIcon from './IdentIcon.svelte';

  let { item, mode, variant }: ThreadTagResultItemProps = $props();

  const countLabel = $derived(
    $t(
      mode === 'threads'
        ? item.noteCount === 1
          ? 'search.thread_count_single'
          : 'search.thread_count_multiple'
        : item.noteCount === 1
          ? 'search.note_count_single'
          : 'search.note_count_multiple',
      { count: item.noteCount },
    ),
  );
</script>

{#if variant === 'list'}
  <div class="list-thread-tag-item">
    {#if mode === 'threads'}
      <div class="item-icon">
        <IdentIcon title={item.name} size={2} />
      </div>
    {/if}
    <span class="item-name" class:tag-pill={mode === 'tags'}>{item.name}</span>
    <span class="item-count">{countLabel}</span>
  </div>
{:else}
  <div class="masonry-thread-tag-item" class:tag-item={mode === 'tags'}>
    <div class="card-icon">
      {#if mode === 'threads'}
        <IdentIcon title={item.name} size={2.5} />
      {/if}
    </div>
    <span class="item-name" class:tag-pill={mode === 'tags'}>{item.name}</span>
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

  .item-name.tag-pill {
    font-size: 0.9rem;
    padding: 0.3rem 0.8rem;
    background-color: color-mix(in srgb, var(--accent), transparent 85%);
    color: var(--accent);
    border-radius: 1rem;
    font-weight: 500;
    display: inline-block;
    white-space: nowrap;
    max-width: 12rem;
    overflow: hidden;
    text-overflow: ellipsis;
    vertical-align: middle;
  }
</style>
