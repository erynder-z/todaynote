<script lang="ts">
  /**
   * Backup & Restore card. Exports the notes folder to a (optionally encrypted)
   * zip/tnbk archive and imports notes back. Imports ask via an OS dialog
   * whether existing notes should be overwritten; encrypted backups show a
   * PasswordPrompt first.
   */
  import { t } from '#lib';
  import { BackupController } from '../utils/backupController.svelte.ts';
  import PasswordPrompt from './PasswordPrompt.svelte';

  const controller = new BackupController();
</script>

<div class="setting-item">
  <span class="setting-label">{$t('settings.backup.title')}</span>
  <div class="button-row">
    <button
      type="button"
      class="btn-primary"
      onclick={() => controller.handleExport()}
      disabled={controller.busy}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        height="1.25rem"
        width="1.25rem"
        fill="currentColor"
      >
        <path
          d="M12,18l4-4l-1.4-1.4L13,14.2V10H11v4.2L9.4,12.6L8,14l4,4ZM5,8V19H19V8H5ZM5,21q-0.83,0-1.41-0.59T3,19V6.52Q3,6.18 3.11,5.85t0.34-0.6L4.7,3.72Q4.98,3.38 5.39,3.19T6.25,3h11.5q0.45,0 0.86,0.19T19.3,3.72l1.25,1.53q0.23,0.27 0.34,0.6Q21,6.18 21,6.52V19q0,0.82-0.59,1.41T19,21H5ZM5.4,6H18.6L17.75,5H6.25L5.4,6ZM12,13.5Z"
        />
      </svg>
      {$t('settings.backup.export')}
    </button>
    <button
      type="button"
      class="btn-primary"
      onclick={() => controller.handleExportEncrypted()}
      disabled={controller.busy}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        height="1.25rem"
        width="1.25rem"
        fill="currentColor"
      >
        <path
          d="M10.5,15h3l-0.57-3.23q0.5-0.25 0.79-0.72T14,10q0-0.83-0.59-1.41T12,8T10.59,8.59T10,10q0,0.57 0.29,1.05t0.79,0.72L10.5,15ZM12,22q-3.47-0.88-5.74-3.99T4,11.1V5l8-3l8,3v6.1q0,3.8-2.26,6.91T12,22Zm0-2.1q2.6-0.82 4.3-3.3T18,11.1V6.38L12,4.13L6,6.38V11.1q0,3.03 1.7,5.5T12,19.9ZM12,12Z"
        />
      </svg>
      {$t('settings.backup.export_encrypted')}
    </button>
    <button
      type="button"
      class="btn-primary"
      onclick={() => controller.handleImport()}
      disabled={controller.busy}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        height="1.25rem"
        width="1.25rem"
        fill="currentColor"
      >
        <path
          d="M12,14q-0.82,0-1.41-0.59T10,12t0.59-1.41T12,10t1.41,0.59Q14,11.18 14,12t-0.59,1.41T12,14Zm0,7q-3.47,0-6.03-2.29Q3.43,16.43 3.05,13H5.1q0.35,2.6 2.31,4.3T12,19q2.93,0 4.96-2.04Q19,14.93 19,12q0-2.93-2.04-4.96T12,5Q10.28,5 8.78,5.8T6.25,8H9v2H3V4H5V6.35q1.28-1.6 3.11-2.47T12,3q1.88,0 3.51,0.71t2.85,1.93t1.93,2.85T21,12t-0.71,3.51t-1.93,2.85t-2.85,1.93T12,21Z"
        />
      </svg>
      {$t('settings.backup.import')}
    </button>
  </div>
</div>

{#if controller.passwordMode}
  <PasswordPrompt
    mode={controller.passwordMode}
    onConfirm={(password) => controller.handlePasswordConfirm(password)}
    onCancel={() => controller.closePassword()}
  />
{/if}

<style>
  .setting-item {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.8rem;
    width: 100%;
  }

  .setting-label {
    font-weight: 600;
    color: var(--text-main);
  }

  .button-row {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    justify-content: center;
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
</style>
