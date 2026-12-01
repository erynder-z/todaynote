<script lang="ts">
  /**
   * Horizontal timeline of aggregation entries: one clickable point per
   * entry, positioned proportionally to its date (oldest left, newest
   * right).
   */
  import { settings, t } from '#lib';
  import type { ThreadAggregationItem } from '#lib/interfaces/notes.ts';
  import type {
    AggregationTimelineProps,
    DisplayPoint,
    TimelinePoint,
  } from '#lib/interfaces/ui.ts';
  import {
    formatNoteDate,
    locale,
    noteDateKey,
    parseNoteDate,
  } from '#lib/utils/i18n.ts';
  import { notesService } from '#lib/utils/notes.ts';
  import TimelineIcon from './TimelineIcon.svelte';

  let { items, activeIndex, onSelect }: AggregationTimelineProps = $props();

  // Last entry chosen by clicking a stacked point.
  let lastClickedIndex = $state<number | null>(null);

  $effect(() => {
    void items;
    lastClickedIndex = null;
  });

  /** Content kinds in priority order; the first match becomes the icon. */
  const KIND_PRIORITY = ['image', 'code', 'task', 'list', 'quote', 'table'];

  /** Detects content kinds in a markdown string via simple heuristics. */
  const detectKinds = (content: string): string[] => {
    const kinds: string[] = [];
    if (/!\[[^\]]*\]\(/.test(content)) kinds.push('image');
    if (/```/.test(content) || /`[^`\n]+`/.test(content)) kinds.push('code');
    if (/^\s*[-*+]\s+\[[ xX]\]/m.test(content)) kinds.push('task');
    else if (/^\s*(?:[-*+]|\d+[.)])\s+\S/m.test(content)) kinds.push('list');
    if (/^>\s?/m.test(content)) kinds.push('quote');
    if (/^\|.*\|\s*$/m.test(content)) kinds.push('table');
    return kinds;
  };

  const formatItemDate = (item: ThreadAggregationItem) =>
    notesService.formatNoteDateFromMetadata(
      item.created,
      item.filename,
      $locale,
      settings.dateFormatStyle,
    );

  // Points positioned proportionally to each entry's date; even spacing
  // when dates are missing or identical.
  let points = $derived.by((): TimelinePoint[] => {
    if (items.length === 0) return [];

    const times = items.map(
      (item) =>
        parseNoteDate(noteDateKey(item.created, item.filename))?.getTime() ??
        null,
    );
    const valid = times.filter((time): time is number => time !== null);
    const min = valid.length > 0 ? Math.min(...valid) : 0;
    const max = valid.length > 0 ? Math.max(...valid) : 0;

    return items.map((item, index) => {
      const time = times[index];
      const fraction =
        time !== null && max > min
          ? (time - min) / (max - min)
          : items.length === 1
            ? 0
            : (items.length - 1 - index) / (items.length - 1);
      const key = noteDateKey(item.created, item.filename);
      const kinds = detectKinds(item.content);

      return {
        index,
        left: fraction * 100,
        kind: KIND_PRIORITY.find((kind) => kinds.includes(kind)) ?? 'text',
        dateLabel: /^\d{4}-\d{2}-\d{2}$/.test(key)
          ? formatNoteDate(key, $locale)
          : '',
        title: `${formatItemDate(item)} — ${item.filename}`,
      };
    });
  });

  // One display point per position: entries sharing a date (same `left`)
  // stack onto a single point. The icon follows the active entry when the
  // stack contains it.
  let displayPoints = $derived.by((): DisplayPoint[] => {
    const groups = new Map<number, TimelinePoint[]>();
    for (const point of points) {
      const group = groups.get(point.left);
      if (group) group.push(point);
      else groups.set(point.left, [point]);
    }
    return [...groups.entries()].map(([left, group]) => {
      const preferred =
        lastClickedIndex !== null &&
        group.some((point) => point.index === lastClickedIndex)
          ? lastClickedIndex
          : activeIndex;
      const active =
        group.find((point) => point.index === preferred) ?? group[0];
      return {
        left,
        indices: group.map((point) => point.index),
        kind: active.kind,
        dateLabel: group[0].dateLabel,
        title: group.map((point) => point.title).join('\n'),
      };
    });
  });

  // Date labels only when few enough points to avoid overlap; the leftmost
  // and rightmost points always get a label.
  let showLabels = $derived(
    displayPoints.length > 1 && displayPoints.length <= 8,
  );

  let edgeLefts = $derived.by(() => {
    let minLeft = Infinity;
    let maxLeft = -Infinity;
    for (const point of displayPoints) {
      if (point.left < minLeft) minLeft = point.left;
      if (point.left > maxLeft) maxLeft = point.left;
    }
    const edges = new Set<number>();
    for (const point of displayPoints) {
      if (point.left === minLeft || point.left === maxLeft)
        edges.add(point.left);
    }
    return edges;
  });

  // The track needs label room whenever any label is rendered.
  let hasLabels = $derived(
    displayPoints.some(
      (point) => point.dateLabel && (showLabels || edgeLefts.has(point.left)),
    ),
  );

  // Clicking a stacked point cycles through the entries sharing its date;
  // a single-entry point selects that entry directly. The cycle advances
  // from lastClickedIndex (falling back to activeIndex) so repeated clicks
  // alternate even while the parent's scroll handler updates activeIndex.
  const handlePointClick = (point: DisplayPoint) => {
    if (point.indices.length === 1) {
      lastClickedIndex = point.indices[0];
      onSelect(point.indices[0]);
      return;
    }
    const base =
      lastClickedIndex !== null && point.indices.includes(lastClickedIndex)
        ? lastClickedIndex
        : point.indices.includes(activeIndex)
          ? activeIndex
          : null;
    const position = base === null ? -1 : point.indices.indexOf(base);
    const next =
      position === -1
        ? point.indices[0]
        : point.indices[(position + 1) % point.indices.length];
    lastClickedIndex = next;
    onSelect(next);
  };
</script>

{#if displayPoints.length > 1}
  <nav
    class="timeline"
    class:has-labels={hasLabels}
    aria-label={$t('thread.aggregation.timeline')}
  >
    <div class="timeline-track" class:dense={displayPoints.length > 40}>
      {#each displayPoints as point (point.left)}
        <button
          type="button"
          class="timeline-point"
          class:active={point.indices.includes(activeIndex)}
          style:left={`${point.left}%`}
          title={point.title}
          aria-label={point.title}
          onclick={() => handlePointClick(point)}
        >
          <TimelineIcon kind={point.kind} />
          {#if (showLabels || edgeLefts.has(point.left)) && point.dateLabel}
            <span
              class="point-label"
              class:active={point.indices.includes(activeIndex)}
            >
              {point.dateLabel}
            </span>
          {/if}
        </button>
      {/each}
    </div>
  </nav>
{/if}

<style>
  .timeline {
    flex-shrink: 0;
    padding: 0 0.6rem 0.4rem;
  }

  .timeline-track {
    position: relative;
    height: 1.25rem;
  }

  /* Extra room for date labels under the points, with side margins so the
     edge labels don't overflow the track */
  .timeline.has-labels .timeline-track {
    height: 2.4rem;
    margin: 0 1.8rem;
  }

  .timeline-track::before {
    content: '';
    position: absolute;
    left: 0;
    right: 0;
    top: 0.625rem;
    height: 2px;
    transform: translateY(-50%);
    background: var(--border);
    border-radius: 1px;
  }

  .timeline-point {
    position: absolute;
    top: 0.625rem;
    width: 1.125rem;
    height: 1.125rem;
    padding: 0;
    border: none;
    border-radius: 50%;
    background: transparent;
    transform: translate(-50%, -50%);
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--text-muted);
    transition: color 0.15s cubic-bezier(0.2, 0, 0, 1);
  }

  .timeline-point:hover,
  .timeline-point:focus-visible {
    color: var(--accent);
  }

  .timeline-point:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 1px;
  }

  .timeline-point.active {
    color: var(--accent);
  }

  .timeline-point :global(.glyph) {
    width: 1.5rem;
    height: 1.5rem;
    pointer-events: none;
    transition: transform 0.15s cubic-bezier(0.2, 0, 0, 1);
  }

  .timeline-point.active :global(.glyph) {
    transform: scale(1.35);
  }

  .point-label {
    position: absolute;
    top: calc(100% + 0.15rem);
    left: 50%;
    transform: translateX(-50%);
    font-size: 0.6rem;
    color: var(--text-muted);
    white-space: nowrap;
    pointer-events: none;
  }

  .point-label.active {
    color: var(--accent);
    font-weight: 600;
  }

  /* Tighter points when there are many entries */
  .timeline-track.dense .timeline-point {
    width: 0.875rem;
    height: 0.875rem;
  }

  .timeline-track.dense .timeline-point :global(.glyph) {
    width: 0.6rem;
    height: 0.6rem;
    transition: none;
  }
</style>
