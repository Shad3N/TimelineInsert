import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { cards, images, puzzleCards, puzzles } from '@/database/schema';
import { type AppDatabase, createTestDatabase } from '@/database/test-database';
import type { UUID } from '@/types';

import {
	createEmptyPuzzleDraftOperation,
	generatePuzzleOperation,
	PuzzleValidationError,
	publishPuzzleOperation,
	savePuzzleOperation
} from './operations';

const now = new Date('2026-01-01T12:00:00.000Z');
let database: AppDatabase;

function uuid(value: number): UUID {
	return `00000000-0000-4000-8000-${value.toString().padStart(12, '0')}` as UUID;
}

async function seedCards({
	count,
	startYear = 600,
	area = 'history'
}: {
	count: number;
	startYear?: number;
	area?: 'history' | 'arts';
}) {
	await database.insert(images).values(
		Array.from({ length: count }, (_, index) => ({
			id: uuid(index + 1),
			data: Buffer.from([index]),
			author: 'Artist',
			license: 'Public domain',
			sourceUrl: `https://commons.wikimedia.org/wiki/File:${index}.jpg`,
			commonsFile: `Puzzle-${index}.jpg`
		}))
	);
	await database.insert(cards).values(
		Array.from({ length: count }, (_, index) => ({
			id: uuid(index + 100),
			title: `Event ${index}`,
			year: startYear + index,
			month: 1,
			day: 1,
			precision: 'day' as const,
			area,
			sitelinks: index * 10,
			wikidataItem: `Q${index + 1}` as `Q${number}`,
			dateSource: { type: 'item' as const, property: 'P585' as const },
			imageId: uuid(index + 1)
		}))
	);
}

function createDraft(kind: 'daily' | 'weekly', date: string) {
	return createEmptyPuzzleDraftOperation(database, kind, date, now);
}

beforeEach(async () => {
	database = await createTestDatabase();
});

describe('generatePuzzleOperation', () => {
	it('creates a draft with the same ordered six-card puzzle for its opening date', async () => {
		await seedCards({ count: 8 });

		const result = await generatePuzzleOperation(
			database,
			'daily',
			'2026-01-02',
			now
		);
		const [puzzle] = await database
			.select()
			.from(puzzles)
			.where(eq(puzzles.id, result.puzzleId));
		const savedCards = await database
			.select()
			.from(puzzleCards)
			.where(eq(puzzleCards.puzzleId, result.puzzleId))
			.orderBy(puzzleCards.position);

		expect(puzzle).toMatchObject({
			status: 'draft',
			kind: 'daily',
			themeLabel: 'History · Medieval',
			themeId: 'area:history:era:medieval',
			era: 'medieval',
			opensAt: new Date('2026-01-02T00:00:00.000Z'),
			closesAt: new Date('2026-01-03T00:00:00.000Z')
		});
		expect(savedCards).toHaveLength(6);
		expect(savedCards.map(card => card.position)).toEqual([0, 1, 2, 3, 4, 5]);
		expect(savedCards.map(card => card.role)).toEqual([
			'anchor',
			'hand',
			'hand',
			'hand',
			'hand',
			'hand'
		]);

		const regenerated = await generatePuzzleOperation(
			database,
			'daily',
			'2026-01-02',
			now
		);
		expect(regenerated.puzzleId).toBe(result.puzzleId);
		expect(
			await database
				.select()
				.from(puzzles)
				.where(eq(puzzles.opensAt, new Date('2026-01-02T00:00:00.000Z')))
		).toHaveLength(1);
	});

	it('excludes coarse-precision cards from generated puzzles', async () => {
		await seedCards({ count: 8 });
		await database
			.update(cards)
			.set({ precision: 'year' })
			.where(eq(cards.id, uuid(100)));
		await database
			.update(cards)
			.set({ precision: 'century' })
			.where(eq(cards.id, uuid(101)));

		const result = await generatePuzzleOperation(
			database,
			'daily',
			'2026-01-02',
			now
		);
		const [puzzle] = await database
			.select()
			.from(puzzles)
			.where(eq(puzzles.id, result.puzzleId));
		const selectedCards = await database
			.select({ cardId: puzzleCards.cardId })
			.from(puzzleCards)
			.where(eq(puzzleCards.puzzleId, result.puzzleId));

		expect(puzzle).toBeDefined();
		expect(selectedCards.map(card => card.cardId)).not.toContain(uuid(100));
		expect(selectedCards.map(card => card.cardId)).not.toContain(uuid(101));
	});

	it('requires the minimum active card count in an area and era', async () => {
		await seedCards({ count: 5 });

		await expect(
			generatePuzzleOperation(database, 'daily', '2026-01-02', now)
		).rejects.toThrow(PuzzleValidationError);
	});

	it('generates eight-card weekly challenges on Sunday', async () => {
		await seedCards({ count: 10 });
		const result = await generatePuzzleOperation(
			database,
			'weekly',
			'2026-01-04',
			now
		);
		const [puzzle] = await database
			.select()
			.from(puzzles)
			.where(eq(puzzles.id, result.puzzleId));
		const savedCards = await database
			.select()
			.from(puzzleCards)
			.where(eq(puzzleCards.puzzleId, result.puzzleId));

		expect(puzzle).toMatchObject({
			kind: 'weekly',
			status: 'draft',
			difficulty: 'medium',
			opensAt: new Date('2026-01-04T00:00:00.000Z'),
			closesAt: new Date('2026-01-11T00:00:00.000Z')
		});
		expect(savedCards).toHaveLength(8);
	});

	it('creates editable drafts for the currently open daily and weekly windows', async () => {
		await seedCards({ count: 10 });

		const daily = await generatePuzzleOperation(
			database,
			'daily',
			'2026-01-01',
			now
		);
		const weekly = await generatePuzzleOperation(
			database,
			'weekly',
			'2025-12-28',
			now
		);

		const regeneratedDaily = await generatePuzzleOperation(
			database,
			'daily',
			'2026-01-01',
			now
		);
		const regeneratedWeekly = await generatePuzzleOperation(
			database,
			'weekly',
			'2025-12-28',
			now
		);

		expect(regeneratedDaily.puzzleId).toBe(daily.puzzleId);
		expect(regeneratedWeekly.puzzleId).toBe(weekly.puzzleId);
		await database
			.update(puzzles)
			.set({ status: 'published' })
			.where(eq(puzzles.id, weekly.puzzleId));
		await expect(
			generatePuzzleOperation(database, 'weekly', '2025-12-28', now)
		).rejects.toThrow(
			'The currently open published puzzle cannot be regenerated.'
		);
	});

	it('rejects expired dates and non-Sunday weekly openings', async () => {
		await seedCards({ count: 8 });

		await expect(
			generatePuzzleOperation(database, 'daily', '2025-12-31', now)
		).rejects.toThrow(
			'Only future or currently open puzzle windows can be changed.'
		);
		await expect(
			generatePuzzleOperation(database, 'weekly', '2026-01-05', now)
		).rejects.toThrow('Weekly challenges must open on a Sunday (UTC).');
	});
});

describe('createEmptyPuzzleDraftOperation', () => {
	it('creates an editable empty draft for the selected schedule slot', async () => {
		const result = await createEmptyPuzzleDraftOperation(
			database,
			'daily',
			'2026-01-02',
			now
		);
		const [puzzle] = await database
			.select()
			.from(puzzles)
			.where(eq(puzzles.id, result.puzzleId));
		const savedCards = await database
			.select()
			.from(puzzleCards)
			.where(eq(puzzleCards.puzzleId, result.puzzleId));

		expect(puzzle).toMatchObject({
			status: 'draft',
			kind: 'daily',
			themeLabel: 'Untitled draft',
			opensAt: new Date('2026-01-02T00:00:00.000Z'),
			closesAt: new Date('2026-01-03T00:00:00.000Z')
		});
		expect(savedCards).toEqual([]);
	});

	it('does not create another draft for a slot that already has a puzzle', async () => {
		await createEmptyPuzzleDraftOperation(database, 'daily', '2026-01-02', now);

		await expect(
			createEmptyPuzzleDraftOperation(database, 'daily', '2026-01-02', now)
		).rejects.toThrow('A puzzle already exists for this date.');
	});
});

describe('savePuzzleOperation', () => {
	it('requires an existing draft before saving puzzle contents', async () => {
		await expect(
			savePuzzleOperation(
				database,
				{
					kind: 'daily',
					date: '2026-01-02',
					area: 'history',
					era: 'medieval',
					cardIds: [uuid(100), uuid(101)]
				},
				{ now }
			)
		).rejects.toThrow();
	});

	it('saves selected order and derives era and difficulty from the selected cards', async () => {
		await seedCards({ count: 3, startYear: 1497 });
		const draft = await createDraft('weekly', '2026-01-04');
		await database
			.update(cards)
			.set({ precision: 'year' })
			.where(eq(cards.id, uuid(100)));
		const result = await savePuzzleOperation(
			database,
			{
				puzzleId: draft.puzzleId,
				kind: 'weekly',
				date: '2026-01-04',
				area: 'history',
				era: 'medieval',
				cardIds: [uuid(100), uuid(101), uuid(102)]
			},
			{ now }
		);
		const [puzzle] = await database
			.select()
			.from(puzzles)
			.where(eq(puzzles.id, result.puzzleId));
		const savedCards = await database
			.select()
			.from(puzzleCards)
			.where(eq(puzzleCards.puzzleId, result.puzzleId))
			.orderBy(puzzleCards.position);

		expect(result.puzzleId).toBe(draft.puzzleId);
		expect(puzzle).toMatchObject({
			status: 'draft',
			themeLabel: 'History · Medieval',
			themeId: 'area:history:era:medieval',
			era: 'medieval',
			difficulty: 'hard'
		});
		expect(savedCards.map(card => card.cardId)).toEqual([
			uuid(100),
			uuid(101),
			uuid(102)
		]);
	});

	it('updates a future puzzle while preserving its identity and locking its date', async () => {
		await seedCards({ count: 3 });
		const draft = await createDraft('daily', '2026-01-02');
		const created = await savePuzzleOperation(
			database,
			{
				puzzleId: draft.puzzleId,
				kind: 'daily',
				date: '2026-01-02',
				area: 'history',
				era: 'medieval',
				cardIds: [uuid(100), uuid(101)]
			},
			{ now }
		);
		const updated = await savePuzzleOperation(
			database,
			{
				puzzleId: created.puzzleId,
				kind: 'daily',
				date: '2026-01-02',
				area: 'history',
				era: 'medieval',
				cardIds: [uuid(101), uuid(102)]
			},
			{ now }
		);
		const [puzzle] = await database
			.select()
			.from(puzzles)
			.where(eq(puzzles.id, created.puzzleId));
		const savedCards = await database
			.select()
			.from(puzzleCards)
			.where(eq(puzzleCards.puzzleId, created.puzzleId))
			.orderBy(puzzleCards.position);

		expect(updated).toEqual({ puzzleId: created.puzzleId });
		expect(puzzle?.status).toBe('draft');
		expect(puzzle?.themeLabel).toBe('History · Medieval');
		expect(puzzle?.difficulty).toBe('medium');
		expect(savedCards.map(card => card.cardId)).toEqual([uuid(101), uuid(102)]);
		await savePuzzleOperation(
			database,
			{
				puzzleId: created.puzzleId,
				kind: 'daily',
				date: '2026-01-02',
				area: 'history',
				era: 'medieval',
				cardIds: [uuid(101), uuid(102)]
			},
			{ now, status: 'published' }
		);
		await expect(
			savePuzzleOperation(
				database,
				{
					puzzleId: created.puzzleId,
					kind: 'daily',
					date: '2026-01-02',
					area: 'history',
					era: 'medieval',
					cardIds: [uuid(100), uuid(101)]
				},
				{ now: new Date('2026-01-02T12:00:00.000Z') }
			)
		).rejects.toThrow('The currently open published puzzle cannot be changed.');
	});

	it('allows editing a current-window draft and publishing it', async () => {
		await seedCards({ count: 3 });
		const draft = await createDraft('daily', '2026-01-01');

		const created = await savePuzzleOperation(
			database,
			{
				puzzleId: draft.puzzleId,
				kind: 'daily',
				date: '2026-01-01',
				area: 'history',
				era: 'medieval',
				cardIds: [uuid(100), uuid(101), uuid(102)]
			},
			{ now }
		);

		await savePuzzleOperation(
			database,
			{
				puzzleId: created.puzzleId,
				kind: 'daily',
				date: '2026-01-01',
				area: 'history',
				era: 'medieval',
				cardIds: [uuid(100), uuid(102)]
			},
			{ now }
		);
		await savePuzzleOperation(
			database,
			{
				puzzleId: created.puzzleId,
				kind: 'daily',
				date: '2026-01-01',
				area: 'history',
				era: 'medieval',
				cardIds: [uuid(100), uuid(102)]
			},
			{ now, status: 'published' }
		);
		const [publishedPuzzle] = await database
			.select()
			.from(puzzles)
			.where(eq(puzzles.id, created.puzzleId));
		expect(publishedPuzzle?.status).toBe('published');
		await expect(
			savePuzzleOperation(
				database,
				{
					puzzleId: created.puzzleId,
					kind: 'daily',
					date: '2026-01-01',
					area: 'history',
					era: 'medieval',
					cardIds: [uuid(100), uuid(101), uuid(102)]
				},
				{ now }
			)
		).rejects.toThrow('The currently open published puzzle cannot be changed.');
	});

	it('refuses to add retired cards', async () => {
		await seedCards({ count: 2 });
		const draft = await createDraft('daily', '2026-01-02');
		await database
			.update(cards)
			.set({ retiredAt: new Date('2025-12-01T00:00:00.000Z') })
			.where(eq(cards.id, uuid(101)));

		await expect(
			savePuzzleOperation(
				database,
				{
					puzzleId: draft.puzzleId,
					kind: 'daily',
					date: '2026-01-02',
					area: 'history',
					era: 'medieval',
					cardIds: [uuid(100), uuid(101)]
				},
				{ now }
			)
		).rejects.toThrow('Retired cards cannot be added to a puzzle.');
	});

	it('refuses selected cards outside the chosen theme', async () => {
		await seedCards({ count: 2 });
		const draft = await createDraft('daily', '2026-01-02');

		await expect(
			savePuzzleOperation(
				database,
				{
					puzzleId: draft.puzzleId,
					kind: 'daily',
					date: '2026-01-02',
					area: 'history',
					era: 'ancient',
					cardIds: [uuid(100), uuid(101)]
				},
				{ now }
			)
		).rejects.toThrow(
			'Every selected card must match the chosen area and era.'
		);
	});
});

describe('publishPuzzleOperation', () => {
	it('publishes a complete draft for the current window', async () => {
		await seedCards({ count: 3 });
		const emptyDraft = await createDraft('daily', '2026-01-01');
		const draft = await savePuzzleOperation(
			database,
			{
				puzzleId: emptyDraft.puzzleId,
				kind: 'daily',
				date: '2026-01-01',
				area: 'history',
				era: 'medieval',
				cardIds: [uuid(100), uuid(101)]
			},
			{ now }
		);

		await publishPuzzleOperation(database, draft.puzzleId, now);

		const [puzzle] = await database
			.select()
			.from(puzzles)
			.where(eq(puzzles.id, draft.puzzleId));
		expect(puzzle?.status).toBe('published');
	});

	it('does not publish drafts with no playable cards', async () => {
		const draftId = uuid(900);
		await database.insert(puzzles).values({
			id: draftId,
			kind: 'daily',
			status: 'draft',
			opensAt: new Date('2026-01-01T00:00:00.000Z'),
			closesAt: new Date('2026-01-02T00:00:00.000Z'),
			themeId: 'area:history:era:medieval',
			themeLabel: 'History · Medieval',
			era: 'medieval',
			difficulty: 'medium'
		});

		await expect(
			publishPuzzleOperation(database, draftId, now)
		).rejects.toThrow('Add a starting card and at least one hand card');
	});

	it('publishes scheduled puzzles that have not yet been published', async () => {
		await seedCards({ count: 2 });
		const emptyDraft = await createDraft('daily', '2026-01-02');
		const scheduled = await savePuzzleOperation(
			database,
			{
				puzzleId: emptyDraft.puzzleId,
				kind: 'daily',
				date: '2026-01-02',
				area: 'history',
				era: 'medieval',
				cardIds: [uuid(100), uuid(101)]
			},
			{ now }
		);
		await database
			.update(puzzles)
			.set({ status: 'scheduled' })
			.where(eq(puzzles.id, scheduled.puzzleId));

		await publishPuzzleOperation(database, scheduled.puzzleId, now);

		const [puzzle] = await database
			.select()
			.from(puzzles)
			.where(eq(puzzles.id, scheduled.puzzleId));
		expect(puzzle?.status).toBe('published');
	});
});
