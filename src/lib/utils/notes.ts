import { invoke } from "@tauri-apps/api/core";
import type {
	FormattedNote,
	NoteContentResponse,
	NoteDateCount,
	NoteListResponse,
	NoteThread,
	PinnedThreadItem,
	SearchResult,
	TagSearchResult,
	ThreadAggregationResult,
	ThreadSearchResult,
} from "#lib/interfaces/notes.ts";
import { intersectSearchResults, processSearchResults } from "./search.ts";

/**
 * Service class for all note-related operations including search, reading, saving,
 * thread management, and tag operations.
 */
export class NotesService {
	/**
	 * Performs a full-text search across all notes.
	 */
	async searchNotes(
		query: string,
		isFuzzy: boolean,
		options?: {
			minScore?: number;
			maxResults?: number;
			filenameFilter?: string;
			sortBy?: string;
		},
	): Promise<SearchResult[]> {
		try {
			const results = (await invoke("search_notes", {
				query,
				isFuzzy,
			})) as SearchResult[];

			if (
				options &&
				(options.minScore !== undefined ||
					options.maxResults !== undefined ||
					options.filenameFilter ||
					options.sortBy)
			)
				return await processSearchResults(results, options);

			return results;
		} catch (error) {
			console.error("Error searching notes:", error);
			return [];
		}
	}

	/**
	 * Searches for unique thread names across all notes.
	 */
	async searchThreads(
		query: string,
		isFuzzy: boolean,
	): Promise<ThreadSearchResult[]> {
		try {
			const results = (await invoke("search_threads", {
				query,
				isFuzzy,
			})) as ThreadSearchResult[];
			return results;
		} catch (error) {
			console.error("Error searching threads:", error);
			return [];
		}
	}

	/**
	 * Searches for unique tags across all notes.
	 */
	async searchTags(
		query: string,
		isFuzzy: boolean,
	): Promise<TagSearchResult[]> {
		try {
			const results = (await invoke("search_tags", {
				query,
				isFuzzy,
			})) as TagSearchResult[];
			return results;
		} catch (error) {
			console.error("Error searching tags:", error);
			return [];
		}
	}

	/**
	 * Finds all notes that contain a specific tag.
	 */
	async searchNotesByTag(
		tag: string,
		query = "",
		isFuzzy = false,
	): Promise<SearchResult[]> {
		try {
			const results = (await invoke("search_notes_by_tag", {
				tag,
				query,
				isFuzzy,
			})) as SearchResult[];
			return results;
		} catch (error) {
			console.error(`Error searching notes by tag ${tag}:`, error);
			return [];
		}
	}

	/**
	 * Finds all notes that contain every one of the given tags,
	 * optionally filtered by a query. Falls back to a plain full-text
	 * search when no tags are given.
	 */
	async searchNotesByTags(
		tags: string[],
		query = "",
		isFuzzy = false,
	): Promise<SearchResult[]> {
		if (tags.length === 0) return this.searchNotes(query, isFuzzy);
		const lists = await Promise.all(
			tags.map((tag) => this.searchNotesByTag(tag, query, isFuzzy)),
		);
		return intersectSearchResults(lists);
	}

	/**
	 * Aggregates content from all threads with the given thread name.
	 */
	async aggregateThread(name: string): Promise<ThreadAggregationResult | null> {
		try {
			const result = (await invoke("aggregate_thread", {
				name,
			})) as ThreadAggregationResult;
			return result;
		} catch (error) {
			console.error(`Error aggregating thread ${name}:`, error);
			return null;
		}
	}

	/**
	 * Creates a new blank note with a unique filename and returns its content.
	 */
	async createNote(): Promise<NoteContentResponse | null> {
		try {
			const content = (await invoke("create_note")) as NoteContentResponse;
			return content;
		} catch (error) {
			console.error("Error creating note:", error);
			return null;
		}
	}

	/**
	 * Reads the full markdown content of a note file from the given path.
	 */
	async readNoteContent(path: string): Promise<NoteContentResponse | null> {
		try {
			const content = (await invoke("read_note_content", {
				path,
			})) as NoteContentResponse;
			return content;
		} catch (error) {
			console.error(`Error reading note content from ${path}:`, error);
			return null;
		}
	}

	/**
	 * Saves the entire markdown content of a note to the specified path.
	 */
	async saveNoteContent(
		path: string,
		content: string,
	): Promise<NoteContentResponse | null> {
		try {
			const result = (await invoke("save_note_content", {
				path,
				content,
			})) as NoteContentResponse;
			return result;
		} catch (error) {
			console.error(`Error saving note content to ${path}:`, error);
			return null;
		}
	}

	/**
	 * Adds a tag to the current note and returns the updated note content.
	 */
	async addNoteTag(
		tag: string,
		currentContent: string,
	): Promise<NoteContentResponse | undefined> {
		try {
			const content = (await invoke("add_note_tag", {
				tag,
				currentContent,
			})) as NoteContentResponse;
			return content;
		} catch (error) {
			console.error("Error adding note tag:", error);
		}
	}

	/**
	 * Removes a tag from the current note and returns the updated note content.
	 */
	async removeNoteTag(
		tag: string,
		currentContent: string,
	): Promise<NoteContentResponse | undefined> {
		try {
			const content = (await invoke("remove_note_tag", {
				tag,
				currentContent,
			})) as NoteContentResponse;
			return content;
		} catch (error) {
			console.error("Error removing note tag:", error);
		}
	}

	/**
	 * Retrieves tag suggestions based on a search query.
	 */
	async getTagSuggestions(query: string): Promise<string[]> {
		try {
			const tags = (await invoke("get_tag_suggestions", { query })) as string[];
			return tags;
		} catch (error) {
			console.error("Error getting tag suggestions:", error);
			return [];
		}
	}

	/**
	 * Retrieves all pinned threads across all notes.
	 */
	async getPinnedThreads(): Promise<PinnedThreadItem[]> {
		try {
			const threads = (await invoke(
				"get_pinned_threads",
			)) as PinnedThreadItem[];
			return threads;
		} catch (error) {
			console.error("Error getting pinned threads:", error);
			return [];
		}
	}

	/**
	 * Asks the backend to find or create a thread and returns the updated note.
	 * Pass the current content to ensure unsaved edits are not lost.
	 */
	async ensureThread(
		name: string,
		currentContent: string,
	): Promise<NoteContentResponse | null> {
		try {
			const content = (await invoke("ensure_thread", {
				name,
				currentContent,
			})) as NoteContentResponse;
			return content;
		} catch (error) {
			console.error(`Error ensuring thread ${name}:`, error);
			return null;
		}
	}

	/**
	 * Asks the backend to detect threads in the given markdown content.
	 * If path is provided, the backend will load the full content from disk to access frontmatter.
	 */
	async detectThreads(content: string, path?: string): Promise<NoteThread[]> {
		try {
			return (await invoke("detect_threads", {
				content,
				path,
			})) as NoteThread[];
		} catch (error) {
			console.error("Error detecting threads:", error);
			return [];
		}
	}

	/**
	 * Removes a thread by name from the current note and returns the updated note content.
	 * Pass the current content to ensure unsaved edits are not lost.
	 */
	async removeThread(
		threadId: string,
		currentContent: string,
	): Promise<NoteContentResponse | null> {
		try {
			const content = (await invoke("remove_thread", {
				threadId,
				currentContent,
			})) as NoteContentResponse;
			return content;
		} catch (error) {
			console.error(`Error removing thread ${threadId}:`, error);
			return null;
		}
	}

	/**
	 * Toggles the pinned status of a thread by ID in the current note and returns the updated note content.
	 * Pass the current content to ensure unsaved edits are not lost.
	 */
	async toggleThreadPin(
		threadId: string,
		currentContent: string,
	): Promise<NoteContentResponse | null> {
		try {
			const content = (await invoke("toggle_thread_pin", {
				threadId,
				currentContent,
			})) as NoteContentResponse;
			return content;
		} catch (error) {
			console.error(`Error toggling pin for thread ${threadId}:`, error);
			return null;
		}
	}

	/**
	 * Retrieves the content of a specific thread from a specific note.
	 */
	async getThreadContent(
		filename: string,
		threadId: string,
	): Promise<string | null> {
		try {
			const content = (await invoke("get_thread_content", {
				filename,
				threadId,
			})) as string | null;
			return content;
		} catch (error) {
			console.error("Error getting thread content:", error);
			return null;
		}
	}

	/**
	 * Formats a raw `YYYY-MM-DD` date string into a human-readable, localized string.
	 * Returns the input unchanged if it does not match the date pattern.
	 */
	formatNoteDate(
		date: string,
		currentLocale: string,
		dateFormatStyle: "medium" | "narrow" = "medium",
	): string {
		const datePattern = /^(\d{4})-(\d{2})-(\d{2})$/;
		const match = date.match(datePattern);
		if (!match) return date;

		const year = Number.parseInt(match[1], 10);
		const month = Number.parseInt(match[2], 10) - 1;
		const day = Number.parseInt(match[3], 10);
		const dateObj = new Date(year, month, day);

		const options =
			dateFormatStyle === "medium"
				? {
						weekday: "short" as const,
						year: "numeric" as const,
						month: "long" as const,
						day: "2-digit" as const,
					}
				: {
						weekday: "narrow" as const,
						year: "2-digit" as const,
						month: "short" as const,
						day: "2-digit" as const,
					};

		return new Intl.DateTimeFormat(currentLocale, options).format(dateObj);
	}

	/**
	 * Formats a note's filename into a human-readable, localized string.
	 */
	formatNoteName(
		filename: string,
		currentLocale: string,
		dateFormatStyle: "medium" | "narrow" = "medium",
	): string {
		const withoutExt = filename.replace(/.md$/, "");

		return this.formatNoteDate(withoutExt, currentLocale, dateFormatStyle);
	}

	/**
	 * Formats a note's display date, preferring the `created` metadata date
	 * over the filename-derived date.
	 */
	formatNoteDateFromMetadata(
		created: string | null,
		filename: string,
		currentLocale: string,
		dateFormatStyle: "medium" | "narrow" = "medium",
	): string {
		if (created && /^\d{4}-\d{2}-\d{2}$/.test(created)) {
			return this.formatNoteDate(created, currentLocale, dateFormatStyle);
		}

		return this.formatNoteName(filename, currentLocale, dateFormatStyle);
	}

	/**
	 * Deletes a note file at the specified path.
	 */
	async deleteNote(path: string): Promise<boolean> {
		try {
			await invoke("delete_note", { path });
			return true;
		} catch (error) {
			console.error(`Error deleting note at ${path}:`, error);
			return false;
		}
	}

	/**
	 * Reads the last available note (most recent note that is not today's).
	 */
	async readLastAvailableNote(): Promise<NoteContentResponse | null> {
		try {
			const response = (await invoke(
				"read_last_available_note",
			)) as NoteContentResponse;
			return response;
		} catch (error) {
			console.error("Error reading last available note:", error);
			return null;
		}
	}

	/**
	 * Copies a locally selected image into the notes images directory.
	 * Returns the stored path relative to the notes folder.
	 */
	async addImageFromPath(path: string): Promise<string | null> {
		try {
			return (await invoke("add_image_from_path", { path })) as string;
		} catch (error) {
			console.error("Error adding image from path:", error);
			return null;
		}
	}

	/**
	 * Downloads a remote image into the notes images directory.
	 * Returns the stored path relative to the notes folder.
	 */
	async addImageFromUrl(url: string): Promise<string | null> {
		try {
			return (await invoke("add_image_from_url", { url })) as string;
		} catch (error) {
			console.error("Error adding image from url:", error);
			return null;
		}
	}

	/**
	 * Lists all notes whose filename belongs to the given `YYYY-MM-DD` date
	 * (including counter-suffixed files for multiple notes on the same day).
	 */
	async listNotesByDate(date: string): Promise<FormattedNote[]> {
		try {
			const response = (await invoke("list_notes_by_date", {
				date,
			})) as NoteListResponse;
			return response.notes;
		} catch (error) {
			console.error(`Error listing notes for date ${date}:`, error);
			return [];
		}
	}

	/**
	 * Returns per-day note counts derived from filenames, newest first.
	 */
	async listNoteDates(): Promise<NoteDateCount[]> {
		try {
			return (await invoke("list_note_dates")) as NoteDateCount[];
		} catch (error) {
			console.error("Error listing note dates:", error);
			return [];
		}
	}

	/**
	 * Stores base64-encoded image bytes (clipboard paste, drag & drop) in the
	 * notes images directory. Returns the stored path relative to the notes folder.
	 */
	async addImageFromBytes(
		name: string,
		mime: string,
		data: string,
	): Promise<string | null> {
		try {
			return (await invoke("add_image_from_bytes", {
				name,
				mime,
				data,
			})) as string;
		} catch (error) {
			console.error("Error adding image from data:", error);
			return null;
		}
	}
}

/**
 * Singleton instance of the NotesService for convenience.
 */
export const notesService = new NotesService();
