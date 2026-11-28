<script lang="ts">
  /**
   * Container component that renders the appropriate result item
   * component based on search mode, layout, and selected tag.
   */
  import type {
    SearchResult,
    TagSearchResult,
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
    selectedTag,
    query,
    nav,
    masonryLayout = $bindable(null),
    onSelectNote,
    onSelectThread,
    onSelectTag,
  }: SearchResultsContainerProps = $props();
</script>

{#snippet noteListSnippet(result: SearchResult)}
  <NoteResultItem {result} {query} variant="list" />
{/snippet}

{#snippet noteMasonrySnippet(result: SearchResult)}
  <NoteResultItem {result} {query} variant="masonry" />
{/snippet}

{#snippet threadTagListSnippet(item: ThreadSearchResult | TagSearchResult)}
  <ThreadTagResultItem
    {item}
    mode={searchMode as 'threads' | 'tags'}
    variant="list"
  />
{/snippet}

{#snippet threadTagMasonrySnippet(item: ThreadSearchResult | TagSearchResult)}
  <ThreadTagResultItem
    {item}
    mode={searchMode as 'threads' | 'tags'}
    variant="masonry"
  />
{/snippet}

<div class="results-scroll">
  {#if searchMode === 'notes' || selectedTag}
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
      items={results as (ThreadSearchResult | TagSearchResult)[]}
      {nav}
      onSelect={(item) =>
        searchMode === 'threads'
          ? onSelectThread(item as ThreadSearchResult)
          : onSelectTag(item as TagSearchResult)}
      itemSnippet={threadTagMasonrySnippet}
    />
  {:else}
    <ListLayout
      items={results as (ThreadSearchResult | TagSearchResult)[]}
      {nav}
      onSelect={(item) =>
        searchMode === 'threads'
          ? onSelectThread(item as ThreadSearchResult)
          : onSelectTag(item as TagSearchResult)}
      itemSnippet={threadTagListSnippet}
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
