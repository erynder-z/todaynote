<script lang="ts">
  /**
   * Note search layout component.
   * Orchestrates sub-components for sidebar, input, and results.
   */

  import type {
    SearchResult,
    TagSearchResult,
    ThreadSearchResult,
  } from '#lib/interfaces/notes.ts';
  import { notesService } from '#lib/utils/notes.ts';
  import { parseUnifiedQuery } from '#lib/utils/search.ts';
  import { ListNavigator } from '../stores/listNav.svelte.ts';
  import { sessionState } from '../stores/sessionState.svelte.ts';
  import { settings } from '../stores/settings.svelte.ts';
  import { toast } from '../stores/toast.svelte.ts';
  import { t } from '../utils/i18n.ts';
  import { useShortcuts } from '../utils/shortcuts.ts';
  import ModalFooter from './ModalFooter.svelte';
  import SearchInput from './SearchInput.svelte';
  import SearchModeTabs from './SearchModeTabs.svelte';
  import SearchResultsContainer from './SearchResultsContainer.svelte';
  import SearchStatusView from './SearchStatusView.svelte';
  import TagFilterPopup from './TagFilterPopup.svelte';

  let query = $state('');
  let results = $state<
    SearchResult[] | ThreadSearchResult[] | TagSearchResult[]
  >([]);
  let isSearching = $state(false);
  let searchId = 0;
  let debounceTimer: ReturnType<typeof setTimeout> | null = null;
  let unifiedTag = $state<string | null>(null);
  let tagPopupItems = $state<TagSearchResult[]>([]);
  let resultMode = $state<'notes' | 'threads'>('notes');
  /** Highlighted tag in the popup (keyboard navigation). */
  let popupIndex = $state(0);

  /** Whether the # tag popup is currently open. */
  const popupOpen = $derived(
    settings.searchMode === 'unified' && parseUnifiedQuery(query).showTagPopup,
  );

  /** Result type used for rendering/selection: unified mode delegates to resultMode. */
  const effectiveMode = () =>
    settings.searchMode === 'unified' ? resultMode : settings.searchMode;

  const nav = new ListNavigator(
    () => results.length,
    (i) => {
      const mode = effectiveMode();
      if (mode === 'notes') {
        selectResult(results[i] as SearchResult);
      } else if (mode === 'threads') {
        selectThread(results[i] as ThreadSearchResult);
      } else if (settings.searchSelectedTag) {
        selectResult(results[i] as SearchResult);
      } else {
        selectTag(results[i] as TagSearchResult);
      }
    },
  );

  let masonryLayout: { handleKey: (e: KeyboardEvent) => boolean } | null =
    $state(null);

  useShortcuts({
    toggleNoteBrowserLayout: () => {
      const nextLayout =
        settings.notesListLayout === 'list' ? 'masonry' : 'list';
      settings.setNotesListLayout(nextLayout);
    },
    toggleFuzzy: () => {
      settings.setSearchIsFuzzy(!settings.searchIsFuzzy);
    },
    toggleSearchMode: () => {
      setSearchMode(
        settings.searchMode === 'notes'
          ? 'threads'
          : settings.searchMode === 'threads'
            ? 'tags'
            : settings.searchMode === 'tags'
              ? 'unified'
              : 'notes',
      );
    },
  });

  const setSearchMode = (mode: 'notes' | 'threads' | 'tags' | 'unified') => {
    settings.setSearchMode(mode);
    settings.setSearchSelectedTag(null);
    unifiedTag = null;
    query = '';
    results = [];
    performSearch();
  };

  /**
   * Performs the search operation based on the current query and mode.
   * Debounced via onInput to prevent excessive API calls.
   */
  const performSearch = async () => {
    const id = ++searchId;

    if (
      !query.trim() &&
      (settings.searchMode === 'notes' || settings.searchMode === 'unified') &&
      !settings.searchSelectedTag
    ) {
      results = [];
      tagPopupItems = [];
      isSearching = false;
      nav.reset();
      return;
    }

    isSearching = true;
    try {
      const { searchMode, searchIsFuzzy, searchSelectedTag } = settings;

      const parsed = searchMode === 'unified' ? parseUnifiedQuery(query) : null;

      const searchActions = {
        notes: () => notesService.searchNotes(query, searchIsFuzzy),
        threads: () => notesService.searchThreads(query, searchIsFuzzy),
        tags: () =>
          searchSelectedTag
            ? notesService.searchNotesByTag(
                searchSelectedTag,
                query,
                searchIsFuzzy,
              )
            : notesService.searchTags(query, searchIsFuzzy),
        unified: async () => {
          if (!parsed) return notesService.searchNotes(query, searchIsFuzzy);
          if (parsed.kind === 'threads')
            return notesService.searchThreads(parsed.text, searchIsFuzzy);
          if (parsed.kind === 'tagFilter') {
            tagPopupItems = await notesService.searchTags('', searchIsFuzzy);
            if (unifiedTag)
              return notesService.searchNotesByTag(
                unifiedTag,
                parsed.text,
                searchIsFuzzy,
              );
          }
          return notesService.searchNotes(parsed.text, searchIsFuzzy);
        },
      };

      const data = await searchActions[searchMode]();

      if (id === searchId) {
        results = data;
        if (parsed)
          resultMode = parsed.kind === 'threads' ? 'threads' : 'notes';
        if (!parsed?.showTagPopup) tagPopupItems = [];
        popupIndex = parsed?.showTagPopup ? 0 : -1;
      }
    } catch (error) {
      console.error('Search error:', error);
      if (id === searchId) results = [];
    } finally {
      if (id === searchId) {
        isSearching = false;
        nav.reset();
      }
    }
  };

  /**
   * Handles input changes with debouncing.
   * In unified mode, typing past the # trigger dismisses the tag popup
   * and strips the # prefix, so the popup forces a select-or-dismiss
   * choice instead of lingering in the query.
   */
  const onInput = () => {
    if (
      settings.searchMode === 'unified' &&
      query.length > 1 &&
      query.startsWith('#')
    ) {
      query = query.slice(1);
    }
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(performSearch, 200);
  };

  /**
   * Loads and opens a specific note from a search result.
   */
  const selectResult = async (result: SearchResult) => {
    if (!settings.notesFolder || !result) return;
    const path = `${settings.notesFolder}/${result.filename}`;
    const content = await notesService.readNoteContent(path);
    if (content !== null) {
      sessionState.todayNotePath = path;
      sessionState.todayNoteContent = content;
      sessionState.pendingThreadJump = null;
      sessionState.activePopup = null;
    } else {
      toast.error($t('notes.error.load'));
    }
  };

  /**
   * Aggregates and opens a thread view from a search result.
   */
  const selectThread = async (thread: ThreadSearchResult) => {
    if (!thread) return;
    const aggregation = await notesService.aggregateThread(thread.name);
    if (aggregation) {
      sessionState.aggregatedThread = aggregation;
      sessionState.activePopup = 'threadAggregation';
    } else {
      toast.error('Failed to aggregate thread');
    }
  };

  /**
   * Activates drill-down view for a specific tag.
   */
  const selectTag = (tag: TagSearchResult) => {
    if (!tag) return;
    settings.setSearchSelectedTag(tag.name);
    query = '';
    results = [];
    performSearch();
  };

  /**
   * Clears the current tag filter and returns to the full tag list.
   */
  const clearTagFilter = () => {
    settings.setSearchSelectedTag(null);
    query = '';
    results = [];
    performSearch();
  };

  /**
   * Applies a tag picked from the # popup and strips the # prefix:
   * the tag becomes a chip, the remaining text stays as the note query.
   */
  const selectTagFromPopup = (tag: TagSearchResult) => {
    unifiedTag = tag.name;
    query = parseUnifiedQuery(query).text;
    performSearch();
  };

  /**
   * Closes the # tag popup without applying a tag, removing the #
   * prefix from the query.
   */
  const closeTagPopup = () => {
    const parsed = parseUnifiedQuery(query);
    if (settings.searchMode === 'unified' && parsed.showTagPopup) {
      query = parsed.text;
      performSearch();
    }
  };

  /**
   * Handles global keydown events for list navigation.
   * While the # tag popup is open it owns the keyboard: arrows move the
   * highlight, Enter picks a tag, Escape dismisses. Printable keys fall
   * through to the input, which dismisses the popup via onInput.
   */
  const handleKeydown = (e: KeyboardEvent) => {
    if (popupOpen) {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeTagPopup();
        return;
      }
      const count = tagPopupItems.length;
      if (count > 0 && e.key === 'ArrowDown') {
        e.preventDefault();
        popupIndex = (popupIndex + 1) % count;
        return;
      }
      if (count > 0 && e.key === 'ArrowUp') {
        e.preventDefault();
        popupIndex = (popupIndex - 1 + count) % count;
        return;
      }
      if (e.key === 'Enter' && tagPopupItems[popupIndex]) {
        e.preventDefault();
        selectTagFromPopup(tagPopupItems[popupIndex]);
        return;
      }
    }
    if (results.length === 0) return;

    if (shouldHandleMasonryKey(e)) return;
    nav.handleKey(e);
  };

  /**
   * Handles masonry layout key events if applicable
   * Returns true if the event was handled, false otherwise
   */
  const shouldHandleMasonryKey = (e: KeyboardEvent) => {
    return (
      settings.notesListLayout === 'masonry' &&
      masonryLayout &&
      masonryLayout.handleKey(e)
    );
  };

  $effect(() => {
    // Re-run search if fuzzy mode changes
    if (settings.searchIsFuzzy !== undefined) performSearch();
  });

  // Initial search for non-notes modes to populate browser views
  $effect(() => {
    if (settings.searchMode !== 'notes' && query === '') {
      performSearch();
    }
  });
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class="search-container" onkeydown={handleKeydown}>
  <div class="control-center">
    <main class="main-content">
      <div class="toolbar">
        <SearchInput
          bind:query
          isFuzzy={settings.searchIsFuzzy}
          searchMode={settings.searchMode}
          selectedTag={settings.searchMode === 'unified'
            ? unifiedTag
            : settings.searchSelectedTag}
          {onInput}
          onClearTag={() => {
            if (settings.searchMode === 'unified') {
              unifiedTag = null;
              performSearch();
            } else {
              clearTagFilter();
            }
          }}
          onClearQuery={() => {
            query = '';
            performSearch();
          }}
          onToggleFuzzy={() =>
            settings.setSearchIsFuzzy(!settings.searchIsFuzzy)}
        />

        {#if popupOpen}
          <TagFilterPopup
            tags={tagPopupItems}
            activeTag={unifiedTag}
            highlighted={popupIndex}
            onNavigate={(i) => (popupIndex = i)}
            onSelect={selectTagFromPopup}
            onClose={closeTagPopup}
          />
        {/if}
      </div>

      <SearchModeTabs
        searchMode={settings.searchMode}
        selectedTag={settings.searchSelectedTag}
        onModeChange={setSearchMode}
      />

      <div class="results-area" class:loading={isSearching}>
        {#if results.length > 0}
          <SearchResultsContainer
            {results}
            searchMode={effectiveMode() as 'notes' | 'threads' | 'tags'}
            selectedTag={settings.searchMode === 'unified'
              ? unifiedTag
              : settings.searchSelectedTag}
            {query}
            {nav}
            bind:masonryLayout
            onSelectNote={selectResult}
            onSelectThread={selectThread}
            onSelectTag={selectTag}
          />
        {:else}
          <SearchStatusView
            {isSearching}
            hasResults={results.length > 0}
            {query}
            selectedTag={settings.searchMode === 'unified'
              ? unifiedTag
              : settings.searchSelectedTag}
          />
        {/if}
      </div>

      <ModalFooter
        shortcuts={[
          ...(settings.notesListLayout === 'masonry'
            ? [{ label: $t('browser.navigate'), key: '↑ ↓ ← →' }]
            : [{ label: $t('browser.navigate'), key: '↑ ↓' }]),
          { label: $t('search.footer.open'), key: '↵' },
          {
            label: $t('shortcuts.search.toggle_fuzzy'),
            action: 'toggleFuzzy',
          },
          {
            label: $t('shortcuts.action.toggle_search_mode'),
            action: 'toggleSearchMode',
          },
          {
            label: $t('shortcuts.action.toggle_note_browser_layout'),
            action: 'toggleNoteBrowserLayout',
          },
        ]}
        count={results.length}
        countLabel={$t('search.results_count', { count: results.length })}
      />
    </main>
  </div>
</div>

<style>
  .search-container {
    display: flex;
    flex-direction: column;
    width: 100%;
    height: 100%;
    background-color: var(--bg-main);
    overflow: hidden;
    box-shadow: 0 20px 50px rgba(0, 0, 0, 0.4);
    border: 1px solid var(--border);
  }

  /* WebKitGTK on Linux: shrink the 50px-blur shadow (software rendering). */
  :global(html.linux) .search-container {
    box-shadow: 0 4px 16px rgb(0 0 0 / 0.3);
  }

  .control-center {
    display: flex;
    flex-direction: column;
    flex: 1;
    overflow: hidden;
  }

  .main-content {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-height: 0;
    background-color: var(--bg-main);
    overflow: hidden;
  }

  .toolbar {
    position: relative;
    padding: 1rem 2rem 0.5rem;
    background-color: var(--bg-surface);
    display: flex;
    justify-content: center;
    align-items: center;
  }

  .results-area {
    flex: 1;
    min-height: 0;
    overflow: hidden;
    position: relative;
    display: flex;
    flex-direction: column;
  }
</style>
