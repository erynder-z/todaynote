export interface GeneralQuery {
	kind: "notes" | "threads" | "tagFilter";
	text: string;
	showTagPopup: boolean;
}
