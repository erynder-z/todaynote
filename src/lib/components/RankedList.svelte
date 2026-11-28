<script lang="ts">
  /**
   * A ranked name/count list, used for the top tags and top threads
   * sections of the statistics view.
   */
  import type { RankedListProps } from '#lib/interfaces/notes.ts';

  let { title, items, variant }: RankedListProps = $props();
</script>

<section class={variant === 'tags' ? 'top-tags' : 'top-threads'}>
  <h3>{title}</h3>
  <div class={variant === 'tags' ? 'tag-list' : 'thread-list'}>
    {#each items as item}
      <div class={variant === 'tags' ? 'tag-item' : 'thread-item'}>
        <span class={variant === 'tags' ? 'tag-name' : 'thread-name'}
          >{variant === 'tags' ? `#${item.name}` : item.name}</span
        >
        <span class={variant === 'tags' ? 'tag-count' : 'thread-count'}
          >{item.count}</span
        >
      </div>
    {/each}
    {#if items.length === 0}
      <div class="empty-state">
        {variant === 'tags' ? 'No tags found' : 'No threads found'}
      </div>
    {/if}
  </div>
</section>

<style>
  h3 {
    margin: 0 0 1rem 0;
    font-size: 0.9rem;
    font-weight: 700;
    color: var(--text-main);
    border-bottom: 1px solid var(--border);
    padding-bottom: 0.5rem;
    text-transform: uppercase;
    letter-spacing: 0.05rem;
  }

  .tag-list,
  .thread-list {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }

  .tag-item,
  .thread-item {
    display: flex;
    justify-content: space-between;
    padding: 0.5rem 0.75rem;
    background-color: var(--bg-surface);
    border-radius: 0.35rem;
    font-size: 0.9rem;
    border: 1px solid transparent;
  }

  .tag-item:hover,
  .thread-item:hover {
    border-color: var(--border);
  }

  .tag-name,
  .thread-name {
    color: var(--accent);
    font-weight: 600;
  }

  .tag-count,
  .thread-count {
    color: var(--text-muted);
    font-size: 0.8rem;
  }

  .empty-state {
    text-align: center;
    padding: 1rem;
    color: var(--text-muted);
    font-size: 0.85rem;
    font-style: italic;
  }
</style>
