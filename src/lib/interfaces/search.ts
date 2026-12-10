export interface EverythingQuery {
	kind: "notes" | "threads" | "tagFilter";
	text: string;
	showTagPopup: boolean;
}
