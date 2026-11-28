<script lang="ts">
  /**
   * A single icon button for the floating note formatter toolbar.
   * Renders the standard 1.1rem icon SVG from a path and keeps the
   * mousedown from moving focus away from the editor.
   */
  import type { ToolbarButtonProps } from '#lib/interfaces/editor.ts';

  let {
    path,
    title,
    active = false,
    danger = false,
    disabled = false,
    type = 'button',
    onclick,
  }: ToolbarButtonProps = $props();
</script>

<button
  {type}
  class="toolbar-btn"
  class:active
  class:danger
  {disabled}
  {title}
  onmousedown={(e) => e.preventDefault()}
  onclick={(e) => {
    if (!onclick) return;
    e.stopPropagation();
    onclick(e);
  }}
>
  <svg
    xmlns="http://www.w3.org/2000/svg"
    height="1.1rem"
    viewBox="0 -960 960 960"
    width="1.1rem"
    fill="currentColor"
  >
    <path d={path} />
  </svg>
</button>

<style>
  .toolbar-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 2rem;
    height: 2rem;
    border: none;
    border-radius: 6px;
    background: transparent;
    color: var(--text-ui-muted, var(--text-muted));
    cursor: pointer;
    transition:
      background-color 0.2s cubic-bezier(0.4, 0, 0.2, 1),
      color 0.2s,
      transform 0.1s ease;
    padding: 0;
  }

  .toolbar-btn:hover {
    background-color: color-mix(in srgb, var(--accent) 12%, transparent);
    color: var(--accent);
    transform: translateY(-1px);
  }

  .toolbar-btn:active {
    transform: scale(0.92);
  }

  .toolbar-btn.active {
    background-color: color-mix(in srgb, var(--accent) 18%, transparent);
    color: var(--accent);
  }

  .toolbar-btn.danger:hover {
    background-color: color-mix(
      in srgb,
      var(--error, #ef596f) 15%,
      transparent
    );
    color: var(--error, #ef596f);
  }
</style>
