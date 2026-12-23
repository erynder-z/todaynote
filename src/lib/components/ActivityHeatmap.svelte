<script lang="ts">
  /**
   * Activity heatmap for a whole calendar year (January to December),
   * built from the per-day statistics.
   */
  import type { ActivityHeatmapProps } from '#lib/interfaces/notes.ts';
  import type { CalendarCell, DayCell } from '#lib/interfaces/ui.ts';
  import { settings } from '#lib/stores/settings.svelte.ts';
  import { buildYearColumns, buildYearMonths } from '../utils/calendar.ts';
  import { dotOpacity, wordLevel } from '../utils/heatmap.ts';
  import { formatNoteDate, getWeekdayName, locale, t } from '../utils/i18n.ts';

  let { dailyStats }: ActivityHeatmapProps = $props();

  const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

  /** Aggregates daily stats per calendar date (several notes can share a date). */
  const byDate = $derived.by(() => {
    const map = new Map<
      string,
      { words: number; chars: number; notes: number }
    >();
    for (const day of dailyStats) {
      if (!DATE_RE.test(day.date)) continue;
      const entry = map.get(day.date) ?? { words: 0, chars: 0, notes: 0 };
      entry.words += day.wordCount;
      entry.chars += day.characterCount;
      entry.notes += 1;
      map.set(day.date, entry);
    }
    return map;
  });

  const today = $derived.by(() => {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    return now;
  });

  /** All years that contain notes, plus the current year. */
  const yearsWithData = $derived.by(() => {
    const years = new Set<number>([today.getFullYear()]);
    for (const date of byDate.keys()) years.add(Number(date.slice(0, 4)));
    return [...years].sort((a, b) => a - b);
  });

  let selectedYear = $state<number | null>(null);
  const year = $derived(selectedYear ?? today.getFullYear());
  const minYear = $derived(yearsWithData[0]);
  const maxYear = $derived(yearsWithData[yearsWithData.length - 1]);
  const showYearNav = $derived(yearsWithData.length > 1);

  /** Max words per day within the displayed year (for color scaling). */
  const maxWords = $derived.by(() => {
    let max = 1;
    for (const [date, v] of byDate) {
      if (Number(date.slice(0, 4)) === year && v.words > max) max = v.words;
    }
    return max;
  });

  /** Enriches a plain calendar cell with the day's aggregated stats. */
  const toDayCell = (day: CalendarCell): DayCell => {
    const entry = byDate.get(day.date);
    const words = entry?.words ?? 0;
    const level =
      day.outside || day.future || !entry ? 0 : wordLevel(words, maxWords);
    return {
      date: day.date,
      words,
      chars: entry?.chars ?? 0,
      notes: entry?.notes ?? 0,
      level,
      future: day.future,
      outside: day.outside,
    };
  };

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

  const cellTitle = (day: DayCell) =>
    day.future || day.outside
      ? formatNoteDate(day.date, $locale)
      : $t('statistics.heatmap.day', {
          date: formatNoteDate(day.date, $locale),
          notes: day.notes,
          words: day.words,
          chars: day.chars,
        });
</script>

<section class="heatmap-section">
  <div class="heatmap-header">
    <h3>{$t('statistics.activity')}</h3>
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
  {#if byDate.size === 0}
    <div class="empty-state">{$t('statistics.empty.activity')}</div>
  {:else}
    {#snippet dayCell(day: DayCell)}
      <div
        class="cell l{day.level}"
        class:future={day.future}
        class:outside={day.outside}
        title={cellTitle(day)}
      >
        {#if day.notes > 0}
          <span class="multi-dot" style="opacity: {dotOpacity(day.notes)}"
          ></span>
        {/if}
      </div>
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
  {/if}
</section>

<style>
  .heatmap-section {
    --cell: 0.65rem;
    --gap: 3px;
    background-color: var(--bg-surface);
    padding: 1.5rem;
    border-radius: 1rem;
    border: 1px solid var(--border);
  }

  .heatmap-header {
    display: flex;
    align-items: center;
    gap: 1rem;
    border-bottom: 1px solid var(--border);
    padding-bottom: 0.5rem;
    margin-bottom: 1rem;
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
  }

  .weekday-labels {
    display: flex;
    flex-direction: column;
    gap: var(--gap);
    font-size: 0.6rem;
    color: var(--text-muted);
    margin-left: auto;
  }

  .weekday-labels .spacer {
    height: calc(0.8rem + var(--gap));
  }

  .weekday-labels span:not(.spacer) {
    display: flex;
    align-items: center;
    height: var(--cell);
  }

  .heatmap-grid {
    display: flex;
    gap: var(--gap);
    margin-right: auto;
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
    grid-template-columns: repeat(auto-fill, minmax(7.5rem, 1fr));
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
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .multi-dot {
    width: 3px;
    height: 3px;
    border-radius: 50%;
    background-color: var(--text-main);
    box-shadow: 0 0 0 1px color-mix(in srgb, var(--bg-base) 70%, transparent);
    pointer-events: none;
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

  .heatmap-legend {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    margin-top: 0.75rem;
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

  .empty-state {
    text-align: center;
    padding: 1rem;
    color: var(--text-muted);
    font-size: 0.85rem;
    font-style: italic;
  }
</style>
