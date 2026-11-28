<script lang="ts">
  import { editorViewCtx, serializerCtx } from '@milkdown/kit/core';
  import type { Ctx } from '@milkdown/kit/ctx';
  import { lift, toggleMark, wrapIn } from '@milkdown/kit/prose/commands';
  import type { Mark, Node as PMNode } from '@milkdown/kit/prose/model';
  import type { EditorState } from '@milkdown/kit/prose/state';
  import type { NoteFormatterProps } from '#lib/interfaces/editor.ts';
  import { inputManager } from '#lib/stores/input.svelte.ts';
  import { sessionState } from '#lib/stores/sessionState.svelte.ts';
  import { settings } from '#lib/stores/settings.svelte.ts';
  import { t } from '#lib/utils/i18n.ts';
  import { useShortcuts } from '#lib/utils/shortcuts.ts';
  import LinkInputForm from './LinkInputForm.svelte';
  import ToolbarButton from './ToolbarButton.svelte';

  let {
    editorInstance,
    onLinkInputActive,
    anchor,
    visible = false,
  }: NoteFormatterProps = $props();

  let isBold = $state(false);
  let isItalic = $state(false);
  let isStrikethrough = $state(false);
  let isCode = $state(false);
  let isQuote = $state(false);
  let isLink = $state(false);

  let showLinkInput = $state(false);
  let linkUrl = $state('');

  /**
   * Finds the first link mark in a given range
   */
  const findLinkMarkInRange = (
    state: EditorState,
    from: number,
    to: number,
  ) => {
    let found: Mark | null = null;
    state.doc.nodesBetween(from, to, (node: PMNode) => {
      const m = node.marks.find((m: Mark) => m.type.name === 'link');
      if (m) found = m;
    });
    return found;
  };

  /**
   * Updates state of marks in the current selection
   */
  const updateSelectionState = () => {
    if (!editorInstance) return;
    try {
      editorInstance.action((ctx: Ctx) => {
        const view = ctx.get(editorViewCtx);
        const { state } = view;
        const { from, to, $from: fromPos } = state.selection;

        const strong = state.schema.marks.strong;
        const emphasis = state.schema.marks.emphasis;
        const strike_through = state.schema.marks.strike_through;
        const inlineCode = state.schema.marks.inlineCode;
        const link = state.schema.marks.link;

        isBold = strong
          ? state.doc.rangeHasMark(from, to, strong) ||
            fromPos.marks().some((m: Mark) => m.type.name === 'strong')
          : false;
        isItalic = emphasis
          ? state.doc.rangeHasMark(from, to, emphasis) ||
            fromPos.marks().some((m: Mark) => m.type.name === 'emphasis')
          : false;
        isStrikethrough = strike_through
          ? state.doc.rangeHasMark(from, to, strike_through) ||
            fromPos.marks().some((m: Mark) => m.type.name === 'strike_through')
          : false;
        const codeBlock = state.schema.nodes.code_block;
        const blockquote = state.schema.nodes.blockquote;
        const isInInlineCode = inlineCode
          ? state.doc.rangeHasMark(from, to, inlineCode) ||
            fromPos.marks().some((m: Mark) => m.type.name === 'inlineCode')
          : false;
        const isInCodeBlock = codeBlock
          ? fromPos.parent.type === codeBlock
          : false;
        isCode = isInInlineCode || isInCodeBlock;
        isQuote = blockquote ? isInBlockquote(state) : false;
        isLink = link
          ? state.doc.rangeHasMark(from, to, link) ||
            fromPos.marks().some((m: Mark) => m.type.name === 'link')
          : false;

        // Extract active link URL if we're not currently editing it
        if (!showLinkInput) {
          const linkMark = link
            ? fromPos.marks().find((m: Mark) => m.type.name === 'link') ||
              (from !== to && state.doc.rangeHasMark(from, to, link)
                ? findLinkMarkInRange(state, from, to)
                : null)
            : null;
          linkUrl = linkMark ? linkMark.attrs.href || '' : '';
        }
      });
    } catch (e) {
      console.error('Error updating selection state', e);
    }
  };

  /**
   * Toggles standard Prosemirror marks
   */
  const toggleFormat = (markName: string) => {
    if (!editorInstance) return;

    editorInstance.action((ctx: Ctx) => {
      const view = ctx.get(editorViewCtx);
      const markType = view.state.schema.marks[markName];
      if (!markType) return;

      const { state, dispatch } = view;
      toggleMark(markType)(state, dispatch);
      view.focus();
      updateSelectionState();
    });
  };

  /**
   * Toggles code formatting: inline code for single line selection, code block for multi-line selection.
   */
  const toggleCode = () => {
    if (!editorInstance) return;

    editorInstance.action((ctx: Ctx) => {
      const view = ctx.get(editorViewCtx);
      const { state, dispatch } = view;
      const { from, to, $from: fromPos } = state.selection;

      const codeBlockType = state.schema.nodes.code_block;
      const inlineCodeType = state.schema.marks.inlineCode;
      const paragraphType = state.schema.nodes.paragraph;

      const isInCodeBlock =
        codeBlockType && fromPos.parent.type === codeBlockType;

      if (isInCodeBlock) {
        if (paragraphType) {
          const codeBlockNode = fromPos.parent;
          const textContent = codeBlockNode.textContent;
          const lines = textContent.split('\n');
          const paragraphNodes = lines.map((line) => {
            const textNode = line ? state.schema.text(line) : null;
            return paragraphType.create(null, textNode);
          });
          const startPos = fromPos.before();
          const endPos = fromPos.after();
          const tr = state.tr.replaceWith(startPos, endPos, paragraphNodes);
          dispatch(tr);
        }
      } else {
        const text = state.doc.textBetween(from, to, '\n');
        const isMultiLine =
          text.includes('\n') || fromPos.parent !== state.selection.$to.parent;

        if (isMultiLine && codeBlockType) {
          const textNode = text ? state.schema.text(text) : null;
          const newCodeBlockNode = codeBlockType.create(null, textNode);
          const tr = state.tr.replaceSelectionWith(newCodeBlockNode);
          dispatch(tr);
        } else if (inlineCodeType) {
          toggleMark(inlineCodeType)(state, dispatch);
        }
      }

      view.focus();
      updateSelectionState();
    });
  };

  /**
   * Checks if the selection is inside a blockquote
   */
  const isInBlockquote = (state: EditorState): boolean => {
    const { $from: fromPos } = state.selection;
    const blockquoteType = state.schema.nodes.blockquote;
    if (!blockquoteType) return false;

    for (let depth = fromPos.depth; depth > 0; depth--) {
      if (fromPos.node(depth).type === blockquoteType) {
        return true;
      }
    }
    return false;
  };

  /**
   * Toggles wrapping selection in a blockquote
   */
  const toggleBlockquote = () => {
    if (!editorInstance) return;

    editorInstance.action((ctx: Ctx) => {
      const view = ctx.get(editorViewCtx);
      const { state, dispatch } = view;
      const blockquoteType = state.schema.nodes.blockquote;
      if (!blockquoteType) return;

      const inQuote = isInBlockquote(state);

      if (inQuote) {
        lift(state, dispatch);
      } else {
        wrapIn(blockquoteType)(state, dispatch);
      }

      view.focus();
      updateSelectionState();
    });
  };

  /**
   * Applies or removes a hyperlink
   */
  const applyLink = (url: string) => {
    if (!editorInstance) return;

    editorInstance.action((ctx: Ctx) => {
      const view = ctx.get(editorViewCtx);
      const { state, dispatch } = view;
      const { from, to } = state.selection;
      if (from === to) return;

      const markType = state.schema.marks.link;
      if (!markType) return;

      let tr = state.tr;
      if (!url) {
        tr = tr.removeMark(from, to, markType);
      } else {
        tr = tr.removeMark(from, to, markType);
        tr = tr.addMark(from, to, markType.create({ href: url }));
      }
      dispatch(tr);
      view.focus();
    });

    showLinkInput = false;
    onLinkInputActive?.(false);
    updateSelectionState();
  };

  /**
   * Cancels the link entry and returns focus to the editor
   */
  const cancelLink = () => {
    if (editorInstance) {
      editorInstance.action((ctx: Ctx) => {
        const view = ctx.get(editorViewCtx);

        requestAnimationFrame(() => {
          view.focus();
        });
      });
    }

    showLinkInput = false;
    onLinkInputActive?.(false);

    // Hide the toolbar when link input is cancelled with Escape
    anchor?.hide();
  };

  /**
   * Copies the selected text to the clipboard.
   * In plain mode the markdown syntax is stripped; in markdown mode the
   * raw markdown source of the selection is copied.
   */
  const copyToClipboard = async () => {
    if (!editorInstance) return;

    editorInstance.action(async (ctx: Ctx) => {
      const view = ctx.get(editorViewCtx);
      const { state } = view;
      const { from, to } = state.selection;

      if (from === to) return;

      let text: string;

      if (settings.textCopyMode === 'markdown') {
        const serializer = ctx.get(serializerCtx);
        const slice = state.doc.slice(from, to);
        const doc = state.schema.topNodeType.create(null, slice.content);
        text = serializer(doc);
      } else {
        text = state.doc.textBetween(from, to, '\n');
      }

      await navigator.clipboard.writeText(text);
    });
  };

  /**
   * Keyboard shortcut handlers for formatting
   */
  const handleToggleBold = (): boolean => {
    if (!editorInstance) return false;
    toggleFormat('strong');
    return true;
  };

  const handleToggleItalic = (): boolean => {
    if (!editorInstance) return false;
    toggleFormat('emphasis');
    return true;
  };

  const handleToggleStrikethrough = (): boolean => {
    if (!editorInstance) return false;
    toggleFormat('strike_through');
    return true;
  };

  const handleToggleCode = (): boolean => {
    if (!editorInstance) return false;
    toggleCode();
    return true;
  };

  const handleToggleBlockquote = (): boolean => {
    if (!editorInstance) return false;
    toggleBlockquote();
    return true;
  };

  const handleToggleLink = (): boolean => {
    if (!editorInstance) return false;
    inputManager.activateScope(editorScope);
    showLinkInput = true;
    onLinkInputActive?.(true);
    return true;
  };

  const handleCopySelection = (): boolean => {
    if (!editorInstance) return false;
    copyToClipboard();
    return true;
  };

  // Pull initial state when editorInstance is set
  $effect(() => {
    if (editorInstance) updateSelectionState();
  });

  // Listen to window level selection changes to keep format highlights updated while visible
  $effect(() => {
    let raf = 0;

    const runUpdate = () => {
      const selection = window.getSelection();
      if (selection && !selection.isCollapsed) {
        updateSelectionState();
      }
    };

    // On Linux, coalesce to one update per frame.
    const handleSelectionUpdate = () => {
      if (!sessionState.isLinux) {
        runUpdate();
        return;
      }
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        runUpdate();
      });
    };

    document.addEventListener('selectionchange', handleSelectionUpdate);
    return () => {
      document.removeEventListener('selectionchange', handleSelectionUpdate);
      if (raf) cancelAnimationFrame(raf);
    };
  });

  // Register scoped shortcuts for editor formatting
  // These only work when the editor has focus
  const editorScope = 'editor-formatting';
  const toolbarScope = 'toolbar-visible';

  // Central Escape handler for the formatter
  const handleEscape = (e: KeyboardEvent) => {
    if (!showLinkInput) {
      // If link input is not open, hide the toolbar
      if (anchor) {
        e.preventDefault();
        anchor.hide();
      }
    }
    // If link input is open, the input's own keydown handler will handle it
  };

  // Track editor focus to activate/deactivate editor scope
  $effect(() => {
    if (!editorInstance) return;

    const view = editorInstance.ctx.get(editorViewCtx);
    const dom = view.dom;

    const handleFocus = () => inputManager.activateScope(editorScope);
    const handleBlur = () => {
      if (showLinkInput) return;

      inputManager.deactivateScope(editorScope);
    };

    const handleDocumentKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleEscape(e);
      }
    };

    dom.addEventListener('focus', handleFocus, { capture: true });
    dom.addEventListener('blur', handleBlur, { capture: true });
    document.addEventListener('keydown', handleDocumentKeyDown, {
      capture: true,
    });

    // Check initial focus state
    if (
      document.activeElement === dom ||
      dom.contains(document.activeElement)
    ) {
      inputManager.activateScope(editorScope);
    }

    return () => {
      dom.removeEventListener('focus', handleFocus, { capture: true });
      dom.removeEventListener('blur', handleBlur, { capture: true });
      document.removeEventListener('keydown', handleDocumentKeyDown, {
        capture: true,
      });
      inputManager.deactivateScope(editorScope);
      inputManager.deactivateScope(toolbarScope);
    };
  });

  // Keep editor scope active while link input is visible
  $effect(() => {
    if (showLinkInput) {
      inputManager.activateScope(editorScope);
      return () => {
        // When link input is hidden, check if editor still has focus
        if (editorInstance) {
          const view = editorInstance.ctx.get(editorViewCtx);
          if (
            document.activeElement === view.dom ||
            view.dom.contains(document.activeElement)
          ) {
            inputManager.activateScope(editorScope);
          } else {
            inputManager.deactivateScope(editorScope);
          }
        }
      };
    }
  });

  // Activate toolbar scope only when toolbar is visible
  $effect(() => {
    if (visible) {
      inputManager.activateScope(toolbarScope);
      return () => {
        inputManager.deactivateScope(toolbarScope);
      };
    }
  });

  // Register scoped shortcuts for editor formatting (only work when toolbar is visible)
  useShortcuts(
    toolbarScope,
    {
      toggleBold: handleToggleBold,
      toggleItalic: handleToggleItalic,
      toggleStrikethrough: handleToggleStrikethrough,
      toggleCode: handleToggleCode,
      toggleBlockquote: handleToggleBlockquote,
      toggleLink: handleToggleLink,
    },
    false,
  );

  // Register editor-only shortcuts (work when editor has focus, regardless of toolbar)
  useShortcuts(
    editorScope,
    {
      copySelection: handleCopySelection,
    },
    false,
  );
</script>

{#if showLinkInput}
  <LinkInputForm
    bind:linkUrl
    {isLink}
    onApply={applyLink}
    onCancel={cancelLink}
  />
{:else}
  <ToolbarButton
    path="M272-200v-560h221q65 0 120 40t55 111q0 51-23 78.5T602-491q25 11 55.5 41t30.5 90q0 89-65 124.5T501-200H272Zm121-112h104q48 0 58.5-24.5T566-372q0-11-10.5-35.5T494-432H393v120Zm0-228h93q33 0 48-17t15-38q0-24-17-39t-44-15h-95v109Z"
    active={isBold}
    title={$t('note_formatter.bold')}
    onclick={() => toggleFormat('strong')}
  />
  <ToolbarButton
    path="M200-200v-100h160l120-360H320v-100h400v100H580L460-300h140v100H200Z"
    active={isItalic}
    title={$t('note_formatter.italic')}
    onclick={() => toggleFormat('emphasis')}
  />
  <ToolbarButton
    path="M80-400v-80h800v80H80Zm340-160v-120H200v-120h560v120H540v120H420Zm0 400v-160h120v160H420Z"
    active={isStrikethrough}
    title={$t('note_formatter.strikethrough')}
    onclick={() => toggleFormat('strike_through')}
  />
  <ToolbarButton
    path="M320-240 80-480l240-240 57 57-184 184 183 183-56 56Zm320 0-57-57 184-184-183-183 56-56 240 240-240 240Z"
    active={isCode}
    title={$t('note_formatter.code')}
    onclick={toggleCode}
  />
  <ToolbarButton
    path="m228-240 92-160q-66 0-113-47t-47-113q0-66 47-113t113-47q66 0 113 47t47 113q0 23-5.5 42.5T458-480L320-240h-92Zm360 0 92-160q-66 0-113-47t-47-113q0-66 47-113t113-47q66 0 113 47t47 113q0 23-5.5 42.5T818-480L680-240h-92ZM362.5-517.5Q380-535 380-560t-17.5-42.5Q345-620 320-620t-42.5 17.5Q260-585 260-560t17.5 42.5Q295-500 320-500t42.5-17.5Zm360 0Q740-535 740-560t-17.5-42.5Q705-620 680-620t-42.5 17.5Q620-585 620-560t17.5 42.5Q655-500 680-500t42.5-17.5ZM680-560Zm-360 0Z"
    active={isQuote}
    title={$t('note_formatter.quote')}
    onclick={toggleBlockquote}
  />
  <ToolbarButton
    path="M318-120q-82 0-140-58t-58-140q0-40 15-76t43-64l134-133 56 56-134 134q-17 17-25.5 38.5T200-318q0 49 34.5 83.5T318-200q23 0 45-8.5t39-25.5l133-134 57 57-134 133q-28 28-64 43t-76 15Zm79-220-57-57 223-223 57 57-223 223Zm251-28-56-57 134-133q17-17 25-38t8-44q0-50-34-85t-84-35q-23 0-44.5 8.5T558-726L425-592l-57-56 134-134q28-28 64-43t76-15q82 0 139.5 58T839-641q0 39-14.5 75T782-502L648-368Z"
    active={isLink}
    title={$t('note_formatter.link')}
    onclick={() => {
      showLinkInput = true;
      onLinkInputActive?.(true);
    }}
  />
  <ToolbarButton
    path="M360-240q-33 0-56.5-23.5T280-320v-480q0-33 23.5-56.5T360-880h360q33 0 56.5 23.5T800-800v480q0 33-23.5 56.5T720-240H360Zm0-80h360v-480H360v480ZM200-80q-33 0-56.5-23.5T120-160v-560h80v560h440v80H200Zm160-240v-480 480Z"
    title={$t('note_formatter.copy')}
    onclick={copyToClipboard}
  />
{/if}
