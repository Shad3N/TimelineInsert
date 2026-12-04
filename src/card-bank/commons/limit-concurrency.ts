/** Runs `task` over `items` with at most `limit` tasks at once; results keep the input order. */
export async function limitConcurrency<T, R>(
	items: readonly T[],
	limit: number,
	task: (item: T) => Promise<R>
): Promise<R[]> {
	const results: R[] = [];
	let next = 0;
	async function worker() {
		while (next < items.length) {
			const index = next++;
			results[index] = await task(items[index] as T);
		}
	}
	await Promise.all(
		Array.from({ length: Math.min(limit, items.length) }, worker)
	);
	return results;
}
