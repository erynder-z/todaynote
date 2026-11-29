<script lang="ts">
  /**
   * A single metric card in the statistics grid (value + label +
   * optional context hint derived from the other statistics).
   */
  import type { StatCardProps } from '#lib/interfaces/notes.ts';

  let { value, label, hint }: StatCardProps = $props();
</script>

<div class="stat-card">
  <span class="stat-value">{value}</span>
  <span class="stat-label">{label}</span>
  {#if hint}
    <span class="stat-hint">{hint}</span>
  {/if}
</div>

<style>
  .stat-card {
    background-color: var(--bg-surface);
    padding: 1rem;
    border-radius: 0.5rem;
    display: flex;
    flex-direction: column;
    align-items: center;
    border: 1px solid var(--border);
    transition: transform 0.2s ease;
  }

  .stat-card:hover {
    transform: translateY(-2px);
    border-color: var(--accent);
  }

  .stat-value {
    font-size: 1.5rem;
    font-weight: 800;
    color: var(--accent);
  }

  .stat-label {
    font-size: 0.7rem;
    color: var(--text-muted);
    text-transform: uppercase;
    letter-spacing: 0.05rem;
    margin-top: 0.25rem;
    text-align: center;
  }

  .stat-hint {
    font-size: 0.65rem;
    color: var(--text-muted);
    opacity: 0.8;
    margin-top: 0.2rem;
    text-align: center;
  }
</style>
