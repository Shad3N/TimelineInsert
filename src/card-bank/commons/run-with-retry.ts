import { setTimeout as sleep } from 'node:timers/promises';

/** Runs `task`, trying again after a growing pause when it throws, such as on a dropped connection. */
export async function runWithRetry<T>(
	task: () => Promise<T>,
	{
		attempts = 4,
		pauseMilliseconds = 15_000
	}: { attempts?: number; pauseMilliseconds?: number } = {}
): Promise<T> {
	for (let attempt = 1; ; attempt++) {
		try {
			return await task();
		} catch (error) {
			if (attempt >= attempts) {
				throw error;
			}
			console.warn(`attempt ${attempt} failed (${String(error)}), retrying`);
			await sleep(attempt * pauseMilliseconds);
		}
	}
}
