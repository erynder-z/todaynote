<script lang="ts">
  /**
   * Bar chart of the per-weekday word distribution.
   */
  import type { WeekdayChartProps } from '#lib/interfaces/notes.ts';
  import { getWeekdayName, locale, t } from '../utils/i18n.ts';

  let { distribution }: WeekdayChartProps = $props();

  const maxValue = $derived(Math.max(...distribution, 1));
</script>

<div class="distribution-section">
  <h3>{$t('statistics.weeklyDistribution')}</h3>
  <div class="bar-chart">
    {#each distribution as value, i}
      <div class="bar-wrapper">
        <div
          class="bar"
          style="height: {(value / maxValue) * 100}%"
          title="{value} words"
        ></div>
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
    height: 10rem;
    padding-top: 1rem;
    gap: 0.5rem;
  }

  .bar-wrapper {
    flex: 1;
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    align-items: center;
    height: 100%;
    gap: 0.5rem;
  }

  .bar {
    width: 100%;
    max-width: 2.5rem;
    background-color: var(--accent);
    border-radius: 0.25rem 0.25rem 0 0;
    transition:
      height 0.3s ease,
      opacity 0.2s ease;
    opacity: 0.7;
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
