<script lang="ts">
  import { fade, scale } from 'svelte/transition';
  import type { SelectionFloatingAnchorProps } from '#lib/interfaces/editor.ts';
  import { sessionState } from '#lib/stores/sessionState.svelte.ts';
  import { SelectionTracker } from '#lib/utils/selectionTracker.svelte.ts';

  let {
    children,
    editorWrapperClass = 'milkdown-editor-wrapper',
    linkInputActive = false,
    editorInstance,
  }: SelectionFloatingAnchorProps = $props();

  let container: HTMLDivElement | null = $state(null);

  const tracker = new SelectionTracker({
    getEditorInstance: () => editorInstance,
    getEditorWrapperClass: () => editorWrapperClass,
    getLinkInputActive: () => linkInputActive,
    getContainer: () => container,
  });

  /**
   * Public method to hide the toolbar and mark current selection as dismissed
   */
  export const hide = () => tracker.hide();

  /**
   * Public method to show the toolbar
   */
  export const show = () => tracker.show();
</script>

{#if tracker.visible}
  <div
    class="floating-toolbar-wrapper"
    style="--toolbar-x: {tracker.x}px; --toolbar-y: {tracker.y}px;"
  >
    <div
      bind:this={container}
      class="floating-toolbar"
      role="toolbar"
      aria-label="Selection options"
      tabindex="-1"
      onmousedown={(e) => e.stopPropagation()}
      in:scale={{ duration: sessionState.isLinux ? 0 : 120, start: 0.95 }}
      out:fade={{ duration: sessionState.isLinux ? 0 : 80 }}
    >
      {@render children(tracker.visible)}
    </div>
  </div>
{/if}

<style>
  .floating-toolbar-wrapper {
    position: fixed;
    z-index: 1000;
    left: 0;
    top: 0;
    transform: translate(var(--toolbar-x), var(--toolbar-y)) translateX(-50%);
    pointer-events: none;
    margin: 0;
  }

  .floating-toolbar {
    display: flex;
    align-items: center;
    gap: 0.35rem;
    padding: 0.35rem;
    background: var(--bg-surface, var(--bg-base));
    border-radius: 0.25rem;
    box-shadow:
      0 10px 30px -5px rgba(0, 0, 0, 0.2),
      0 4px 12px -4px rgba(0, 0, 0, 0.1);
    backdrop-filter: brightness(60%);
    pointer-events: auto;
    max-width: 90vw;
    overflow: hidden;
  }

  /* WebKitGTK on Linux: backdrop-filter forces repaints of the content
     behind the toolbar on every frame.*/
  :global(html.linux) .floating-toolbar {
    backdrop-filter: none;
    box-shadow: 0 4px 16px rgb(0 0 0 / 0.3);
  }
</style>
