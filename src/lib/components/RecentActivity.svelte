<script lang="ts">
  /**
   * Lists the most recent daily writing activity (last 7 days).
   */
  import type { RecentActivityProps } from '#lib/interfaces/notes.ts';
  import { t } from '../utils/i18n.ts';

  let { dailyStats }: RecentActivityProps = $props();

  const recentDays = $derived(dailyStats.slice(-7).reverse());
</script>

<section class="recent-activity">
  <h3>{$t('statistics.recentActivity')}</h3>
  <div class="activity-list">
    {#each recentDays as day}
      <div class="activity-item">
        <span class="activity-date">{day.date}</span>
        <span class="activity-chars"
          >{day.characterCount} {$t('statistics.chars')}</span
        >
      </div>
    {/each}
    {#if dailyStats.length === 0}
      <div class="empty-state">No activity found</div>
    {/if}
  </div>
</section>

<style>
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

  .activity-list {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }

  .activity-item {
    display: flex;
    justify-content: space-between;
    padding: 0.5rem 0.75rem;
    background-color: var(--bg-surface);
    border-radius: 0.35rem;
    font-size: 0.9rem;
    border: 1px solid transparent;
  }

  .activity-item:hover {
    border-color: var(--border);
  }

  .activity-date {
    font-family: var(--font-mono);
    color: var(--text-main);
  }

  .activity-chars {
    color: var(--text-muted);
    font-size: 0.8rem;
  }

  .empty-state {
    text-align: center;
    padding: 1rem;
    color: var(--text-muted);
    font-size: 0.85rem;
    font-style: italic;
  }
</style>
