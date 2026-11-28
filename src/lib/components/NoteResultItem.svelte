<script lang="ts">
  /**
   * A single note search result, rendered as a row (list layout) or a
   * card (masonry layout). The matched excerpt is highlighted.
   */
  import type { NoteResultItemProps } from '#lib/interfaces/ui.ts';
  import { settings } from '../stores/settings.svelte.ts';
  import { locale } from '../utils/i18n.ts';
  import { notesService } from '../utils/notes.ts';
  import { highlight } from '../utils/searchHighlight.ts';

  let { result, query, variant }: NoteResultItemProps = $props();

  const formattedDate = $derived(
    notesService.formatNoteDateFromMetadata(
      result.created,
      result.filename,
      $locale,
      settings.dateFormatStyle,
    ),
  );
</script>

{#if variant === 'list'}
  <div class="list-note-item">
    <div class="result-meta">
      <span class="date">{formattedDate}</span>
      <span class="ln">L{result.lineNumber + 1}</span>
    </div>
    <div class="result-content">
      <p class="excerpt">
        {@html highlight(result.excerpt, result.indices, query)}
      </p>
    </div>
  </div>
{:else}
  <div class="masonry-note-item">
    <div class="card-header">
      <span class="note-name">{formattedDate}</span>
      <span class="ln">L{result.lineNumber + 1}</span>
    </div>
    <div class="card-content">
      <p class="excerpt">
        {@html highlight(result.excerpt, result.indices, query)}
      </p>
    </div>
  </div>
{/if}

<style>
  .list-note-item {
    display: flex;
    flex-direction: column;
    padding: 0.75rem 1rem;
    width: 100%;
  }

  .masonry-note-item {
    padding: 1rem;
    width: 100%;
  }

  .result-meta {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 0.25rem;
  }

  .date {
    font-weight: 600;
    font-size: 0.8rem;
    color: var(--accent);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    min-width: 0;
  }

  .ln {
    font-size: 0.7rem;
    color: var(--text-muted);
    font-family: var(--font-mono);
  }

  .excerpt {
    font-size: 0.9rem;
    color: var(--text-main);
    margin: 0;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    line-height: 1.4;
  }

  .card-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 0.5rem;
  }

  .note-name {
    font-size: 0.85rem;
    font-weight: 700;
    color: var(--accent);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    min-width: 0;
  }

  :global(.excerpt mark.exact) {
    background-color: var(--accent);
    color: var(--accent-text);
    padding: 0 2px;
    border-radius: 2px;
    font-weight: 600;
  }

  :global(.excerpt mark.fuzzy) {
    background-color: color-mix(in srgb, var(--accent), transparent 70%);
    color: var(--text-main);
    padding: 0 2px;
    border-radius: 2px;
    border-bottom: 2px solid var(--accent);
  }
</style>
