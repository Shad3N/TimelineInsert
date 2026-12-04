/** Link to the English Wikipedia article with this title (spaces as underscores). */
export function getWikipediaUrl(title: string): string {
	return `https://en.wikipedia.org/wiki/${encodeURIComponent(title)}`;
}
