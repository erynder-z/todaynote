<script lang="ts">
  /**
   * Card listing the generated insight sentences for the statistics view.
   */
  import type {
    InsightResponse,
    InsightsCardProps,
  } from '#lib/interfaces/notes.ts';
  import { getWeekdayName, locale, t } from '../utils/i18n.ts';

  let { insights }: InsightsCardProps = $props();

  const formatInsight = (insight: InsightResponse) => {
    const params: Record<string, string | number> = { ...insight.params };
    if (params.day_index !== undefined) {
      params.day = getWeekdayName(Number(params.day_index), 'long', $locale);
    }
    return $t(insight.key, params);
  };
</script>

<div class="insights-card">
  <h3>{$t('statistics.insights')}</h3>
  <ul class="insights-list">
    {#each insights as insight}
      <li>{formatInsight(insight)}</li>
    {/each}
    {#if insights.length === 0}
      <li>{$t('statistics.insights.empty')}</li>
    {/if}
  </ul>
</div>

<style>
  .insights-card {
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

  .insights-list {
    list-style: none;
    padding: 0;
    margin: 0;
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
  }

  .insights-list li {
    font-size: 0.95rem;
    line-height: 1.4;
    padding-left: 1.5rem;
    position: relative;
    color: var(--text-main);
  }

  .insights-list li::before {
    content: '✦';
    position: absolute;
    left: 0;
    color: var(--accent);
  }
</style>
