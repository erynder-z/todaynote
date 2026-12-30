<script lang="ts">
  /**
   * Component for displaying aggregated content (threads) from multiple notes.
   */
  import { onDestroy } from 'svelte';
  import { sessionState, settings, t } from '#lib';
  import type { ThreadAggregationItem } from '#lib/interfaces/notes.ts';
  import { AggregationNavigator } from '#lib/utils/aggregationNavigator.svelte.ts';
  import { renderItem } from '#lib/utils/aggregationRenderer.ts';
  import { locale, noteDateKey } from '#lib/utils/i18n.ts';
  import {
    handleContainerClick,
    handleContainerKeydown,
  } from '#lib/utils/internalLinks.ts';
  import { notesService } from '#lib/utils/notes.ts';
  import { useShortcuts } from '#lib/utils/shortcuts.ts';
  import { aggregationItemPlugin } from '../plugins/aggregationItemPlugin.ts';
  import { linkOpenerPlugin } from '../plugins/linkOpenerPlugin.ts';
  import AggregationTimeline from './AggregationTimeline.svelte';
  import MilkdownEditor from './MilkdownEditor.svelte';

  let aggregation = $derived(sessionState.aggregatedThread);

  const editorPlugins = $derived([linkOpenerPlugin, ...aggregationItemPlugin]);

  const dateKey = (item: ThreadAggregationItem) =>
    noteDateKey(item.created, item.filename);

  // Newest first, matching the ordering used elsewhere in the app.
  let sortedItems = $derived.by(() => {
    if (!aggregation) return [];
    return [...aggregation.items].sort((a, b) =>
      dateKey(b).localeCompare(dateKey(a)),
    );
  });

  const formatItemDate = (item: ThreadAggregationItem) =>
    notesService.formatNoteDateFromMetadata(
      item.created,
      item.filename,
      $locale,
      settings.dateFormatStyle,
    );

  /**
   * Header summary: entry count plus the covered date range.
   */
  let summary = $derived.by(() => {
    if (sortedItems.length === 0) return null;

    const count = sortedItems.length;
    const countLabel = $t(
      count === 1
        ? 'search.thread_count_single'
        : 'search.thread_count_multiple',
      { count },
    );

    const newest = sortedItems[0];
    const oldest = sortedItems[sortedItems.length - 1];
    const rangeLabel =
      dateKey(newest) === dateKey(oldest)
        ? formatItemDate(newest)
        : $t('thread.aggregation.range', {
            from: formatItemDate(oldest),
            to: formatItemDate(newest),
          });

    return { countLabel, rangeLabel };
  });

  let combinedContent = $derived.by(() => {
    if (sortedItems.length === 0) return '';
    return sortedItems
      .map((item) => renderItem(item, formatItemDate))
      .join('\n\n');
  });

  let editorWrapper: HTMLElement | null = $state(null);

  const aggregationNavigator = new AggregationNavigator({
    getEditorWrapper: () => editorWrapper,
    getItemCount: () => sortedItems.length,
  });

  // Reset the active timeline point whenever the aggregated content changes.
  $effect(() => {
    void combinedContent;
    aggregationNavigator.reset();
  });

  onDestroy(() => aggregationNavigator.destroy());

  // Keyboard navigation for the timeline; the key bindings come from the
  // configured shortcuts (aggregationPrevEntry/aggregationNextEntry).
  useShortcuts({
    aggregationPrevEntry: () => aggregationNavigator.stepTimeline(-1),
    aggregationNextEntry: () => aggregationNavigator.stepTimeline(1),
  });

</script>

<!-- svelte-ignore a11y_click_events_have_key_events -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
  class="aggregation-container"
  onclickcapture={handleContainerClick}
  onkeydowncapture={handleContainerKeydown}
>
  {#if aggregation && aggregation.items.length > 0}
    {#if summary}
      <div class="aggregation-header">
        <span class="count">{summary.countLabel}</span>
        <span class="range">{summary.rangeLabel}</span>
      </div>
    {/if}
    <AggregationTimeline
      items={sortedItems}
      activeIndex={aggregationNavigator.activeIndex}
      onSelect={aggregationNavigator.scrollToItem}
    />
    <div
      class="editor-wrapper"
      bind:this={editorWrapper}
      onscroll={aggregationNavigator.handleEditorScroll}
    >
      <MilkdownEditor
        content={combinedContent}
        readonly
        plugins={editorPlugins}
      />
    </div>
  {:else}
    <div class="empty-state">
      <p class="muted">{$t('thread.aggregation.empty')}</p>
    </div>
  {/if}
</div>

<style>
  .aggregation-container {
    padding: 0 1rem;
    height: 100%;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }

  .aggregation-header {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 1rem;
    padding: 0.25rem 0.25rem 0.75rem;
    margin-bottom: 0.75rem;
    border-bottom: 1px solid var(--border);
    font-size: 0.85rem;
    flex-shrink: 0;
  }

  .aggregation-header .count {
    font-weight: 600;
    color: var(--text-main);
  }

  .aggregation-header .range {
    color: var(--text-muted);
  }

  .editor-wrapper {
    flex: 1;
    overflow-y: auto;
    padding-bottom: 1.5rem;
  }

  /* Override default Milkdown min-height and padding for the aggregation view */
  .editor-wrapper :global(.milkdown) {
    min-height: auto !important;
    height: 100%;
  }

  .editor-wrapper :global(.milkdown .editor) {
    padding-bottom: 2rem;
  }

  /* Styling for aggregation list items */
  .editor-wrapper :global(.milkdown .aggregation-list-item) {
    margin-top: 1.5rem;
    margin-bottom: 1.5rem;
    border-left: 0.25rem solid
      color-mix(in srgb, var(--accent), transparent 80%);
    padding: 0 1rem;
  }

  .editor-wrapper :global(.milkdown .aggregation-list-item:first-child) {
    margin-top: 0;
  }

  .editor-wrapper :global(.milkdown .aggregation-list-item h2:first-child) {
    display: flex;
    justify-content: flex-end;
    align-items: center;
  }

  .editor-wrapper :global(.milkdown .aggregation-list-item h2 a) {
    background: color-mix(in srgb, var(--accent), transparent 90%);
    border: 1px solid color-mix(in srgb, var(--accent), transparent 80%);
    color: var(--accent);
    padding: 0.3rem 0.75rem;
    border-radius: 0.5rem;
    font-size: 0.9rem;
    font-weight: 600;
    text-decoration: none;
    transition:
      background-color 0.15s cubic-bezier(0.2, 0, 0, 1),
      border-color 0.15s cubic-bezier(0.2, 0, 0, 1),
      color 0.15s cubic-bezier(0.2, 0, 0, 1);
  }

  .editor-wrapper :global(.milkdown .aggregation-list-item h2 a:hover) {
    background: var(--accent);
    color: var(--accent-text);
    border-color: var(--accent);
  }

  .editor-wrapper
    :global(.milkdown .aggregation-list-item > :not(h2):first-child) {
    margin-top: 0.5rem;
  }

  /* Differentiate the horizontal rule separators */
  .editor-wrapper :global(.milkdown hr) {
    margin: 2rem 0;
    border-top: 1px dashed var(--border);
  }

  .empty-state {
    display: flex;
    justify-content: center;
    align-items: center;
    flex: 1;
    color: var(--text-muted);
    font-style: italic;
  }

  .muted {
    opacity: 0.7;
  }
</style>
