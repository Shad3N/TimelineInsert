import { eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import type { PlayerIdentity } from '@/auth/session';
import {
	cards,
	images,
	playerGameEvents,
	playerGames,
	puzzleCards,
	puzzles,
	user
} from '@/database/schema';
import { createTestDatabase } from '@/database/test-database';
import { getArchiveGamesFromDatabase } from '@/user/archive';
import { getProfileDataFromDatabase } from '@/user/profile';

import { NoActivePuzzleError } from './errors';
import {
	getEndScreenStatsFromDatabase,
	loadGameFromDatabase,
	placeCardInDatabase,
	previewNextCardFromDatabase,
	revealCardInDatabase
} from './persistence';

const puzzleId = '00000000-0000-4000-8000-000000000001';
const anchorCardId = '00000000-0000-4000-8000-000000000002';
const handCardId = '00000000-0000-4000-8000-000000000003';
const anchorPuzzleCardId = '00000000-0000-4000-8000-000000000004';
const handPuzzleCardId = '00000000-0000-4000-8000-000000000005';
const imageId = '00000000-0000-4000-8000-000000000006';
const player: PlayerIdentity = { id: 'guest-player', isAnonymous: true };

async function seedPuzzle() {
	const database = await createTestDatabase();
	await database.insert(images).values({
		id: imageId,
		data: Buffer.from([1, 2, 3]),
		author: 'Artist',
		license: 'Public domain',
		sourceUrl: 'https://commons.wikimedia.org/wiki/File:History.jpg',
		commonsFile: 'History.jpg'
	});
	await database.insert(cards).values([
		{
			id: anchorCardId,
			title: 'Anchor',
			year: 1000,
			precision: 'year',
			approximate: false,
			area: 'history',
			sitelinks: 100,
			wikidataItem: 'Q1000',
			dateSource: { type: 'item', property: 'P585' },
			imageId
		},
		{
			id: handCardId,
			title: 'Later event',
			year: 1100,
			precision: 'year',
			approximate: false,
			area: 'history',
			sitelinks: 100,
			wikidataItem: 'Q1100',
			dateSource: { type: 'item', property: 'P585' },
			imageId
		}
	]);
	await database.insert(user).values({
		id: player.id,
		name: 'Guest',
		email: 'guest@example.com',
		emailVerified: false,
		createdAt: new Date('2026-12-07T09:00:00.000Z'),
		updatedAt: new Date('2026-12-07T09:00:00.000Z'),
		isAnonymous: true
	});
	await database.insert(puzzles).values({
		id: puzzleId,
		kind: 'daily',
		status: 'published',
		opensAt: new Date('2026-12-07T00:00:00.000Z'),
		closesAt: new Date('2026-12-08T00:00:00.000Z'),
		themeId: 'Q100',
		themeLabel: 'History',
		era: 'medieval',
		difficulty: 'easy'
	});
	await database.insert(puzzleCards).values([
		{
			id: anchorPuzzleCardId,
			puzzleId,
			cardId: anchorCardId,
			position: 0,
			role: 'anchor',
			title: 'Anchor',
			year: 1000,
			precision: 'year',
			approximate: false,
			imageId,
			imageAuthor: 'Artist',
			imageLicense: 'Public domain',
			imageSourceUrl: 'https://commons.wikimedia.org/wiki/File:History.jpg'
		},
		{
			id: handPuzzleCardId,
			puzzleId,
			cardId: handCardId,
			position: 1,
			role: 'hand',
			title: 'Later event',
			year: 1100,
			precision: 'year',
			approximate: false,
			imageId,
			imageAuthor: 'Artist',
			imageLicense: 'Public domain',
			imageSourceUrl: 'https://commons.wikimedia.org/wiki/File:History.jpg'
		}
	]);
	return database;
}

describe('database-backed game', () => {
	it('does not expose a draft puzzle to players', async () => {
		const database = await seedPuzzle();
		await database
			.update(puzzles)
			.set({ status: 'draft' })
			.where(eq(puzzles.id, puzzleId));

		await expect(
			loadGameFromDatabase(database, 'daily', player, new Date())
		).rejects.toBeInstanceOf(NoActivePuzzleError);
	});

	it('shows a weekly game in the archive on the day it was played', async () => {
		const database = await seedPuzzle();
		const weeklyPuzzleId = '00000000-0000-4000-8000-000000000007';
		const startedAt = new Date('2026-12-08T10:00:00.000Z');
		await database.insert(puzzles).values({
			id: weeklyPuzzleId,
			kind: 'weekly',
			status: 'published',
			opensAt: new Date('2026-12-06T00:00:00.000Z'),
			closesAt: new Date('2026-12-13T00:00:00.000Z'),
			themeId: 'Q100',
			themeLabel: 'History',
			era: 'medieval',
			difficulty: 'easy'
		});
		await database.insert(playerGames).values({
			id: '00000000-0000-4000-8000-000000000008',
			playerId: player.id,
			playerType: 'guest',
			puzzleId: weeklyPuzzleId,
			status: 'in_progress',
			startedAt
		});

		await expect(
			getArchiveGamesFromDatabase(database, player.id)
		).resolves.toEqual([
			{
				date: '2026-12-08',
				puzzle: 'Weekly · History',
				moves: 0,
				mistakes: 0
			}
		]);
	});

	it('persists reveals and judgments, resumes progress, and returns database stats', async () => {
		const database = await seedPuzzle();
		const startedAt = new Date('2026-12-07T10:00:00.000Z');
		const initial = await loadGameFromDatabase(
			database,
			'daily',
			player,
			startedAt
		);
		expect(initial.initialState.handCount).toBe(1);
		expect(initial.initialState.comparisonMode).toBe('year');
		expect(initial.imageSourceById[imageId]).toBe(`/api/images/${imageId}`);

		const preview = await previewNextCardFromDatabase(
			database,
			player,
			puzzleId,
			startedAt
		);
		expect(preview?.id).toBe(handCardId);
		expect(preview).not.toHaveProperty('date');

		const revealTime = new Date(startedAt.getTime() + 10_000);
		const reveal = await revealCardInDatabase(
			database,
			player,
			puzzleId,
			revealTime
		);
		expect(reveal.type).toBe('revealed');

		const wrongGapTime = new Date(startedAt.getTime() + 13_000);
		const wrong = await placeCardInDatabase(
			database,
			player,
			puzzleId,
			handCardId,
			0,
			wrongGapTime
		);
		expect(wrong.type).toBe('judged');
		if (wrong.type !== 'judged')
			throw new Error('Expected a judged placement.');
		expect(wrong.outcome.type).toBe('incorrect');
		expect(wrong.outcome).not.toHaveProperty('date');
		expect(wrong.outcome).not.toHaveProperty('correctGapIndex');
		expect(wrong.blockedGapIndices).toEqual([0]);

		const resumed = await loadGameFromDatabase(
			database,
			'daily',
			player,
			wrongGapTime
		);
		expect(resumed.initialState.revealedCard?.id).toBe(handCardId);
		expect(resumed.initialState.blockedGapIndices).toEqual([0]);
		expect(resumed.initialState.placements).toHaveLength(1);

		const repeatedWrongGap = await placeCardInDatabase(
			database,
			player,
			puzzleId,
			handCardId,
			0,
			new Date(startedAt.getTime() + 14_000)
		);
		expect(repeatedWrongGap).toEqual({ type: 'refused' });

		const finishTime = new Date(startedAt.getTime() + 15_000);
		const correct = await placeCardInDatabase(
			database,
			player,
			puzzleId,
			handCardId,
			1,
			finishTime
		);
		expect(correct.type).toBe('judged');
		if (correct.type !== 'judged')
			throw new Error('Expected a judged placement.');
		expect(correct.outcome.type).toBe('correct');
		expect(correct.finishedAt).toBe(finishTime.getTime());

		const [game] = await database
			.select()
			.from(playerGames)
			.where(eq(playerGames.playerId, player.id));
		const events = await database
			.select()
			.from(playerGameEvents)
			.where(eq(playerGameEvents.gameId, game!.id))
			.orderBy(playerGameEvents.sequence);
		expect(game?.status).toBe('completed');
		expect(events.map(event => event.type)).toEqual([
			'card_revealed',
			'placement_attempted',
			'placement_attempted'
		]);
		expect(events[1]?.correctGapIndex).toBe(1);

		const finished = await loadGameFromDatabase(
			database,
			'daily',
			player,
			finishTime
		);
		expect(finished.initialState.finished).toBe(true);
		expect(finished.initialState.timeline.map(entry => entry.id)).toEqual([
			anchorCardId,
			handCardId
		]);

		const stats = await getEndScreenStatsFromDatabase(
			database,
			player,
			puzzleId,
			finishTime
		);
		expect(stats.own.mistakeCount).toBe(1);
		expect(stats.own.triesByCardId[handCardId]).toBe(2);
		expect(stats.players.playerCount).toBe(1);
		expect(stats.players.cards[0]?.tryCounts).toEqual([0, 1, 0, 0, 0]);
		expect(stats.streak).toBeNull();

		await database.insert(user).values({
			id: 'other-player',
			name: 'Other player',
			email: 'other@example.com',
			emailVerified: true,
			createdAt: startedAt,
			updatedAt: startedAt,
			isAnonymous: false
		});
		const otherGameId = '00000000-0000-4000-8000-000000000007';
		await database.insert(playerGames).values({
			id: otherGameId,
			playerId: 'other-player',
			playerType: 'account',
			puzzleId,
			status: 'completed',
			startedAt: new Date(startedAt.getTime() + 60_000),
			finishedAt: new Date(startedAt.getTime() + 70_000),
			score: 6,
			scoreBreakdown: {
				placed: { count: 1, pointsEach: 3, subtotal: 3 },
				cardDifficulty: { count: 1, subtotal: 1 },
				mistakes: { count: 0, pointsEach: -1, subtotal: 0 },
				fast: { count: 0, pointsEach: 1, subtotal: 0 },
				veryFast: { count: 1, pointsEach: 2, subtotal: 2 },
				total: 6
			},
			cardsPlaced: 1,
			mistakeCardCount: 0,
			durationMilliseconds: 10_000
		});
		await database.insert(playerGameEvents).values([
			{
				id: '00000000-0000-4000-8000-000000000008',
				gameId: otherGameId,
				sequence: 1,
				type: 'card_revealed',
				puzzleCardId: handPuzzleCardId,
				occurredAt: new Date(startedAt.getTime() + 61_000)
			},
			{
				id: '00000000-0000-4000-8000-000000000009',
				gameId: otherGameId,
				sequence: 2,
				type: 'placement_attempted',
				puzzleCardId: handPuzzleCardId,
				attemptNumber: 1,
				gapIndex: 1,
				isCorrect: true,
				elapsedMilliseconds: 2_000,
				scoreDelta: 6,
				occurredAt: new Date(startedAt.getTime() + 63_000)
			}
		]);

		const comparedStats = await getEndScreenStatsFromDatabase(
			database,
			player,
			puzzleId,
			finishTime
		);
		expect(comparedStats.players.playerCount).toBe(2);
		expect(comparedStats.players.scoreCounts[3]).toBe(1);
		expect(comparedStats.players.scoreCounts[6]).toBe(1);
		expect(comparedStats.players.cards[0]?.tryCounts).toEqual([1, 1, 0, 0, 0]);
		expect(comparedStats.players.cards[0]?.firstTryPercent).toBe(50);
		expect(comparedStats.players.beatenTimePercent).toBe(50);

		await expect(
			getArchiveGamesFromDatabase(database, player.id)
		).resolves.toEqual([
			{
				date: '2026-12-07',
				puzzle: 'Daily · History',
				moves: 2,
				mistakes: 1
			}
		]);

		const profile = await getProfileDataFromDatabase(
			database,
			player.id,
			finishTime
		);
		expect(profile.stats).toEqual({
			played: 1,
			dayStreak: 1,
			bestStreak: 1,
			firstTryRate: 0
		});
		expect(profile.achievements).toEqual([
			{ id: 'first-steps', earnedOn: '7 Dec' },
			{ id: 'swift', earnedOn: '7 Dec' }
		]);
		expect(profile.recentGames).toEqual([
			{
				date: '2026-12-07',
				puzzle: 'Daily · History',
				moves: 2,
				mistakes: 1
			}
		]);
	});
});
