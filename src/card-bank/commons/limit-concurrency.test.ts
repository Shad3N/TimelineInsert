import { setTimeout as sleep } from 'node:timers/promises';

import { describe, expect, it } from 'vitest';

import { limitConcurrency } from './limit-concurrency';

describe('limitConcurrency', () => {
	it('runs at most the limit at once and keeps the result order', async () => {
		let running = 0;
		let mostRunning = 0;
		const results = await limitConcurrency(
			[30, 10, 20, 5, 15],
			2,
			async delay => {
				running++;
				mostRunning = Math.max(mostRunning, running);
				await sleep(delay);
				running--;
				return delay * 2;
			}
		);
		expect(mostRunning).toBe(2);
		expect(results).toEqual([60, 20, 40, 10, 30]);
	});
});
