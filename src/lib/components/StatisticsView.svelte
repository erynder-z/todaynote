<script lang="ts">
  /**
   * Statistics dashboard. Fetches app-wide statistics from the backend
   * and composes them from section components (streak card, insights,
   * metric grid, weekday chart, ranked lists, recent activity).
   */
  import { invoke } from '@tauri-apps/api/core';
  import { onMount } from 'svelte';
  import type { AppStatistics } from '#lib/interfaces/notes.ts';
  import { t } from '../utils/i18n.ts';
  import InsightsCard from './InsightsCard.svelte';
  import RankedList from './RankedList.svelte';
  import RecentActivity from './RecentActivity.svelte';
  import StatCard from './StatCard.svelte';
  import StreakCard from './StreakCard.svelte';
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

  const averageChars = $derived(
    stats && stats.totalNotes > 0
      ? Math.round(stats.totalCharacters / stats.totalNotes)
      : 0,
  );
</script>

<div class="statistics-container">
  {#if loading}
    <div class="loading">{$t('notes.loading')}</div>
  {:else if error}
    <div class="error">{error}</div>
  {:else if stats}
    <div class="hero-stats">
      <StreakCard
        currentStreak={stats.currentStreak}
        bestStreak={stats.bestStreak}
      />
      <InsightsCard insights={stats.insights} />
    </div>
    <div class="stats-grid">
      <StatCard value={stats.totalNotes} label={$t('statistics.totalNotes')} />
      <StatCard value={stats.totalTags} label={$t('statistics.totalTags')} />
      <StatCard
        value={stats.totalThreads}
        label={$t('statistics.totalThreads')}
      />
      <StatCard
        value={stats.totalCharacters.toLocaleString()}
        label={$t('statistics.totalCharacters')}
      />
      <StatCard
        value={stats.totalWords.toLocaleString()}
        label={$t('statistics.totalWords')}
      />
      <StatCard
        value={averageChars}
        label={$t('statistics.averageCharacters')}
      />
    </div>

    <WeekdayChart distribution={stats.weekdayDistribution} />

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
      <RecentActivity dailyStats={stats.dailyStats} />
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
    grid-template-columns: repeat(auto-fill, minmax(10rem, 1fr));
    gap: 1rem;
  }

  .sections {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 2rem;
  }

  @media (max-width: 1024px) {
    .sections {
      grid-template-columns: 1fr;
    }
  }
</style>
