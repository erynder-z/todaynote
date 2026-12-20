<script lang="ts">
  /**
   * Note search layout component.
   * Orchestrates sub-components for sidebar, input, and results.
   */

  import type {
    FormattedNote,
    SearchResult,
    TagSearchResult,
    ThreadSearchResult,
  } from '#lib/interfaces/notes.ts';
  import type { ShortcutHint } from '#lib/interfaces/ui.ts';
  import { notesService } from '#lib/utils/notes.ts';
  import { parseGeneralQuery } from '#lib/utils/search.ts';
  import { inputManager } from '../stores/input.svelte.ts';
  import { ListNavigator } from '../stores/listNav.svelte.ts';
  import { sessionState } from '../stores/sessionState.svelte.ts';
  import { settings } from '../stores/settings.svelte.ts';
  import { toast } from '../stores/toast.svelte.ts';
  import type { SearchMode } from '../types/other.ts';
  import { t } from '../utils/i18n.ts';
  import { useShortcuts } from '../utils/shortcuts.ts';
  import DateSearch from './DateSearch.svelte';
  import ModalFooter from './ModalFooter.svelte';
  import SearchInput from './SearchInput.svelte';
  import SearchModeTabs from './SearchModeTabs.svelte';
  import SearchResultsContainer from './SearchResultsContainer.svelte';
  import SearchStatusView from './SearchStatusView.svelte';
  import TagFilterPopup from './TagFilterPopup.svelte';

  let query = $state('');
  let results = $state<SearchResult[] | ThreadSearchResult[]>([]);
  let isSearching = $state(false);
  let searchId = 0;
  let debounceTimer: ReturnType<typeof setTimeout> | null = null;
  let generalTags = $state<string[]>([]);
  let tagPopupItems = $state<TagSearchResult[]>([]);
  let resultMode = $state<'notes' | 'threads'>('notes');
  /** Highlighted tag in the popup (keyboard navigation). */
  let popupIndex = $state(0);

  /** Whether the # tag popup is currently open. */
  const popupOpen = $derived(
    settings.searchMode === 'general' && parseGeneralQuery(query).showTagPopup,
  );

  /** Result type used for rendering/selection: "general" mode delegates to resultMode. */
  const effectiveMode = (): 'notes' | 'threads' =>
    settings.searchMode === 'threads' ||
    (settings.searchMode === 'general' && resultMode === 'threads')
      ? 'threads'
      : 'notes';

  /** Tab to highlight: a "/" query in general mode counts as threads mode. */
  const activeTabMode = $derived<SearchMode>(
    settings.searchMode !== 'general'
      ? settings.searchMode
      : parseGeneralQuery(query).kind === 'threads'
        ? 'threads'
        : 'general',
  );

  /**
   * Footer shortcut hints. Date mode renders a calendar (all four arrows
   * navigate it) and has no list/masonry layouts, so the layout toggle
   * hint is omitted there.
   */
  const footerShortcuts = $derived.by((): ShortcutHint[] => {
    const hints: ShortcutHint[] = [
      {
        label: $t('browser.navigate'),
        key:
          settings.searchMode === 'date' ||
          settings.notesListLayout === 'masonry'
            ? '↑ ↓ ← →'
            : '↑ ↓',
      },
      { label: $t('search.footer.open'), key: '↵' },
      { label: $t('shortcuts.search.toggle_fuzzy'), action: 'toggleFuzzy' },
      {
        label: $t('shortcuts.action.toggle_search_mode'),
        action: 'toggleSearchMode',
      },
    ];
    if (settings.searchMode !== 'date') {
      hints.push({
        label: $t('shortcuts.action.toggle_note_browser_layout'),
        action: 'toggleNoteBrowserLayout',
      });
    }
    return hints;
  });

  const nav = new ListNavigator(
    () => results.length,
    (i) => {
      if (effectiveMode() === 'threads') {
        selectThread(results[i] as ThreadSearchResult);
      } else {
        selectResult(results[i] as SearchResult);
      }
    },
  );

  let masonryLayout: { handleKey: (e: KeyboardEvent) => boolean } | null =
    $state(null);
  let dateSearch: {
    handleKey: (e: KeyboardEvent) => boolean;
    handleEscape: () => boolean;
  } | null = $state(null);
  let containerEl: HTMLDivElement | null = $state(null);
  let dateResultCount = $state(0);

  useShortcuts({
    toggleNoteBrowserLayout: () => {
      // Date mode renders a calendar, not a note list: no layout to toggle.
      if (settings.searchMode === 'date') return;
      const nextLayout =
        settings.notesListLayout === 'list' ? 'masonry' : 'list';
      settings.setNotesListLayout(nextLayout);
    },
    toggleFuzzy: () => {
      settings.setSearchIsFuzzy(!settings.searchIsFuzzy);
    },
    toggleSearchMode: () => {
      const order: SearchMode[] = ['general', 'threads', 'date'];
      setSearchMode(order[(order.indexOf(activeTabMode) + 1) % order.length]);
    },
  });

  const setSearchMode = (mode: SearchMode) => {
    // Clicking the already-active tab must not wipe a "/" thread query
    if (mode === activeTabMode) return;
    settings.setSearchMode(mode);
    generalTags = [];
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
      settings.searchMode === 'date' ||
      (!query.trim() &&
        settings.searchMode === 'general' &&
        generalTags.length === 0)
    ) {
      results = [];
      tagPopupItems = [];
      isSearching = false;
      nav.reset();
      return;
    }

    isSearching = true;
    try {
      const { searchMode, searchIsFuzzy } = settings;

      const parsed = searchMode === 'general' ? parseGeneralQuery(query) : null;

      const searchActions: Record<
        SearchMode,
        () => Promise<SearchResult[] | ThreadSearchResult[]>
      > = {
        threads: () => notesService.searchThreads(query, searchIsFuzzy),
        // Date mode renders its own view and never uses `results`
        date: async () => [],
        general: async () => {
          if (!parsed) return notesService.searchNotes(query, searchIsFuzzy);
          if (parsed.kind === 'threads')
            return notesService.searchThreads(parsed.text, searchIsFuzzy);
          if (parsed.kind === 'tagFilter')
            tagPopupItems = await notesService.searchTags('', searchIsFuzzy);
          if (generalTags.length > 0)
            return notesService.searchNotesByTags(
              generalTags,
              parsed.text,
              searchIsFuzzy,
            );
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
   * In "general" mode, typing past the # trigger dismisses the tag popup
   * and strips the # prefix, so the popup forces a select-or-dismiss
   */
  const onInput = () => {
    if (
      settings.searchMode === 'general' &&
      query.length > 1 &&
      query.startsWith('#')
    ) {
      query = query.slice(1);
    }
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(performSearch, 200);
  };

  /**
   * Opens the note with the given filename and makes it the active note.
   */
  const openNoteByFilename = async (filename: string) => {
    if (!settings.notesFolder) return;
    const path = `${settings.notesFolder}/${filename}`;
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
   * Loads and opens a specific note from a search result.
   */
  const selectResult = async (result: SearchResult) => {
    if (!result) return;
    await openNoteByFilename(result.filename);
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
   * Toggles a tag picked from the # popup: adds it to the active tag
   * chips, or removes it when it was already selected. The # prefix is
   * stripped from the query, closing the popup.
   */
  const selectTagFromPopup = (tag: TagSearchResult) => {
    generalTags = generalTags.includes(tag.name)
      ? generalTags.filter((t) => t !== tag.name)
      : [...generalTags, tag.name];
    query = parseGeneralQuery(query).text;
    performSearch();
  };

  /**
   * Closes the # tag popup without applying a tag, removing the #
   * prefix from the query.
   */
  const closeTagPopup = () => {
    const parsed = parseGeneralQuery(query);
    if (settings.searchMode === 'general' && parsed.showTagPopup) {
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
    // Date mode owns its own keyboard handling (calendar + day list)
    if (settings.searchMode === 'date') {
      dateSearch?.handleKey(e);
      return;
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
    if (settings.searchMode === 'threads' && query === '') {
      performSearch();
    }
  });

  /**
   * Keeps keyboard focus inside the container so its onkeydown fires.
   */
  $effect(() => {
    if (!containerEl) return;
    if (settings.searchMode === 'date') {
      containerEl.focus();
    } else {
      (containerEl.querySelector('input') as HTMLElement | null)?.focus();
    }
  });

  /**
   * While in date mode, route Escape through the date view first: with a day
   * selected it returns to the calendar instead of closing the popup.
   * Scoped shortcuts are checked before global ones such as the modal's
   * closePopup, and returning false falls through to them.
   */
  $effect(() => {
    if (settings.searchMode !== 'date') return;
    const unregister = inputManager.registerScopedActions('dateSearch', {
      closePopup: () => dateSearch?.handleEscape() ?? false,
    });
    inputManager.activateScope('dateSearch');
    return () => {
      unregister();
      inputManager.deactivateScope('dateSearch');
    };
  });
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
  class="search-container"
  tabindex="-1"
  bind:this={containerEl}
  onkeydown={handleKeydown}
>
  <div class="control-center">
    <main class="main-content">
      <div class="toolbar">
        {#if settings.searchMode === 'date'}
          <p class="date-hint">{$t('search.date.hint')}</p>
        {:else}
          <SearchInput
            bind:query
            isFuzzy={settings.searchIsFuzzy}
            searchMode={settings.searchMode}
            selectedTags={generalTags}
            {onInput}
            onRemoveTag={(tag) => {
              generalTags = generalTags.filter((t) => t !== tag);
              performSearch();
            }}
            onClearQuery={() => {
              query = '';
              performSearch();
            }}
            onToggleFuzzy={() =>
              settings.setSearchIsFuzzy(!settings.searchIsFuzzy)}
          />
        {/if}

        {#if popupOpen}
          <TagFilterPopup
            tags={tagPopupItems}
            activeTags={generalTags}
            highlighted={popupIndex}
            onNavigate={(i) => (popupIndex = i)}
            onSelect={selectTagFromPopup}
            onClose={closeTagPopup}
          />
        {/if}
      </div>

      <SearchModeTabs searchMode={activeTabMode} onModeChange={setSearchMode} />

      <div class="results-area" class:loading={isSearching}>
        {#if settings.searchMode === 'date'}
          <DateSearch
            bind:this={dateSearch}
            onSelectNote={(note: FormattedNote) =>
              openNoteByFilename(note.filename)}
            bind:count={dateResultCount}
          />
        {:else if results.length > 0}
          <SearchResultsContainer
            {results}
            searchMode={effectiveMode()}
            selectedTags={generalTags}
            {query}
            {nav}
            bind:masonryLayout
            onSelectNote={selectResult}
            onSelectThread={selectThread}
          />
        {:else}
          <SearchStatusView
            {isSearching}
            hasResults={results.length > 0}
            {query}
            selectedTags={generalTags}
          />
        {/if}
      </div>

      <ModalFooter
        shortcuts={footerShortcuts}
        count={settings.searchMode === 'date'
          ? dateResultCount
          : results.length}
        countLabel={$t('search.results_count', {
          count:
            settings.searchMode === 'date' ? dateResultCount : results.length,
        })}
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

  .search-container:focus {
    outline: none;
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

  .date-hint {
    margin: 0;
    padding: 0.75rem 0;
    color: var(--text-muted);
    font-size: 0.95rem;
    font-style: italic;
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
