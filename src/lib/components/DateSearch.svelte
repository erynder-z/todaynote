<script lang="ts">
  /**
   * "By date" search mode: an interactive year heatmap. Color intensity
   * encodes the words written per day, the centered dot represents the number of
   * notes.
   */
  import type { FormattedNote, NoteDateCount } from '#lib/interfaces/notes.ts';
  import type { CalendarCell, DateSearchProps } from '#lib/interfaces/ui.ts';
  import { notesService } from '#lib/utils/notes.ts';
  import { ListNavigator } from '../stores/listNav.svelte.ts';
  import { sessionState } from '../stores/sessionState.svelte.ts';
  import { settings } from '../stores/settings.svelte.ts';
  import { buildYearColumns, buildYearMonths } from '../utils/calendar.ts';
  import { dotOpacity, wordLevel } from '../utils/heatmap.ts';
  import {
    formatNoteDate,
    getWeekdayName,
    localDateStr,
    locale,
    parseNoteDate,
    t,
  } from '../utils/i18n.ts';
  import ListLayout from './ListLayout.svelte';

  let { onSelectNote, count = $bindable(0) }: DateSearchProps = $props();

  let dateCounts = $state<NoteDateCount[]>([]);
  let selectedDate = $state<string | null>(null);
  let dayNotes = $state<FormattedNote[]>([]);
  let loadingNotes = $state(false);
  let focusedDate = $state<string | null>(null);

  const statsByDate = $derived(new Map(dateCounts.map((d) => [d.date, d])));

  const today = $derived.by(() => {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    return now;
  });

  /** All years that contain notes, plus the current year. */
  const yearsWithData = $derived.by(() => {
    const years = new Set<number>([today.getFullYear()]);
    for (const d of dateCounts) years.add(Number(d.date.slice(0, 4)));
    return [...years].sort((a, b) => a - b);
  });

  let selectedYear = $state<number | null>(null);
  const year = $derived(selectedYear ?? today.getFullYear());
  const minYear = $derived(yearsWithData[0]);
  const maxYear = $derived(yearsWithData[yearsWithData.length - 1]);
  const showYearNav = $derived(yearsWithData.length > 1);

  /** Max words per day (for color scaling). */
  const maxWords = $derived(Math.max(1, ...dateCounts.map((d) => d.wordCount)));

  /** Adds the day's note stats to a plain calendar cell. */
  export const toDayCell = (day: CalendarCell) => {
    const stat =
      day.outside || day.future ? undefined : statsByDate.get(day.date);
    const count = stat?.count ?? 0;
    const words = stat?.wordCount ?? 0;
    const level = day.outside || day.future ? 0 : wordLevel(words, maxWords);
    return { ...day, count, words, level };
  };

  type SearchDayCell = ReturnType<typeof toDayCell>;

  /** Week columns covering the whole displayed year, enriched with stats. */
  const columns = $derived.by(() =>
    buildYearColumns(year, today, $locale).map((col) => ({
      label: col.label,
      days: col.days.map(toDayCell),
    })),
  );

  /** Month blocks covering the whole displayed year, enriched with stats. */
  const months = $derived.by(() =>
    buildYearMonths(year, today, $locale).map((month) => ({
      label: month.label,
      days: month.days.map(toDayCell),
    })),
  );

  const layout = $derived(settings.heatmapLayout);

  // Rows run Mon–Sun (both builders start weeks on Monday); the columns
  // layout labels every other row, including the last one (Sun), so the
  // grid's extent is clear.
  const weekdayLabels = $derived(
    [0, 1, 2, 3, 4, 5, 6].map((i) =>
      i % 2 === 0 ? getWeekdayName(i, 'short', $locale) : '',
    ),
  );

  // The months layout shows all seven narrow names above each block.
  const narrowWeekdayLabels = $derived(
    [0, 1, 2, 3, 4, 5, 6].map((i) => getWeekdayName(i, 'narrow', $locale)),
  );

  const cellTitle = (day: { date: string; count: number; words: number }) =>
    $t('search.date.cell_title', {
      date: formatNoteDate(day.date, $locale),
      count: day.count,
      words: day.words,
    });

  const nav = new ListNavigator(
    () => dayNotes.length,
    (i) => onSelectNote(dayNotes[i]),
  );

  const loadDates = async () => {
    dateCounts = await notesService.listNoteDates();
  };

  const selectDay = async (date: string) => {
    if ((statsByDate.get(date)?.count ?? 0) === 0) return;
    selectedDate = date;
    focusedDate = date;
    loadingNotes = true;
    dayNotes = await notesService.listNotesByDate(date);
    count = dayNotes.length;
    nav.reset();
    loadingNotes = false;
  };

  const clearSelection = () => {
    selectedDate = null;
    dayNotes = [];
    count = 0;
    nav.reset();
  };

  /** Moves the calendar focus by the given number of days, clamped to the displayed year. */
  const moveFocus = (days: number) => {
    let base = parseNoteDate(focusedDate ?? '') ?? today;
    if (base.getFullYear() !== year) base = new Date(year, 0, 1);
    const d = new Date(base);
    d.setDate(d.getDate() + days);
    if (d.getFullYear() !== year || d.getTime() > today.getTime()) return;
    focusedDate = localDateStr(d);
  };

  /**
   * Escape handler for the global closePopup shortcut: with a day selected,
   * Escape returns to the calendar instead of closing the popup. Returns true
   * when the key was consumed, false to let the popup close.
   */
  export function handleEscape(): boolean {
    if (!selectedDate) return false;
    clearSelection();
    return true;
  }

  /**
   * Keyboard handling delegated from the search modal while in date mode.
   * Returns true if the key event was handled.
   */
  export function handleKey(e: KeyboardEvent): boolean {
    if (selectedDate) {
      if (e.key === 'Escape') {
        e.preventDefault();
        handleEscape();
        return true;
      }
      return nav.handleKey(e);
    }
    // The columns layout lays weeks out as columns and weekdays as rows, so
    // left/right move by a week and up/down by a single day. The months
    // layout inverts this: weeks are rows and weekdays are columns within
    // each month block.
    const horizontalStep = layout === 'columns' ? 7 : 1;
    const verticalStep = layout === 'columns' ? 1 : 7;
    switch (e.key) {
      case 'ArrowLeft':
        e.preventDefault();
        moveFocus(-horizontalStep);
        return true;
      case 'ArrowRight':
        e.preventDefault();
        moveFocus(horizontalStep);
        return true;
      case 'ArrowUp':
        e.preventDefault();
        moveFocus(-verticalStep);
        return true;
      case 'ArrowDown':
        e.preventDefault();
        moveFocus(verticalStep);
        return true;
      case 'Enter': {
        const date = focusedDate ?? localDateStr(today);
        if ((statsByDate.get(date)?.count ?? 0) > 0) {
          e.preventDefault();
          selectDay(date);
          return true;
        }
        return false;
      }
    }
    return false;
  }

  // Reload the day counts when the notes folder changes or notes are modified on disk
  $effect(() => {
    settings.notesFolder;
    sessionState.notesVersion;
    loadDates();
  });

  $effect(() => {
    if (nav.index !== -1 && nav.lastInputSource === 'keyboard') {
      const selected = document.querySelector(
        '.date-search .result-item.selected',
      );
      selected?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  });

  // Keep the keyboard-focused day visible when focus moves, e.g. into another
  // month block or outside the scrollable week strip. A no-op when the cell
  // is already visible (also when set by mouse click).
  $effect(() => {
    if (!focusedDate) return;
    document
      .querySelector('.date-search .cell.focused')
      ?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  });
</script>

{#snippet noteSnippet(note: FormattedNote)}
  <div class="day-note">
    <span class="note-preview">{note.preview || note.filename}</span>
    {#if note.preview}
      <span class="note-suffix">{note.filename}</span>
    {/if}
  </div>
{/snippet}

<div class="date-search">
  {#if dateCounts.length === 0}
    <div class="status-view">
      <p class="muted">{$t('search.date.empty')}</p>
    </div>
  {:else}
    <div class="heatmap-header">
      <h3>{$t('search.tab.date')}</h3>
      <div class="year-nav">
        {#if showYearNav}
          <button
            type="button"
            class="year-arrow"
            disabled={year <= minYear}
            title={$t('statistics.heatmap.prevYear')}
            aria-label={$t('statistics.heatmap.prevYear')}
            onclick={() => (selectedYear = year - 1)}
          >
            ‹
          </button>
        {/if}
        <span class="year-label">{year}</span>
        {#if showYearNav}
          <button
            type="button"
            class="year-arrow"
            disabled={year >= maxYear}
            title={$t('statistics.heatmap.nextYear')}
            aria-label={$t('statistics.heatmap.nextYear')}
            onclick={() => (selectedYear = year + 1)}
          >
            ›
          </button>
        {/if}
      </div>
    </div>
    {#snippet dayCell(day: SearchDayCell)}
      <button
        type="button"
        class="cell l{day.level}"
        class:future={day.future}
        class:outside={day.outside}
        class:selected={day.date === selectedDate}
        class:focused={day.date === focusedDate}
        disabled={day.outside || day.future || day.count === 0}
        title={cellTitle(day)}
        onclick={() => selectDay(day.date)}
      >
        {#if day.count > 0}
          <span class="multi-dot" style="opacity: {dotOpacity(day.count)}"
          ></span>
        {/if}
      </button>
    {/snippet}

    {#if layout === 'columns'}
      <div class="heatmap-body">
        <div class="weekday-labels">
          <span class="spacer"></span>
          {#each weekdayLabels as label}
            <span>{label}</span>
          {/each}
        </div>
        <div class="heatmap-grid">
          {#each columns as column}
            <div class="column">
              <span class="month-label">{column.label}</span>
              {#each column.days as day}
                {@render dayCell(day)}
              {/each}
            </div>
          {/each}
        </div>
      </div>
    {:else}
      <div class="months-grid">
        {#each months as month}
          <div class="month-block">
            <span class="month-name">{month.label}</span>
            <div class="month-weekdays">
              {#each narrowWeekdayLabels as label}
                <span>{label}</span>
              {/each}
            </div>
            <div class="month-days">
              {#each month.days as day}
                {@render dayCell(day)}
              {/each}
            </div>
          </div>
        {/each}
      </div>
    {/if}
    <div class="heatmap-legend">
      <span class="legend-cell l2"><span class="multi-dot"></span></span>
      {$t('statistics.heatmap.legend')}
    </div>

    {#if selectedDate}
      <div class="day-notes">
        <h4>{formatNoteDate(selectedDate, $locale)}</h4>
        {#if loadingNotes}
          <div class="status-view">
            <div class="spinner"></div>
            <p>{$t('search.searching')}</p>
          </div>
        {:else if dayNotes.length === 0}
          <div class="status-view">
            <p class="muted">{$t('search.date.no_notes')}</p>
          </div>
        {:else}
          <ListLayout
            items={dayNotes}
            {nav}
            onSelect={onSelectNote}
            itemSnippet={noteSnippet}
          />
        {/if}
      </div>
    {/if}
  {/if}
</div>

<style>
  .date-search {
    height: 100%;
    overflow-y: auto;
    padding: 1rem 2rem 1.5rem;
    display: flex;
    flex-direction: column;
    gap: 1rem;
    --cell: 0.85rem;
    --gap: 3px;
  }

  .status-view {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 2rem;
    gap: 0.75rem;
    color: var(--text-muted);
  }

  .muted {
    font-style: italic;
  }

  .spinner {
    width: 24px;
    height: 24px;
    border: 2px solid var(--border);
    border-top-color: var(--accent);
    border-radius: 50%;
    animation: spin 0.8s linear infinite;
  }

  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }

  .heatmap-header {
    display: flex;
    align-items: center;
    gap: 1rem;
    border-bottom: 1px solid var(--border);
    padding-bottom: 0.5rem;
  }

  h3 {
    margin: 0;
    font-size: 0.9rem;
    font-weight: 700;
    color: var(--text-main);
    text-transform: uppercase;
    letter-spacing: 0.05rem;
  }

  .year-nav {
    margin-left: auto;
    display: flex;
    align-items: center;
    gap: 0.4rem;
  }

  .year-label {
    font-size: 0.8rem;
    font-weight: 700;
    color: var(--text-main);
    min-width: 2.5rem;
    text-align: center;
    font-variant-numeric: tabular-nums;
  }

  .year-arrow {
    background: none;
    border: 1px solid var(--border);
    color: var(--text-muted);
    border-radius: 0.25rem;
    width: 1.4rem;
    height: 1.4rem;
    padding: 0;
    line-height: 1;
    font-size: 0.8rem;
    cursor: pointer;
  }

  .year-arrow:hover:not(:disabled) {
    color: var(--accent);
    border-color: var(--accent);
  }

  .year-arrow:disabled {
    opacity: 0.4;
    cursor: default;
  }

  .heatmap-body {
    display: flex;
    gap: 0.5rem;
    overflow-x: auto;
    padding-bottom: 0.25rem;
    container-type: inline-size;
  }

  .weekday-labels {
    display: flex;
    flex-direction: column;
    gap: var(--gap);
    font-size: 0.6rem;
    color: var(--text-muted);
    /* Fixed width so the fluid cell size below can subtract it exactly. */
    width: 2.5rem;
    flex-shrink: 0;
    /* Auto margins center the labels+grid group; unlike justify-content: center
       they collapse to 0 on overflow so the left edge stays scrollable. */
    margin-left: auto;
  }

  .weekday-labels .spacer {
    height: calc(0.8rem + var(--gap));
  }

  .weekday-labels span:not(.spacer) {
    display: flex;
    align-items: center;
    height: var(--cell);
    white-space: nowrap;
  }

  .heatmap-grid {
    display: flex;
    gap: var(--gap);
    margin-right: auto;
  }

  /* Fluid cell size: the container width minus the weekday labels column and
     its gap (3rem), divided into 54 slots (the maximum number of week columns
     a year can span), minus one cell gap. Everything in the heatmap derives
     from --cell, so cells, month labels and weekday rows scale together.
     Clamped so narrow windows scroll instead of shrinking cells into
     illegibility; the leftover space in shorter years stays centered.
     Browsers without container query units keep the fixed fallback. */
  @supports (width: 1cqw) {
    .weekday-labels,
    .heatmap-grid {
      --cell: clamp(0.7rem, calc((100cqw - 3rem) / 54 - var(--gap)), 1.5rem);
    }
  }

  .column {
    display: flex;
    flex-direction: column;
    gap: var(--gap);
  }

  .month-label {
    width: var(--cell);
    height: 0.8rem;
    font-size: 0.6rem;
    color: var(--text-muted);
    white-space: nowrap;
  }

  .months-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(8.5rem, 1fr));
    gap: 1rem;
  }

  .month-block {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.35rem;
  }

  .month-name {
    font-size: 0.7rem;
    font-weight: 700;
    color: var(--text-main);
  }

  .month-weekdays,
  .month-days {
    display: grid;
    grid-template-columns: repeat(7, var(--cell));
    gap: var(--gap);
  }

  .month-weekdays {
    font-size: 0.55rem;
    color: var(--text-muted);
  }

  .month-weekdays span {
    display: flex;
    align-items: center;
    justify-content: center;
    height: 0.7rem;
  }

  .cell {
    width: var(--cell);
    height: var(--cell);
    border-radius: 2px;
    flex-shrink: 0;
    border: none;
    padding: 0;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .multi-dot {
    width: 30%;
    height: 30%;
    border-radius: 50%;
    background-color: var(--text-main);
    box-shadow: 0 0 0 1px color-mix(in srgb, var(--bg-base) 70%, transparent);
    pointer-events: none;
  }

  .heatmap-legend {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    font-size: 0.7rem;
    color: var(--text-muted);
  }

  .legend-cell {
    width: var(--cell);
    height: var(--cell);
    border-radius: 2px;
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .cell:disabled {
    cursor: default;
  }

  .l0 {
    background-color: color-mix(in srgb, var(--text-main), transparent 92%);
  }

  .l1 {
    background-color: color-mix(in srgb, var(--accent), transparent 70%);
  }

  .l2 {
    background-color: color-mix(in srgb, var(--accent), transparent 45%);
  }

  .l3 {
    background-color: color-mix(in srgb, var(--accent), transparent 20%);
  }

  .l4 {
    background-color: var(--accent);
  }

  .future {
    background-color: rgb(0 0 0 / 0.2);
  }

  .outside {
    visibility: hidden;
  }

  .cell.focused {
    outline: 2px solid var(--text-main);
    outline-offset: 1px;
  }

  .cell.selected {
    outline: 2px solid var(--accent);
    outline-offset: 1px;
  }

  .day-notes {
    border-top: 1px solid var(--border);
    padding-top: 0.75rem;
  }

  .day-notes h4 {
    margin: 0 0 0.5rem;
    font-size: 0.85rem;
    font-weight: 700;
    color: var(--text-main);
    text-transform: uppercase;
    letter-spacing: 0.05rem;
  }

  .day-note {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 1rem;
    width: 100%;
  }

  .note-preview {
    font-size: 0.85rem;
    color: var(--text-main);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    min-width: 0;
  }

  .note-suffix {
    font-size: 0.75rem;
    color: var(--text-muted);
    font-variant-numeric: tabular-nums;
    flex-shrink: 0;
  }
</style>
