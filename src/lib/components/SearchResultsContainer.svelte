<script lang="ts">
  /**
   * Container component that renders the appropriate result item
   * component based on search mode, layout, and selected tags.
   */
  import type {
    SearchResult,
    ThreadSearchResult,
  } from '#lib/interfaces/notes.ts';
  import type { SearchResultsContainerProps } from '#lib/interfaces/ui.ts';
  import { settings } from '../stores/settings.svelte.ts';
  import ListLayout from './ListLayout.svelte';
  import MasonryLayout from './MasonryLayout.svelte';
  import NoteResultItem from './NoteResultItem.svelte';
  import ThreadTagResultItem from './ThreadTagResultItem.svelte';

  let {
    results,
    searchMode,
    selectedTags,
    query,
    nav,
    masonryLayout = $bindable(null),
    onSelectNote,
    onSelectThread,
  }: SearchResultsContainerProps = $props();
</script>

{#snippet noteListSnippet(result: SearchResult)}
  <NoteResultItem {result} {query} variant="list" />
{/snippet}

{#snippet noteMasonrySnippet(result: SearchResult)}
  <NoteResultItem {result} {query} variant="masonry" />
{/snippet}

{#snippet threadListSnippet(item: ThreadSearchResult)}
  <ThreadTagResultItem {item} variant="list" />
{/snippet}

{#snippet threadMasonrySnippet(item: ThreadSearchResult)}
  <ThreadTagResultItem {item} variant="masonry" />
{/snippet}

<div class="results-scroll">
  {#if searchMode === 'notes' || selectedTags.length > 0}
    {#if settings.notesListLayout === 'masonry'}
      <MasonryLayout
        bind:this={masonryLayout}
        items={results as SearchResult[]}
        {nav}
        onSelect={onSelectNote}
        itemSnippet={noteMasonrySnippet}
      />
    {:else}
      <ListLayout
        items={results as SearchResult[]}
        {nav}
        onSelect={onSelectNote}
        itemSnippet={noteListSnippet}
      />
    {/if}
  {:else if settings.notesListLayout === 'masonry'}
    <MasonryLayout
      bind:this={masonryLayout}
      items={results as ThreadSearchResult[]}
      {nav}
      onSelect={onSelectThread}
      itemSnippet={threadMasonrySnippet}
    />
  {:else}
    <ListLayout
      items={results as ThreadSearchResult[]}
      {nav}
      onSelect={onSelectThread}
      itemSnippet={threadListSnippet}
    />
  {/if}
</div>

<style>
  .results-scroll {
    flex: 1;
    overflow-y: auto;
    padding: 0;
  }
</style>
