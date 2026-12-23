<script lang="ts">
  /**
   * Selector for the activity heatmap layout in the statistics view.
   * Offers the GitHub-style week columns and the calendar month blocks,
   * with a small static preview of each layout.
   */
  import { settings } from '#lib/stores/settings.svelte.ts';
  import { t } from '#lib/utils/i18n.ts';

  /**
   * Updates the global heatmap layout setting.
   */
  const handleLayoutChange = async (e: Event) => {
    const target = e.target as HTMLSelectElement;
    await settings.saveHeatmapLayout(target.value as 'columns' | 'months');
  };

  /**
   * Preview data: hand-authored level patterns (digits 0-4) so the mini
   * heatmaps look like plausible activity with no runtime randomness.
   */
  /** Week-column strip: 14 weeks x 7 days, one string per weekday row. */
  const COLUMN_ROWS = [
    '01001000010000',
    '01120110001100',
    '01234210111000',
    '00123200012200',
    '00012100001230',
    '00001000012340',
    '00000000001200',
  ];

  const columnPreview = Array.from({ length: 14 }, (_, c) =>
    COLUMN_ROWS.map((row) => Number(row[c])),
  );

  /** One month block: 4 weeks x 7 days, rotated per block for variety. */
  const MONTH_PATTERN = '0101000110121010023400012300';

  const monthPreview = Array.from({ length: 12 }, (_, m) =>
    Array.from({ length: 28 }, (_, i) => ({
      level: Number(MONTH_PATTERN[(i + m * 5) % 28]),
      // Hidden padding cells at the start/end, like real month grids have.
      outside: i < m % 4 || i >= 28 - ((m * 3) % 4),
    })),
  );
</script>

<div class="setting-item">
  <label for="heatmap-layout-select">{$t('settings.heatmap_layout')}</label>

  <select
    id="heatmap-layout-select"
    class="theme-input"
    value={settings.heatmapLayout}
    onchange={handleLayoutChange}
  >
    <option value="columns">{$t('settings.heatmap_layout_columns')}</option>
    <option value="months">{$t('settings.heatmap_layout_months')}</option>
  </select>

  <!-- Previews: two equal cards; the fixed-height canvas centers each mini
       heatmap so the different shapes stay visually balanced. -->
  <div class="preview-row">
    <div class="preview-card">
      <div class="preview-canvas">
        <div class="preview-columns">
          {#each columnPreview as column}
            <div class="preview-column">
              {#each column as lvl}
                <span class="preview-cell l{lvl}"></span>
              {/each}
            </div>
          {/each}
        </div>
      </div>
      <span class="preview-label">{$t('settings.heatmap_layout_columns')}</span>
    </div>

    <div class="preview-card">
      <div class="preview-canvas">
        <div class="preview-months">
          {#each monthPreview as month}
            <div class="preview-month">
              {#each month as cell}
                <span
                  class="preview-cell l{cell.level}"
                  class:outside={cell.outside}
                ></span>
              {/each}
            </div>
          {/each}
        </div>
      </div>
      <span class="preview-label">{$t('settings.heatmap_layout_months')}</span>
    </div>
  </div>
</div>

<style>
  .setting-item {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.8rem;
    width: 100%;
  }

  label {
    font-weight: 600;
    color: var(--text-main);
  }

  .theme-input {
    -webkit-appearance: none;
    appearance: none;
    padding: 0.65rem 1rem;
    border-radius: 0.5rem;
    border: none;
    background: color-mix(in srgb, var(--accent), transparent 90%);
    color: var(--text-main);
    cursor: pointer;
    width: 25ch;
    font-size: 0.95rem;
    outline: none;
    text-align: center;
  }

  .theme-input:focus {
    background: color-mix(in srgb, var(--accent), transparent 85%);
  }

  .preview-row {
    display: flex;
    flex-wrap: wrap;
    gap: 0.75rem;
    width: 100%;
    margin-top: 0.5rem;
  }

  .preview-card {
    flex: 1 1 9rem;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.5rem;
    padding: 0.75rem 0.5rem;
    background: var(--bg-base);
    border: 1px solid var(--border);
    border-radius: 0.5rem;
  }

  .preview-canvas {
    height: 3.5rem;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .preview-label {
    font-size: 0.75rem;
    color: var(--text-muted);
    text-align: center;
  }

  .preview-columns {
    display: flex;
    gap: 2px;
  }

  .preview-column {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .preview-columns .preview-cell {
    width: 4px;
    height: 4px;
  }

  .preview-months {
    display: grid;
    grid-template-columns: repeat(4, auto);
    gap: 4px;
  }

  .preview-month {
    display: grid;
    grid-template-columns: repeat(7, 3px);
    gap: 1px;
  }

  .preview-month .preview-cell {
    width: 3px;
    height: 3px;
  }

  .preview-cell {
    display: block;
    border-radius: 1px;
  }

  .l0 {
    background-color: color-mix(in srgb, var(--text-main), transparent 92%);
  }

  .l1 {
    background-color: color-mix(in srgb, var(--accent), transparent 70%);
  }

  .l2 {
    background-color: color-mix(in srgb, var(--accent), transparent 45%);
  }

  .l3 {
    background-color: color-mix(in srgb, var(--accent), transparent 20%);
  }

  .l4 {
    background-color: var(--accent);
  }

  .outside {
    visibility: hidden;
  }
</style>
