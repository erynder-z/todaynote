<script lang="ts">
  /**
   * Bar chart of the per-weekday word distribution. Shows the word
   * count on top of each bar, highlights the busiest weekday and
   * reports each day's share of the total in the tooltip.
   */
  import type { WeekdayChartProps } from '#lib/interfaces/notes.ts';
  import { getWeekdayName, locale, t } from '../utils/i18n.ts';

  let { distribution }: WeekdayChartProps = $props();

  const maxValue = $derived(Math.max(...distribution, 1));
  const total = $derived(distribution.reduce((sum, value) => sum + value, 0));
  const maxIndex = $derived(distribution.indexOf(Math.max(...distribution)));
</script>

<div class="distribution-section">
  <h3>{$t('statistics.weeklyDistribution')}</h3>
  <div class="bar-chart">
    {#each distribution as value, i}
      {@const percent = total > 0 ? Math.round((value / total) * 100) : 0}
      <div class="bar-col">
        <span class="bar-value"
          >{value > 0 ? value.toLocaleString($locale) : ''}</span
        >
        <div class="bar-area">
          <div
            class="bar"
            class:max={value > 0 && i === maxIndex}
            style="height: {(value / maxValue) * 100}%"
            title={$t('statistics.weekday.share', {
              day: getWeekdayName(i, 'long', $locale),
              words: value,
              percent,
            })}
          ></div>
        </div>
        <span class="bar-label">{getWeekdayName(i, 'short', $locale)}</span>
      </div>
    {/each}
  </div>
</div>

<style>
  .distribution-section {
    background-color: var(--bg-surface);
    padding: 1.5rem;
    border-radius: 1rem;
    border: 1px solid var(--border);
  }

  h3 {
    margin: 0 0 1rem 0;
    font-size: 0.9rem;
    font-weight: 700;
    color: var(--text-main);
    border-bottom: 1px solid var(--border);
    padding-bottom: 0.5rem;
    text-transform: uppercase;
    letter-spacing: 0.05rem;
  }

  .bar-chart {
    display: flex;
    height: 12rem;
    gap: 0.5rem;
  }

  .bar-col {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    height: 100%;
    gap: 0.25rem;
  }

  .bar-value {
    height: 0.9rem;
    font-size: 0.65rem;
    color: var(--text-muted);
    font-variant-numeric: tabular-nums;
  }

  .bar-area {
    flex: 1;
    width: 100%;
    display: flex;
    align-items: flex-end;
    justify-content: center;
  }

  .bar {
    width: 100%;
    max-width: 2.5rem;
    background-color: var(--accent);
    border-radius: 0.25rem 0.25rem 0 0;
    transition:
      height 0.3s ease,
      opacity 0.2s ease;
    opacity: 0.45;
  }

  .bar.max {
    opacity: 1;
  }

  .bar:hover {
    opacity: 1;
  }

  .bar-label {
    font-size: 0.7rem;
    color: var(--text-muted);
    font-weight: 600;
  }
</style>
