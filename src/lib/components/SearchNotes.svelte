<script lang="ts">
  /**
   * Note search layout component.
   * Orchestrates sub-components for sidebar, input, and results.
   */

  import type {
    FormattedNote,
    SearchResult,
    ThreadSearchResult,
  } from '#lib/interfaces/notes.ts';
  import type { ShortcutHint } from '#lib/interfaces/ui.ts';
  import { openNoteByFilename } from '#lib/utils/noteOpener.ts';
  import { notesService } from '#lib/utils/notes.ts';
  import { createSearchKeyboardHandler } from '#lib/utils/searchKeyboard.ts';
  import { inputManager } from '../stores/input.svelte.ts';
  import { SearchController } from '../stores/searchController.svelte.ts';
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

  /** Search state, mode dispatch, tag popup, and result navigation. */
  const search = new SearchController({
    onSelectNote: (result) => selectResult(result),
    onSelectThread: (thread) => selectThread(thread),
  });

  /** Whether the # tag popup is currently open. */
  const popupOpen = $derived(search.tagPopup.isOpen);

  /** Tab to highlight: a "/" query in general mode counts as threads mode. */
  const activeTabMode = $derived<SearchMode>(search.activeTabMode);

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
      search.setSearchMode(
        order[(order.indexOf(activeTabMode) + 1) % order.length],
      );
    },
  });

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
   * Keyboard routing for the search container. While the # tag popup is open
   * it owns the keyboard; date mode delegates to the calendar; otherwise
   * masonry layout gets first chance, then the list navigator.
   */
  const { handleKeydown } = createSearchKeyboardHandler({
    getPopupOpen: () => popupOpen,
    getTagPopupItems: () => search.tagPopup.items,
    getPopupIndex: () => search.tagPopup.index,
    setPopupIndex: (i) => (search.tagPopup.index = i),
    getResultsLength: () => search.results.length,
    getSearchMode: () => settings.searchMode,
    getNotesListLayout: () => settings.notesListLayout,
    getMasonryLayout: () => masonryLayout,
    getDateSearch: () => dateSearch,
    getNav: () => search.nav,
    onCloseTagPopup: () => search.tagPopup.close(),
    onSelectTagFromPopup: (tag) => search.tagPopup.selectTag(tag),
  });

  $effect(() => {
    // Re-run search if fuzzy mode changes
    if (settings.searchIsFuzzy !== undefined) search.performSearch();
  });

  // Initial search for non-notes modes to populate browser views
  $effect(() => {
    if (settings.searchMode === 'threads' && search.query === '') {
      search.performSearch();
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
            bind:query={search.query}
            isFuzzy={settings.searchIsFuzzy}
            searchMode={settings.searchMode}
            selectedTags={search.generalTags}
            onInput={() => search.onInput()}
            onRemoveTag={(tag) => search.removeTag(tag)}
            onClearQuery={() => search.clearQuery()}
            onToggleFuzzy={() =>
              settings.setSearchIsFuzzy(!settings.searchIsFuzzy)}
          />
        {/if}

        {#if popupOpen}
          <TagFilterPopup
            tags={search.tagPopup.items}
            activeTags={search.generalTags}
            highlighted={search.tagPopup.index}
            onNavigate={(i) => (search.tagPopup.index = i)}
            onSelect={(tag) => search.tagPopup.selectTag(tag)}
            onClose={() => search.tagPopup.close()}
          />
        {/if}
      </div>

      <SearchModeTabs
        searchMode={activeTabMode}
        onModeChange={(mode) => search.setSearchMode(mode)}
      />

      <div class="results-area" class:loading={search.isSearching}>
        {#if settings.searchMode === 'date'}
          <DateSearch
            bind:this={dateSearch}
            onSelectNote={(note: FormattedNote) =>
              openNoteByFilename(note.filename)}
            bind:count={dateResultCount}
          />
        {:else if search.results.length > 0}
          <SearchResultsContainer
            results={search.results}
            searchMode={search.effectiveMode}
            selectedTags={search.generalTags}
            query={search.query}
            nav={search.nav}
            bind:masonryLayout
            onSelectNote={selectResult}
            onSelectThread={selectThread}
          />
        {:else}
          <SearchStatusView
            isSearching={search.isSearching}
            hasResults={search.results.length > 0}
            query={search.query}
            selectedTags={search.generalTags}
          />
        {/if}
      </div>

      <ModalFooter
        shortcuts={footerShortcuts}
        count={settings.searchMode === 'date'
          ? dateResultCount
          : search.results.length}
        countLabel={$t('search.results_count', {
          count:
            settings.searchMode === 'date'
              ? dateResultCount
              : search.results.length,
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
