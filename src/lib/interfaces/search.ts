export interface UnifiedQuery {
	kind: "notes" | "threads" | "tagFilter";
	text: string;
	showTagPopup: boolean;
}
