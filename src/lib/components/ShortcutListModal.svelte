<script lang="ts">
  /**
   * Modal that displays all available keyboard shortcuts, grouped by
   * context (global, tags, search, thread options, text formatting).
   * Each row is rendered by ShortcutItem.
   */
  import { t } from '#lib';
  import { settings } from '#lib/stores/settings.svelte.ts';
  import type { ShortcutAction } from '#lib/types/input.ts';
  import ShortcutItem from './ShortcutItem.svelte';

  // Global shortcuts (exclude context-specific ones)
  const globalActions: ShortcutAction[] = [
    'toggleSearch',
    'toggleFindInNote',
    'toggleNoteBrowser',
    'toggleSettings',
    'toggleStatistics',
    'toggleNoteMetadata',
    'togglePinnedThreads',
    'toggleSidebar',
    'manageTags',
    'deleteNote',
    'createNote',
    'closePopup',
    'focusLastLine',
    'jumpByNumber',
    'navigateYesterday',
    'navigateLastAvailable',
    'navigateToday',
    'toggleThreadOptionsMode',
    'addImage',
    'addImageFromUrl',
  ];

  const globalItems = $derived(
    globalActions.map((action) => {
      const shortcut = settings.shortcuts[action];
      return {
        shortcut,
        description: shortcut?.description
          ? $t(
              `shortcuts.action.${shortcut.description.toLowerCase().replace(/\s+/g, '_')}`,
            )
          : (shortcut?.key ?? ''),
      };
    }),
  );

  const aggregationItems = $derived([
    {
      description: $t('shortcuts.aggregation.prev_entry'),
      shortcut: settings.shortcuts.aggregationPrevEntry,
    },
    {
      description: $t('shortcuts.aggregation.next_entry'),
      shortcut: settings.shortcuts.aggregationNextEntry,
    },
  ]);

  const searchItems = $derived([
    {
      description: $t('shortcuts.search.toggle_fuzzy'),
      shortcut: settings.shortcuts.toggleFuzzy,
    },
    {
      description: $t('shortcuts.search.toggle_mode'),
      shortcut: settings.shortcuts.toggleSearchMode,
    },
  ]);

  const threadItems = $derived([
    {
      description: $t('shortcuts.thread.delete'),
      shortcut: settings.shortcuts.threadOptionRemove,
    },
    {
      description: $t('shortcuts.thread.linked'),
      shortcut: settings.shortcuts.threadOptionLinked,
    },
    {
      description: $t('shortcuts.thread.copy'),
      shortcut: settings.shortcuts.threadOptionCopy,
    },
    {
      description: $t('shortcuts.thread.pin'),
      shortcut: settings.shortcuts.threadOptionPin,
    },
    {
      description: $t('shortcuts.thread.unpin'),
      shortcut: settings.shortcuts.unpinThread,
    },
  ]);

  const formattingItems = $derived([
    {
      description: $t('shortcuts.editor_formatting.bold'),
      shortcut: settings.shortcuts.toggleBold,
    },
    {
      description: $t('shortcuts.editor_formatting.italic'),
      shortcut: settings.shortcuts.toggleItalic,
    },
    {
      description: $t('shortcuts.editor_formatting.strikethrough'),
      shortcut: settings.shortcuts.toggleStrikethrough,
    },
    {
      description: $t('shortcuts.editor_formatting.code'),
      shortcut: settings.shortcuts.toggleCode,
    },
    {
      description: $t('shortcuts.editor_formatting.blockquote'),
      shortcut: settings.shortcuts.toggleBlockquote,
    },
    {
      description: $t('shortcuts.editor_formatting.link'),
      shortcut: settings.shortcuts.toggleLink,
    },
    {
      description: $t('shortcuts.editor_formatting.copy'),
      shortcut: settings.shortcuts.copySelection,
    },
  ]);
</script>

<div class="shortcut-list">
  <div class="shortcut-grid">
    {#each globalItems as item}
      <ShortcutItem description={item.description} shortcut={item.shortcut} />
    {/each}
  </div>

  <div class="tag-shortcuts">
    <h3>{$t('shortcuts.tags.description')}</h3>
    <ShortcutItem
      description={$t('shortcuts.tags.toggle')}
      shortcut={{ key: '1-9, A-Z', primary: true, secondary: true }}
    />
  </div>

  <div class="aggregation-shortcuts">
    <h3>{$t('shortcuts.aggregation.description')}</h3>
    {#each aggregationItems as item (item.description)}
      <ShortcutItem description={item.description} shortcut={item.shortcut} />
    {/each}
  </div>

  <div class="search-shortcuts">
    <h3>{$t('shortcuts.search.description')}</h3>
    {#each searchItems as item (item.description)}
      <ShortcutItem
        description={item.description}
        shortcut={item.shortcut}
        uppercase
      />
    {/each}
  </div>

  <div class="thread-option-shortcuts">
    <h3>{$t('shortcuts.thread.description')}</h3>
    {#each threadItems as item (item.description)}
      <ShortcutItem
        description={item.description}
        shortcut={item.shortcut}
        uppercase
      />
    {/each}
  </div>

  <div class="text-formatting-shortcuts">
    <h3>{$t('shortcuts.editor_formatting.description')}</h3>
    {#each formattingItems as item (item.description)}
      <ShortcutItem
        description={item.description}
        shortcut={item.shortcut}
        uppercase
      />
    {/each}
  </div>
</div>

<style>
  .shortcut-list {
    display: flex;
    flex-direction: column;
    gap: 2rem;
    padding: 2rem;
    color: var(--text-main);
  }

  .shortcut-grid {
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }

  .tag-shortcuts h3,
  .aggregation-shortcuts h3,
  .search-shortcuts h3,
  .thread-option-shortcuts h3,
  .text-formatting-shortcuts h3 {
    margin: 0 0 0.5rem 0;
    font-size: 1.1rem;
    color: var(--accent);
  }
</style>
