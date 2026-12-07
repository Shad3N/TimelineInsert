import { describe, expect, it } from 'vitest';

import { shouldRenderYearElement } from './placed-entry';

describe('placed entry year marker', () => {
	it('renders a hidden marker for an incorrect verdict without revealing its date', () => {
		expect(
			shouldRenderYearElement({
				date: undefined,
				isJudgedLive: true,
				isJudged: true,
				isRejected: true,
				stage: 'met'
			})
		).toBe(true);
	});

	it('does not render a marker for an undecided card without a date', () => {
		expect(
			shouldRenderYearElement({
				date: undefined,
				isJudgedLive: true,
				isJudged: false,
				isRejected: false,
				stage: 'trace'
			})
		).toBe(false);
	});
});
