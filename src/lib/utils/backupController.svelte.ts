import { invoke } from "@tauri-apps/api/core";
import { message, open, save } from "@tauri-apps/plugin-dialog";
import { get } from "svelte/store";
import type { PasswordMode } from "#lib/interfaces/ui.ts";
import { sessionState } from "#lib/stores/sessionState.svelte.ts";
import { toast } from "#lib/stores/toast.svelte.ts";
import { t } from "#lib/utils/i18n.ts";
import { notesService } from "#lib/utils/notes.ts";

/**
 * Reads the current translation function outside of component templates.
 */
const tr = (key: string, vars: Record<string, string | number> = {}): string =>
	get(t)(key, vars);

/**
 * Orchestrates the backup/restore flows. Owns the `busy` and `passwordMode`
 * state read by the component template, plus the dialog chaining (save/open
 * dialogs, overwrite confirmation), password prompt coordination, and
 * result handling (toasts, session state updates) for export and import.
 */
export class BackupController {
	busy = $state(false);
	passwordMode = $state<PasswordMode | null>(null);

	/** File path waiting for password confirmation. Not read by the template. */
	private pendingPath: string | null = null;

	/**
	 * Derives a default filename for the save dialog based on today's date.
	 */
	private defaultBackupName(): string {
		const d = new Date();
		const iso = d.toISOString().slice(0, 10);
		return `todaynote-backup-${iso}`;
	}

	/**
	 * Exports a plain (unencrypted) zip backup.
	 */
	async handleExport(): Promise<void> {
		const path = await save({
			title: tr("settings.backup.export"),
			defaultPath: `${this.defaultBackupName()}.zip`,
			filters: [{ name: "Zip archive", extensions: ["zip"] }],
		});
		if (!path) return;
		await this.runExport(path, null);
	}

	/**
	 * Exports an encrypted .tnbk backup; prompts for a password first.
	 */
	async handleExportEncrypted(): Promise<void> {
		const path = await save({
			title: tr("settings.backup.export_encrypted"),
			defaultPath: `${this.defaultBackupName()}.tnbk`,
			filters: [{ name: "Encrypted backup", extensions: ["tnbk"] }],
		});
		if (!path) return;
		this.pendingPath = path;
		this.passwordMode = "export";
	}

	/**
	 * Imports notes from a chosen archive. If the file is encrypted, a password
	 * prompt is shown first.
	 */
	async handleImport(): Promise<void> {
		const path = await open({
			title: tr("settings.backup.import"),
			multiple: false,
			filters: [{ name: "Backups", extensions: ["zip", "tnbk"] }],
		});
		if (!path || typeof path !== "string") return;

		const isEncrypted = path.toLowerCase().endsWith(".tnbk");
		if (isEncrypted) {
			this.pendingPath = path;
			this.passwordMode = "import";
		} else {
			await this.startImport(path, null);
		}
	}

	/**
	 * Runs the pending export or import with the confirmed password.
	 */
	async handlePasswordConfirm(password: string): Promise<void> {
		const path = this.pendingPath;
		const mode = this.passwordMode;
		this.closePassword();
		if (mode === "export" && path) {
			await this.runExport(path, password);
		} else if (mode === "import" && path) {
			await this.startImport(path, password);
		}
	}

	closePassword(): void {
		this.passwordMode = null;
		this.pendingPath = null;
	}

	/**
	 * Asks via an OS dialog whether existing notes should be overwritten,
	 * then runs the import with the chosen mode. Cancel (or dismissing the
	 * dialog) aborts the import.
	 *
	 * Note: with custom button labels the dialog resolves with the pressed
	 * button's *label* (localized), not a canonical 'Yes'/'No'/'Cancel' key,
	 * so answers are matched against the labels passed in.
	 */
	private async startImport(
		path: string,
		password: string | null,
	): Promise<void> {
		const yesLabel = tr("settings.backup.overwrite_yes");
		const noLabel = tr("settings.backup.overwrite_no");
		const cancelLabel = tr("settings.backup.cancel");

		const answer = await message(tr("settings.backup.overwrite_question"), {
			title: tr("settings.backup.import"),
			kind: "warning",
			buttons: {
				yes: yesLabel,
				no: noLabel,
				cancel: cancelLabel,
			},
		});

		if (answer === yesLabel) {
			await this.runImport(path, password, true);
		} else if (answer === noLabel) {
			await this.runImport(path, password, false);
		}
		// Any other result (cancel button or dialog dismissed) aborts the import.
	}

	private async runExport(
		path: string,
		password: string | null,
	): Promise<void> {
		this.busy = true;
		try {
			await invoke<number>("export_notes_archive", { path, password });
			toast.success(tr("settings.backup.export_success"));
		} catch (error) {
			console.error("Export failed:", error);
			toast.error(String(error));
		} finally {
			this.busy = false;
		}
	}

	private async runImport(
		path: string,
		password: string | null,
		overwrite: boolean,
	): Promise<void> {
		this.busy = true;
		try {
			const openPath = overwrite ? sessionState.todayNotePath : null;
			const contentBefore = openPath
				? await notesService.readNoteContent(openPath)
				: null;

			const report = await invoke<{
				imported: number;
				skipped: number;
				errors: string[];
			}>("import_notes_archive", { path, password, overwrite });

			if (report.errors.length > 0) {
				toast.warning(
					tr("settings.backup.import_success_errors", {
						imported: report.imported,
						skipped: report.skipped,
						errors: report.errors.length,
					}),
				);
			} else {
				toast.success(
					tr("settings.backup.import_success", {
						imported: report.imported,
						skipped: report.skipped,
					}),
				);
			}
			// Signal the note browser to reload the list.
			sessionState.notesVersion += 1;

			if (openPath) {
				const contentAfter = await notesService.readNoteContent(openPath);
				if (contentAfter && contentAfter.content !== contentBefore?.content) {
					sessionState.todayNotePath = contentAfter.path;
					sessionState.todayNoteContent = contentAfter;
					sessionState.pendingThreadJump = null;
				}
			}
		} catch (error) {
			console.error("Import failed:", error);
			toast.error(String(error));
		} finally {
			this.busy = false;
		}
	}
}
