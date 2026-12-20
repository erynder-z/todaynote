export interface FormattedNote {
	filename: string;
	formattedName: string;
	created: string | null;
	noteType: string;
	preview: string;
	tags: string[];
	threads: string[];
	wordCount: number;
	hasCode: boolean;
	hasImages: boolean;
}

export interface NoteListResponse {
	notes: FormattedNote[];
	totalCount: number;
}

export interface NoteDateCount {
	date: string;
	count: number;
	wordCount: number;
	characterCount: number;
}

export interface NoteMetadata {
	formattedDate: string;
	tags: string[];
	raw: Record<string, string>;
}

export interface NoteThread {
	id: string;
	name: string;
	level?: number;
	startLine: number;
	endLine: number;
	shortcut?: string;
	pinned?: boolean;
}

export interface NoteContentResponse {
	path: string;
	content: string;
	metadata: NoteMetadata;
	threads: NoteThread[];
}

export interface SearchResult {
	filename: string;
	formattedName: string;
	created: string | null;
	excerpt: string;
	lineNumber: number;
	score: number;
	indices: number[];
}

export interface ThreadSearchResult {
	name: string;
	noteCount: number;
}

export interface TagSearchResult {
	name: string;
	noteCount: number;
}

export interface ThreadAggregationResult {
	threadName: string;
	items: ThreadAggregationItem[];
}

export interface ThreadAggregationItem {
	filename: string;
	formattedDate: string;
	created: string | null;
	content: string;
	threadId: string;
}

export interface AppStatistics {
	totalNotes: number;
	totalTags: number;
	totalThreads: number;
	totalCharacters: number;
	totalWords: number;
	currentStreak: number;
	bestStreak: number;
	topTags: TagStat[];
	topThreads: ThreadStat[];
	dailyStats: DailyStat[];
	weekdayDistribution: number[];
	insights: InsightResponse[];
}

export interface InsightResponse {
	key: string;
	params: Record<string, string>;
}

export interface TagStat {
	name: string;
	count: number;
}

export interface ThreadStat {
	name: string;
	count: number;
}

export interface DailyStat {
	date: string;
	characterCount: number;
	wordCount: number;
}

export interface AggregatedThreadItem {
	filename: string;
	threadId: string;
	content: string;
	created: string | null;
}

export interface PinnedThreadItem {
	threadId: string;
	threadName: string;
	filename: string;
	formattedDate: string;
	excerpt: string;
	lineNumber: number;
}

export interface NoteDateProps {
	noteContent: NoteContentResponse | null;
}

export interface NoteDeleteButtonProps {
	noteContent: NoteContentResponse | null;
	notePath: string | null;
	onDelete: () => void;
	closeDropdown?: () => void;
}

export interface NoteMetadataButtonProps {
	onShowMetadata: () => void;
	closeDropdown?: () => void;
}

export interface NoteTagsProps {
	noteContent: NoteContentResponse | null;
}

export interface NoteThreadShortcutsProps {
	threads: NoteThread[];
	onSelect: (threadId: string) => void;
}

export interface SidebarProps {
	noteContent: NoteContentResponse | null;
	threads: NoteThread[];
	notePath: string | null;
	onSelect: (threadId: string) => void;
	onNoteDeleted: () => void;
	width?: number;
	isResizing?: boolean;
}

export interface ThreadOptionsMenuProps {
	thread: NoteThread;
}

export interface StatCardProps {
	value: string | number;
	label: string;
	hint?: string;
}

export interface JournalCardProps {
	activeDays: number;
	firstDate: string | null;
	weekActivity: { date: string; words: number }[];
	activeLast30: number;
	bestWeekWords: number;
}

export interface InsightsCardProps {
	insights: InsightResponse[];
}

export interface WeekdayChartProps {
	distribution: number[];
}

export interface RankedListProps {
	title: string;
	items: { name: string; count: number }[];
	variant: "tags" | "threads";
}

export interface RecentActivityProps {
	dailyStats: DailyStat[];
	trendPercent: number | null;
}

export interface ActivityHeatmapProps {
	dailyStats: DailyStat[];
}
