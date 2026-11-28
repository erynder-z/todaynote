<script lang="ts">
  /**
   * Password prompt overlay for encrypted backup export/import.
   * Owns the password inputs and validates them (empty / mismatch)
   * before emitting the confirmed password via onConfirm.
   */
  import { t } from '#lib';
  import type { PasswordPromptProps } from '#lib/interfaces/ui.ts';

  let { mode, onConfirm, onCancel }: PasswordPromptProps = $props();

  let password = $state('');
  let passwordConfirm = $state('');
  let passwordError = $state('');
  let passwordInput = $state<HTMLInputElement | null>(null);

  // Focus the password input when the prompt opens
  $effect(() => {
    passwordInput?.focus();
  });

  /**
   * Validates the entered password and emits it when valid.
   */
  const submit = () => {
    if (!password) {
      passwordError = $t('settings.backup.password_empty');
      return;
    }
    if (mode === 'export' && password !== passwordConfirm) {
      passwordError = $t('settings.backup.password_mismatch');
      return;
    }
    onConfirm(password);
  };
</script>

<div
  class="pw-overlay"
  role="dialog"
  aria-modal="true"
  tabindex="-1"
  onclick={(e) => e.stopPropagation()}
  onkeydown={(e) => e.stopPropagation()}
>
  <div class="pw-box">
    <h3>{$t('settings.backup.password')}</h3>
    {#if mode === 'import'}
      <p class="pw-hint">{$t('settings.backup.encrypted_prompt')}</p>
    {/if}
    <form
      onsubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <input
        bind:this={passwordInput}
        bind:value={password}
        type="password"
        class="pw-input"
        placeholder={$t('settings.backup.password_placeholder')}
        autocomplete="new-password"
      />
      {#if mode === 'export'}
        <input
          bind:value={passwordConfirm}
          type="password"
          class="pw-input"
          placeholder={$t('settings.backup.password_confirm')}
          autocomplete="new-password"
        />
      {/if}
      {#if passwordError}
        <p class="pw-error">{passwordError}</p>
      {/if}
      <div class="pw-actions">
        <button type="button" class="btn-cancel" onclick={onCancel}>
          {$t('settings.backup.cancel')}
        </button>
        <button type="submit" class="btn-primary">
          {$t('settings.backup.confirm')}
        </button>
      </div>
    </form>
  </div>
</div>

<style>
  .pw-overlay {
    position: fixed;
    inset: 0;
    display: grid;
    place-items: center;
    z-index: 999;
    backdrop-filter: brightness(60%);
  }

  :global(html.linux) .pw-overlay {
    backdrop-filter: none;
    background-color: rgb(0 0 0 / 0.5);
  }

  /* WebKitGTK on Linux: shrink the 50px-blur shadow. */
  :global(html.linux) .pw-box {
    box-shadow: 0 4px 16px rgb(0 0 0 / 0.3);
  }

  .pw-box {
    background-color: var(--bg-base);
    border-radius: 0.75rem;
    padding: 1.5rem;
    width: min(24rem, 90dvw);
    box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5);
    border: 1px solid var(--border);
  }

  .pw-box h3 {
    margin: 0 0 0.75rem;
    text-align: center;
    color: var(--text-main);
  }

  .pw-hint {
    font-size: 0.8rem;
    color: var(--text-muted);
    text-align: center;
    margin-bottom: 0.75rem;
  }

  .pw-input {
    width: 100%;
    box-sizing: border-box;
    padding: 0.5rem 0.65rem;
    margin-bottom: 0.5rem;
    border-radius: 0.5rem;
    border: 1px solid var(--border);
    background-color: var(--bg-surface);
    color: var(--text-main);
    font-size: 0.95rem;
  }

  .pw-error {
    color: var(--error);
    font-size: 0.8rem;
    margin: 0 0 0.5rem;
  }

  .pw-actions {
    display: flex;
    justify-content: flex-end;
    gap: 0.5rem;
    margin-top: 0.5rem;
  }

  .btn-primary {
    display: flex;
    gap: 0.25rem;
    padding: 0.5rem 1rem;
    border: none;
    border-radius: 0.5rem;
    font-size: 0.9rem;
    font-weight: 500;
    cursor: pointer;
    color: var(--accent-text);
    background-color: var(--accent);
    transition:
      opacity 0.15s ease,
      transform 0.15s ease;
  }

  .btn-primary:hover:not(:disabled) {
    opacity: 0.9;
    transform: translateY(-1px);
  }

  .btn-primary:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }

  .btn-cancel {
    padding: 0.5rem 1rem;
    border: 1px solid var(--border);
    border-radius: 0.5rem;
    background: none;
    color: var(--text-main);
    cursor: pointer;
    font-size: 0.9rem;
  }
</style>
