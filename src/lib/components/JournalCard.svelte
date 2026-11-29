<script lang="ts">
  /**
   * Hero card for the statistics view: how many days actually contain
   * writing (a note file can exist for every day the app was opened),
   * since when the journal has been kept, a 7-day activity strip,
   * recent consistency and the best week so far.
   */
  import type { JournalCardProps } from '#lib/interfaces/notes.ts';
  import {
    formatNoteDate,
    getWeekdayName,
    locale,
    parseNoteDate,
    t,
  } from '../utils/i18n.ts';

  let {
    activeDays,
    firstDate,
    weekActivity,
    activeLast30,
    bestWeekWords,
  }: JournalCardProps = $props();

  const weekdayIndex = (dateStr: string) => {
    const date = parseNoteDate(dateStr);
    return date ? (date.getDay() + 6) % 7 : 0;
  };
</script>

<div class="journal-card">
  <div class="journal-info">
    <span class="journal-value">{activeDays}</span>
    <span class="journal-label">{$t('statistics.journalDays')}</span>
    {#if firstDate}
      <span class="journal-since"
        >{$t('statistics.journalSince', {
          date: formatNoteDate(firstDate, $locale),
        })}</span
      >
    {/if}
  </div>
  <div class="week-strip">
    {#each weekActivity as day}
      <div class="day">
        <span
          class="dot"
          class:active={day.words > 0}
          title={day.words > 0
            ? $t('statistics.week.day', {
                date: formatNoteDate(day.date, $locale),
                words: day.words,
              })
            : $t('statistics.week.dayNone', {
                date: formatNoteDate(day.date, $locale),
              })}
        ></span>
        <span class="day-label"
          >{getWeekdayName(weekdayIndex(day.date), 'narrow', $locale)}</span
        >
      </div>
    {/each}
  </div>
  <div class="journal-mini">
    <span class="mini-chip"
      >{$t('statistics.last30', { active: activeLast30, total: 30 })}</span
    >
    <span class="mini-chip"
      >{$t('statistics.bestWeek', {
        words: bestWeekWords.toLocaleString($locale),
      })}</span
    >
  </div>
</div>

<style>
  .journal-card {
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

  .journal-info {
    display: flex;
    flex-direction: column;
    align-items: center;
    line-height: 1;
  }

  .journal-value {
    font-size: 3rem;
    font-weight: 900;
  }

  .journal-label {
    font-size: 0.8rem;
    text-transform: uppercase;
    letter-spacing: 0.1rem;
    opacity: 0.9;
    margin-top: 0.5rem;
  }

  .journal-since {
    font-size: 0.75rem;
    opacity: 0.85;
    margin-top: 0.4rem;
  }

  .week-strip {
    display: flex;
    gap: 0.5rem;
    margin-top: 1.25rem;
  }

  .day {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.25rem;
  }

  .dot {
    width: 0.65rem;
    height: 0.65rem;
    border-radius: 50%;
    background: rgba(0, 0, 0, 0.25);
    transition: background 0.2s ease;
  }

  .dot.active {
    background: white;
    box-shadow: 0 0 6px rgba(255, 255, 255, 0.6);
  }

  .day-label {
    font-size: 0.55rem;
    text-transform: uppercase;
    opacity: 0.8;
  }

  .journal-mini {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0.5rem;
    margin-top: 1rem;
  }

  .mini-chip {
    font-size: 0.75rem;
    background: rgba(0, 0, 0, 0.2);
    padding: 0.25rem 0.75rem;
    border-radius: 1rem;
  }
</style>
