<script lang="ts">
  /**
   * Hero card showing the current and best note-taking streak.
   */
  import type { StreakCardProps } from '#lib/interfaces/notes.ts';
  import { t } from '../utils/i18n.ts';

  let { currentStreak, bestStreak }: StreakCardProps = $props();
</script>

<div class="streak-card">
  <div class="streak-info">
    <span class="streak-value">{currentStreak}</span>
    <span class="streak-label">{$t('statistics.currentStreak')}</span>
  </div>
  <div class="streak-best">
    {$t('statistics.bestStreak')}: <strong>{bestStreak}</strong>
  </div>
</div>

<style>
  .streak-card {
    background: linear-gradient(
      135deg,
      var(--accent),
      color-mix(in srgb, var(--accent), black 20%)
    );
    color: white;
    padding: 1.5rem;
    border-radius: 1rem;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    position: relative;
    overflow: hidden;
  }

  .streak-info {
    display: flex;
    flex-direction: column;
    align-items: center;
    line-height: 1;
  }

  .streak-value {
    font-size: 3rem;
    font-weight: 900;
  }

  .streak-label {
    font-size: 0.8rem;
    text-transform: uppercase;
    letter-spacing: 0.1rem;
    opacity: 0.9;
    margin-top: 0.5rem;
  }

  .streak-best {
    margin-top: 1rem;
    font-size: 0.8rem;
    background: rgba(0, 0, 0, 0.2);
    padding: 0.25rem 0.75rem;
    border-radius: 1rem;
  }
</style>
