<script lang="ts">
  /**
   * Activity heatmap for a whole calendar year (January to December),
   * built from the per-day statistics. The grid is fixed upfront:
   * days in the future are shown in gray, days outside the displayed
   * year are hidden. When notes exist in other years, arrows in the
   * header allow switching the displayed year.
   */
  import type { ActivityHeatmapProps } from '#lib/interfaces/notes.ts';
  import type { DayCell } from '#lib/interfaces/ui.ts';
  import {
    formatNoteDate,
    getWeekdayName,
    localDateStr,
    locale,
    parseNoteDate,
    t,
  } from '../utils/i18n.ts';

  let { dailyStats }: ActivityHeatmapProps = $props();

  const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

  /** Aggregates daily stats per calendar date (several notes can share a date). */
  const byDate = $derived.by(() => {
    const map = new Map<string, { words: number; chars: number }>();
    for (const day of dailyStats) {
      if (!DATE_RE.test(day.date)) continue;
      const entry = map.get(day.date) ?? { words: 0, chars: 0 };
      entry.words += day.wordCount;
      entry.chars += day.characterCount;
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

  /** Calendar day with the highest aggregated word count (all time). */
  const busiestDay = $derived.by(() => {
    let best: { date: string; words: number; chars: number } | null = null;
    for (const [date, v] of byDate) {
      if (v.words > 0 && (!best || v.words > best.words)) {
        best = { date, words: v.words, chars: v.chars };
      }
    }
    return best;
  });

  /** Single note with the highest word count (all time). */
  const longestNote = $derived.by(() => {
    let best: { date: string; words: number; chars: number } | null = null;
    for (const day of dailyStats) {
      if (!DATE_RE.test(day.date)) continue;
      if (day.wordCount > 0 && (!best || day.wordCount > best.words)) {
        best = {
          date: day.date,
          words: day.wordCount,
          chars: day.characterCount,
        };
      }
    }
    return best;
  });

  /** Week columns covering the whole displayed year, Monday-aligned. */
  const columns = $derived.by(() => {
    const start = new Date(year, 0, 1);
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7)); // back to Monday
    const yearEnd = new Date(year, 11, 31);

    const cols: { label: string; days: DayCell[] }[] = [];
    let prevMonth = -1;
    for (let w = 0; ; w++) {
      const colStart = new Date(start);
      colStart.setDate(start.getDate() + w * 7);
      if (colStart.getTime() > yearEnd.getTime()) break;

      const days: DayCell[] = [];
      for (let r = 0; r < 7; r++) {
        const d = new Date(colStart);
        d.setDate(colStart.getDate() + r);
        const dateStr = localDateStr(d);
        const outside = d.getFullYear() !== year;
        const entry = byDate.get(dateStr);
        const future = d.getTime() > today.getTime();
        const words = entry?.words ?? 0;
        const level =
          outside || future || !entry
            ? 0
            : Math.min(4, Math.ceil((words / maxWords) * 4));
        days.push({
          date: dateStr,
          words,
          chars: entry?.chars ?? 0,
          level,
          future,
          outside,
        });
      }

      // Label the column with the month of its first in-year day.
      const firstInYear = days.find((day) => !day.outside);
      const month = firstInYear ? Number(firstInYear.date.slice(5, 7)) : -1;
      const label =
        firstInYear && month !== prevMonth
          ? new Intl.DateTimeFormat($locale, { month: 'short' }).format(
              parseNoteDate(firstInYear.date) ?? today,
            )
          : '';
      if (month !== -1) prevMonth = month;
      cols.push({ label, days });
    }
    return cols;
  });

  const weekdayLabels = $derived(
    [0, 1, 2, 3, 4, 5, 6].map((i) =>
      i === 0 || i === 2 || i === 4 ? getWeekdayName(i, 'short', $locale) : '',
    ),
  );

  const cellTitle = (day: DayCell) =>
    day.future || day.outside
      ? formatNoteDate(day.date, $locale)
      : $t('statistics.heatmap.day', {
          date: formatNoteDate(day.date, $locale),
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
          onclick={() => (selectedYear = year - 1)}>‹</button
        >
      {/if}
      <span class="year-label">{year}</span>
      {#if showYearNav}
        <button
          type="button"
          class="year-arrow"
          disabled={year >= maxYear}
          title={$t('statistics.heatmap.nextYear')}
          aria-label={$t('statistics.heatmap.nextYear')}
          onclick={() => (selectedYear = year + 1)}>›</button
        >
      {/if}
    </div>
  </div>
  {#if byDate.size === 0}
    <div class="empty-state">{$t('statistics.empty.activity')}</div>
  {:else}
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
              <div
                class="cell l{day.level}"
                class:future={day.future}
                class:outside={day.outside}
                title={cellTitle(day)}
              ></div>
            {/each}
          </div>
        {/each}
      </div>
    </div>
  {/if}
  {#if busiestDay || longestNote}
    <div class="heatmap-footer">
      {#if busiestDay}
        <span class="highlight">
          <strong>{$t('statistics.highlights.busiest')}:</strong>
          {$t('statistics.heatmap.day', {
            date: formatNoteDate(busiestDay.date, $locale),
            words: busiestDay.words.toLocaleString($locale),
            chars: busiestDay.chars.toLocaleString($locale),
          })}
        </span>
      {/if}
      {#if longestNote}
        <span class="highlight">
          <strong>{$t('statistics.highlights.longest')}:</strong>
          {$t('statistics.heatmap.day', {
            date: formatNoteDate(longestNote.date, $locale),
            words: longestNote.words.toLocaleString($locale),
            chars: longestNote.chars.toLocaleString($locale),
          })}
        </span>
      {/if}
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

  .cell {
    width: var(--cell);
    height: var(--cell);
    border-radius: 2px;
    flex-shrink: 0;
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

  /* Days in the future: visible but gray. */
  .future {
    background-color: var(--bg-base);
  }

  /* Days outside the displayed year (edge weeks): keep the slot, hide the cell. */
  .outside {
    visibility: hidden;
  }

  .heatmap-footer {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem 1.5rem;
    margin-top: 1rem;
    padding-top: 0.75rem;
    border-top: 1px solid var(--border);
    font-size: 0.75rem;
    color: var(--text-muted);
  }

  .highlight strong {
    color: var(--text-main);
    font-weight: 600;
    margin-right: 0.25rem;
  }

  .empty-state {
    text-align: center;
    padding: 1rem;
    color: var(--text-muted);
    font-size: 0.85rem;
    font-style: italic;
  }
</style>
