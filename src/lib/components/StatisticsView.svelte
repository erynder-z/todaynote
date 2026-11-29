<script lang="ts">
  /**
   * Statistics dashboard. Fetches app-wide statistics from the backend
   * and composes them from section components (journal card, insights,
   * metric grid, activity heatmap, weekday chart, ranked lists,
   * recent activity). Derived metrics (days with actual writing,
   * averages, reading time, best week, week-over-week trend) are
   * computed here from dailyStats.
   */
  import { invoke } from '@tauri-apps/api/core';
  import { onMount } from 'svelte';
  import type { AppStatistics } from '#lib/interfaces/notes.ts';
  import {
    formatNoteDate,
    localDateStr,
    locale,
    parseNoteDate,
    t,
  } from '../utils/i18n.ts';
  import ActivityHeatmap from './ActivityHeatmap.svelte';
  import InsightsCard from './InsightsCard.svelte';
  import JournalCard from './JournalCard.svelte';
  import RankedList from './RankedList.svelte';
  import RecentActivity from './RecentActivity.svelte';
  import StatCard from './StatCard.svelte';
  import WeekdayChart from './WeekdayChart.svelte';

  let stats = $state<AppStatistics | null>(null);
  let loading = $state(true);
  let error = $state<string | null>(null);

  onMount(async () => {
    try {
      stats = await invoke<AppStatistics>('get_statistics');
    } catch (e) {
      error = String(e);
    } finally {
      loading = false;
    }
  });

  const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

  /** Aggregated word/character counts per calendar date. */
  const dailyByDate = $derived.by(() => {
    const map = new Map<string, { words: number; chars: number }>();
    for (const day of stats?.dailyStats ?? []) {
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

  /** 'YYYY-MM-DD' for the day `offsetDays` before today. */
  const dateStrAt = (offsetDays: number) => {
    const d = new Date(today);
    d.setDate(today.getDate() - offsetDays);
    return localDateStr(d);
  };

  /** Words written on the day `offsetDays` before today. */
  const wordsOn = (offsetDays: number) =>
    dailyByDate.get(dateStrAt(offsetDays))?.words ?? 0;

  // A note file exists for every day the app was opened, so a day only
  // counts as active when it actually contains words.
  const activeDays = $derived(
    [...dailyByDate.values()].filter((v) => v.words > 0).length,
  );
  const sortedDates = $derived([...dailyByDate.keys()].sort());
  const firstDate = $derived(sortedDates.length > 0 ? sortedDates[0] : null);
  const activeLast30 = $derived.by(() => {
    let count = 0;
    for (let i = 0; i < 30; i++) {
      if (wordsOn(i) > 0) count++;
    }
    return count;
  });
  /** Highest word total of any 7 consecutive days. */
  const bestWeekWords = $derived.by(() => {
    const first = firstDate ? parseNoteDate(firstDate) : null;
    if (!first) return 0;
    const totalDays =
      Math.floor((today.getTime() - first.getTime()) / 86_400_000) + 1;
    let best = 0;
    let sum = 0;
    for (let i = 0; i < totalDays; i++) {
      sum += wordsOn(totalDays - 1 - i);
      if (i >= 7) sum -= wordsOn(totalDays - 1 - (i - 7));
      if (i >= 6) best = Math.max(best, sum);
    }
    return best;
  });
  const totalDailyWords = $derived(
    [...dailyByDate.values()].reduce((sum, v) => sum + v.words, 0),
  );
  const averageChars = $derived(
    stats && stats.totalNotes > 0
      ? Math.round(stats.totalCharacters / stats.totalNotes)
      : 0,
  );
  const averageWords = $derived(
    stats && stats.totalNotes > 0
      ? Math.round(stats.totalWords / stats.totalNotes)
      : 0,
  );
  const avgWordsPerActiveDay = $derived(
    activeDays > 0 ? Math.round(totalDailyWords / activeDays) : 0,
  );
  const readingMinutes = $derived(
    stats && stats.totalWords > 0
      ? Math.max(1, Math.round(stats.totalWords / 200))
      : 0,
  );

  /** Last 7 days (oldest first) with word counts, for the activity strip. */
  const weekActivity = $derived.by(() => {
    const out: { date: string; words: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      out.push({ date: dateStrAt(i), words: wordsOn(i) });
    }
    return out;
  });

  // Streak insights don't fit a daily-note app (a note exists for every
  // day the app was opened), so they are hidden in this view.
  const visibleInsights = $derived(
    (stats?.insights ?? []).filter(
      (insight) => !insight.key.startsWith('statistics.insight.streak.'),
    ),
  );

  /** Word-count change of the last 7 days vs. the 7 days before that. */
  const trendPercent = $derived.by(() => {
    let last = 0;
    let prev = 0;
    for (let i = 0; i < 7; i++) last += wordsOn(i);
    for (let i = 7; i < 14; i++) prev += wordsOn(i);
    if (prev === 0) return null;
    return Math.round(((last - prev) / prev) * 100);
  });
</script>

<div class="statistics-container">
  {#if loading}
    <div class="loading">{$t('notes.loading')}</div>
  {:else if error}
    <div class="error">{error}</div>
  {:else if stats}
    <div class="hero-stats">
      <JournalCard
        {activeDays}
        {firstDate}
        {weekActivity}
        {activeLast30}
        {bestWeekWords}
      />
      <InsightsCard insights={visibleInsights} />
    </div>
    <div class="stats-grid">
      <StatCard
        value={stats.totalNotes}
        label={$t('statistics.totalNotes')}
        hint={firstDate
          ? $t('statistics.journalSince', {
              date: formatNoteDate(firstDate, $locale),
            })
          : undefined}
      />
      <StatCard
        value={stats.totalWords.toLocaleString($locale)}
        label={$t('statistics.totalWords')}
        hint={$t('statistics.avgWordsPerDay', { count: avgWordsPerActiveDay })}
      />
      <StatCard
        value={stats.totalCharacters.toLocaleString($locale)}
        label={$t('statistics.totalCharacters')}
        hint={$t('statistics.avgCharsPerNote', { count: averageChars })}
      />
      <StatCard
        value={averageWords.toLocaleString($locale)}
        label={$t('statistics.averageWords')}
        hint={readingMinutes > 0
          ? $t('statistics.readingTime', { minutes: readingMinutes })
          : undefined}
      />
      <StatCard value={stats.totalTags} label={$t('statistics.totalTags')} />
      <StatCard
        value={stats.totalThreads}
        label={$t('statistics.totalThreads')}
      />
    </div>

    <ActivityHeatmap dailyStats={stats.dailyStats} />

    <div class="charts-row">
      <WeekdayChart distribution={stats.weekdayDistribution} />
      <RecentActivity dailyStats={stats.dailyStats} {trendPercent} />
    </div>

    <div class="sections">
      <RankedList
        variant="tags"
        title={$t('statistics.topTags')}
        items={stats.topTags}
      />
      <RankedList
        variant="threads"
        title={$t('statistics.topThreads')}
        items={stats.topThreads}
      />
    </div>
  {/if}
</div>

<style>
  .statistics-container {
    padding: 1.5rem;
    color: var(--text-main);
    display: flex;
    flex-direction: column;
    gap: 2rem;
  }

  .hero-stats {
    display: grid;
    grid-template-columns: 1fr 1.5fr;
    gap: 1.5rem;
  }

  @media (max-width: 768px) {
    .hero-stats {
      grid-template-columns: 1fr;
    }
  }

  .loading,
  .error {
    text-align: center;
    padding: 2rem;
    color: var(--text-muted);
  }

  .error {
    color: var(--error);
  }

  .stats-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(9rem, 1fr));
    gap: 1rem;
  }

  .charts-row,
  .sections {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 2rem;
  }

  @media (max-width: 1024px) {
    .charts-row,
    .sections {
      grid-template-columns: 1fr;
    }
  }
</style>
