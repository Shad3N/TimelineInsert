import {
	and,
	asc,
	count,
	eq,
	gte,
	inArray,
	isNull,
	isNotNull,
	lte,
	or
} from 'drizzle-orm';
import { z } from 'zod';

import type { Area } from '@/card-bank/areas';
import { eraOf, formatCardDate, type Era } from '@/card-bank/format';
import { cardImageSize } from '@/const';
import { cards, images, puzzleCards, puzzles } from '@/database/schema';
import type { AppDatabase } from '@/database/test-database';
import type { TimelineCardImage, TimelineDate, UUID } from '@/types';

import {
	puzzleScheduleWindows,
	type AdminPuzzleKind,
	type PuzzleWindow
} from './dates';

export type PuzzleScheduleEntry = PuzzleWindow & {
	id: UUID | null;
	status: 'draft' | 'scheduled' | 'published' | null;
	themeLabel: string | null;
	era: string | null;
	difficulty: 'easy' | 'medium' | 'hard' | null;
	cardCount: number;
};

export type PuzzleEditorCard = {
	id: UUID;
	title: string;
	date: TimelineDate;
	area: Area;
	era: Era;
	dateLabel: string;
	retired: boolean;
	image: TimelineCardImage;
};

export type PuzzleEditorData = {
	puzzle: typeof puzzles.$inferSelect | null;
	selectedCards: {
		id: UUID;
		title: string;
		precision: (typeof puzzleCards.$inferSelect)['precision'];
	}[];
	candidates: PuzzleEditorCard[];
};

export async function listPuzzleSchedule(
	database: AppDatabase,
	now: Date
): Promise<{ daily: PuzzleScheduleEntry[]; weekly: PuzzleScheduleEntry[] }> {
	const windows = puzzleScheduleWindows(now);
	const allWindows = [...windows.daily, ...windows.weekly];
	const orderedWindows = allWindows.toSorted(
		(first, second) => second.opensAt.getTime() - first.opensAt.getTime()
	);
	const firstOpensAt = orderedWindows.at(-1)!.opensAt;
	const lastOpensAt = orderedWindows[0]!.opensAt;

	const puzzleRows = await database
		.select({
			id: puzzles.id,
			kind: puzzles.kind,
			status: puzzles.status,
			opensAt: puzzles.opensAt,
			themeLabel: puzzles.themeLabel,
			era: puzzles.era,
			difficulty: puzzles.difficulty
		})
		.from(puzzles)
		.where(
			and(gte(puzzles.opensAt, firstOpensAt), lte(puzzles.opensAt, lastOpensAt))
		);
	const counts = puzzleRows.length
		? await database
				.select({ puzzleId: puzzleCards.puzzleId, count: count() })
				.from(puzzleCards)
				.where(
					inArray(
						puzzleCards.puzzleId,
						puzzleRows.map(puzzle => puzzle.id)
					)
				)
				.groupBy(puzzleCards.puzzleId)
		: [];
	const countByPuzzleId = new Map(counts.map(row => [row.puzzleId, row.count]));
	const puzzleBySlot = new Map(
		puzzleRows.map(row => [`${row.kind}:${row.opensAt.getTime()}`, row])
	);

	function entriesFor(kind: AdminPuzzleKind): PuzzleScheduleEntry[] {
		return windows[kind].map(window => {
			const puzzle = puzzleBySlot.get(`${kind}:${window.opensAt.getTime()}`);
			return {
				...window,
				id: puzzle?.id ?? null,
				status: puzzle?.status ?? null,
				themeLabel: puzzle?.themeLabel ?? null,
				era: puzzle?.era ?? null,
				difficulty: puzzle?.difficulty ?? null,
				cardCount: puzzle ? (countByPuzzleId.get(puzzle.id) ?? 0) : 0
			};
		});
	}

	return { daily: entriesFor('daily'), weekly: entriesFor('weekly') };
}

async function loadPuzzleEditorCards(
	database: AppDatabase,
	includeIds: UUID[]
): Promise<PuzzleEditorCard[]> {
	const activeOrIncluded = includeIds.length
		? or(isNull(cards.retiredAt), inArray(cards.id, includeIds))
		: isNull(cards.retiredAt);
	const rows = await database
		.select({
			id: cards.id,
			title: cards.title,
			area: cards.area,
			year: cards.year,
			month: cards.month,
			day: cards.day,
			precision: cards.precision,
			approximate: cards.approximate,
			retiredAt: cards.retiredAt,
			imageId: images.id,
			imageAuthor: images.author,
			imageLicense: images.license,
			imageSourceUrl: images.sourceUrl
		})
		.from(cards)
		.innerJoin(images, eq(cards.imageId, images.id))
		.where(and(activeOrIncluded, isNotNull(cards.imageId)))
		.orderBy(
			asc(cards.year),
			asc(cards.month),
			asc(cards.day),
			asc(cards.title)
		);
	return rows.map(row => ({
		id: row.id,
		title: row.title,
		date: {
			year: row.year,
			precision: row.precision,
			approximate: row.approximate,
			...(row.month === null ? {} : { month: row.month }),
			...(row.day === null ? {} : { day: row.day })
		},
		area: row.area,
		era: eraOf(row.year),
		image: {
			id: row.imageId as UUID,
			author: row.imageAuthor,
			license: row.imageLicense,
			sourceUrl: row.imageSourceUrl,
			width: cardImageSize.width,
			height: cardImageSize.height
		},
		dateLabel: formatCardDate({
			year: row.year,
			...(row.month === null ? {} : { month: row.month }),
			...(row.day === null ? {} : { day: row.day }),
			precision: row.precision,
			approximate: row.approximate
		}),
		retired: row.retiredAt !== null
	}));
}

export async function getPuzzleEditorData(
	database: AppDatabase,
	id?: string
): Promise<PuzzleEditorData | null> {
	let puzzle: typeof puzzles.$inferSelect | null = null;
	let selectedCards: PuzzleEditorData['selectedCards'] = [];
	let includeIds: UUID[] = [];

	if (id) {
		if (!z.uuid().safeParse(id).success) return null;
		const [row] = await database
			.select()
			.from(puzzles)
			.where(eq(puzzles.id, id as UUID))
			.limit(1);
		if (!row) return null;
		puzzle = row;
		const savedCards = await database
			.select({
				id: puzzleCards.cardId,
				title: puzzleCards.title,
				precision: puzzleCards.precision
			})
			.from(puzzleCards)
			.where(eq(puzzleCards.puzzleId, row.id))
			.orderBy(asc(puzzleCards.position));
		selectedCards = savedCards;
		includeIds = savedCards.map(card => card.id);
	}

	return {
		puzzle,
		selectedCards,
		candidates: await loadPuzzleEditorCards(database, includeIds)
	};
}
