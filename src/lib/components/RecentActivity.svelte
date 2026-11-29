<script lang="ts">
  /**
   * Bar list of the last 7 days of writing activity, with a
   * week-over-week trend chip comparing against the previous week.
   */
  import type { RecentActivityProps } from '#lib/interfaces/notes.ts';
  import { formatNoteDate, localDateStr, locale, t } from '../utils/i18n.ts';

  let { dailyStats, trendPercent }: RecentActivityProps = $props();

  const DAYS = 7;
  const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

  /** Last DAYS calendar days (oldest first) with their aggregated word/char counts. */
  const rows = $derived.by(() => {
    const byDate = new Map<string, { words: number; chars: number }>();
    for (const day of dailyStats) {
      if (!DATE_RE.test(day.date)) continue;
      const entry = byDate.get(day.date) ?? { words: 0, chars: 0 };
      entry.words += day.wordCount;
      entry.chars += day.characterCount;
      byDate.set(day.date, entry);
    }
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const out: { date: string; words: number; chars: number }[] = [];
    for (let i = DAYS - 1; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const dateStr = localDateStr(d);
      const entry = byDate.get(dateStr);
      out.push({
        date: dateStr,
        words: entry?.words ?? 0,
        chars: entry?.chars ?? 0,
      });
    }
    return out;
  });

  const maxWords = $derived(Math.max(1, ...rows.map((row) => row.words)));
  const hasActivity = $derived(rows.some((row) => row.words > 0));
</script>

<section class="recent-activity">
  <div class="activity-header">
    <h3>{$t('statistics.recentActivity')}</h3>
    <span class="subtitle">{$t('statistics.recent.days', { count: DAYS })}</span
    >
    {#if trendPercent !== null}
      <span
        class="trend"
        class:up={trendPercent > 0}
        class:down={trendPercent < 0}
      >
        {trendPercent > 0
          ? $t('statistics.trend.up', { percent: trendPercent })
          : $t('statistics.trend.down', { percent: trendPercent })}
      </span>
    {/if}
  </div>
  <div class="activity-list">
    {#each rows as day}
      <div class="activity-item">
        <span class="activity-date">{formatNoteDate(day.date, $locale)}</span>
        <span class="activity-track">
          <span
            class="activity-bar"
            style="width: {(day.words / maxWords) * 100}%"
          ></span>
        </span>
        <span
          class="activity-words"
          title={$t('statistics.heatmap.day', {
            date: formatNoteDate(day.date, $locale),
            words: day.words,
            chars: day.chars,
          })}
        >
          {day.words > 0 ? day.words.toLocaleString($locale) : '0'}
        </span>
      </div>
    {/each}
    {#if !hasActivity}
      <div class="empty-state">{$t('statistics.empty.activity')}</div>
    {/if}
  </div>
</section>

<style>
  .recent-activity {
    background-color: var(--bg-surface);
    padding: 1.5rem;
    border-radius: 1rem;
    border: 1px solid var(--border);
  }

  .activity-header {
    display: flex;
    align-items: center;
    gap: 0.75rem;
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

  .subtitle {
    font-size: 0.75rem;
    color: var(--text-muted);
  }

  .trend {
    margin-left: auto;
    font-size: 0.7rem;
    font-weight: 600;
    padding: 0.15rem 0.5rem;
    border-radius: 1rem;
    color: var(--text-muted);
    background-color: var(--bg-base);
    font-variant-numeric: tabular-nums;
  }

  .trend.up {
    color: var(--success);
    background-color: color-mix(in srgb, var(--success), transparent 85%);
  }

  .trend.down {
    color: var(--error);
    background-color: color-mix(in srgb, var(--error), transparent 85%);
  }

  .activity-list {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }

  .activity-item {
    display: grid;
    grid-template-columns: 3.5rem 1fr 3rem;
    align-items: center;
    gap: 0.75rem;
    padding: 0.35rem 0.75rem;
    background-color: var(--bg-base);
    border-radius: 0.35rem;
    font-size: 0.9rem;
    border: 1px solid transparent;
  }

  .activity-item:hover {
    border-color: var(--border);
  }

  .activity-date {
    color: var(--text-main);
    font-size: 0.8rem;
    white-space: nowrap;
  }

  .activity-track {
    height: 0.45rem;
    background-color: var(--bg-surface);
    border-radius: 0.25rem;
    overflow: hidden;
  }

  .activity-bar {
    display: block;
    height: 100%;
    background-color: var(--accent);
    opacity: 0.8;
    border-radius: 0.25rem;
    transition: width 0.3s ease;
  }

  .activity-words {
    color: var(--text-muted);
    font-size: 0.75rem;
    text-align: right;
    font-variant-numeric: tabular-nums;
  }

  .empty-state {
    text-align: center;
    padding: 1rem;
    color: var(--text-muted);
    font-size: 0.85rem;
    font-style: italic;
  }
</style>
