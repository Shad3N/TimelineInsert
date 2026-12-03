import { describe, expect, it, vi } from 'vitest';

import { runWithRetry } from './run-with-retry';

describe('runWithRetry', () => {
	it('returns the result after a failed attempt', async () => {
		const task = vi
			.fn()
			.mockRejectedValueOnce(new Error('reset'))
			.mockResolvedValueOnce('ok');
		await expect(runWithRetry(task, { pauseMilliseconds: 1 })).resolves.toBe(
			'ok'
		);
		expect(task).toHaveBeenCalledTimes(2);
	});

	it('throws the last error after the last attempt', async () => {
		const task = vi.fn().mockRejectedValue(new Error('down'));
		await expect(
			runWithRetry(task, { attempts: 3, pauseMilliseconds: 1 })
		).rejects.toThrow('down');
		expect(task).toHaveBeenCalledTimes(3);
	});
});
