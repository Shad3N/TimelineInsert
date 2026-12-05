'use client';

import { useState } from 'react';

import { FillButton } from '@/components/fill-button';
import { InkTable } from '@/components/ink-table';
import { PaperCard } from '@/components/paper-card';
import type { UserProfile } from '@/user/get-user';

type PlayedGame = UserProfile['playedGames'][number];

const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function monthCells(monthKey: string) {
	const year = Number(monthKey.slice(0, 4));
	const month = Number(monthKey.slice(5, 7));
	const leadingDays =
		(new Date(Date.UTC(year, month - 1, 1)).getUTCDay() + 6) % 7;
	const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
	const cellCount = Math.ceil((leadingDays + daysInMonth) / 7) * 7;

	return Array.from({ length: cellCount }, (_, index) => {
		const day = index - leadingDays + 1;
		if (day < 1 || day > daysInMonth) return null;
		return `${monthKey}-${String(day).padStart(2, '0')}`;
	});
}

function addMonth(monthKey: string, offset: number) {
	const year = Number(monthKey.slice(0, 4));
	const month = Number(monthKey.slice(5, 7));
	return new Date(Date.UTC(year, month - 1 + offset, 1))
		.toISOString()
		.slice(0, 7);
}

function formatDate(dateKey: string, options: Intl.DateTimeFormatOptions) {
	return new Date(`${dateKey}T12:00:00Z`).toLocaleDateString('en-GB', {
		...options,
		timeZone: 'UTC'
	});
}

export function ArchiveCalendar({
	games,
	today
}: {
	games: UserProfile['playedGames'];
	today: string;
}) {
	const currentMonth = today.slice(0, 7);
	const earliestMonth = games.reduce(
		(earliest, game) =>
			game.date.slice(0, 7) < earliest ? game.date.slice(0, 7) : earliest,
		currentMonth
	);
	const [visibleMonth, setVisibleMonth] = useState(currentMonth);
	const [selectedDate, setSelectedDate] = useState<string | null>(
		() => games.find(game => game.date.startsWith(currentMonth))?.date ?? null
	);
	const gamesByDate = new Map<string, PlayedGame[]>();

	for (const game of games) {
		const dayGames = gamesByDate.get(game.date) ?? [];
		dayGames.push(game);
		gamesByDate.set(game.date, dayGames);
	}

	const monthTitle = formatDate(`${visibleMonth}-01`, {
		month: 'long',
		year: 'numeric'
	});
	const selectedGames = selectedDate
		? (gamesByDate.get(selectedDate) ?? [])
		: [];

	function changeMonth(offset: number) {
		const nextMonth = addMonth(visibleMonth, offset);
		setVisibleMonth(nextMonth);
		setSelectedDate(
			games.find(game => game.date.startsWith(nextMonth))?.date ?? null
		);
	}

	return (
		<div className="flex flex-col gap-6">
			<PaperCard>
				<header className="mb-4 flex flex-wrap items-center justify-between gap-3">
					<h2 className="font-display text-2xl">{monthTitle}</h2>
					<div className="flex gap-2">
						<FillButton
							variant="plain"
							disabled={visibleMonth <= earliestMonth}
							onClick={() => changeMonth(-1)}
						>
							Earlier
						</FillButton>
						<FillButton
							variant="plain"
							disabled={visibleMonth >= currentMonth}
							onClick={() => changeMonth(1)}
						>
							Later
						</FillButton>
					</div>
				</header>

				<div className="grid grid-cols-7 gap-1">
					{weekdays.map(day => (
						<div key={day} className="text-ink-muted pb-1 text-center text-sm">
							{day}
						</div>
					))}
					{monthCells(visibleMonth).map((dateKey, index) => {
						if (!dateKey) {
							return <div key={`empty-${index}`} aria-hidden="true" />;
						}

						const dayGames = gamesByDate.get(dateKey) ?? [];
						const isFuture = dateKey > today;
						const isSelected = dateKey === selectedDate;
						const dayClass = isFuture
							? 'border-transparent text-ink-muted/50'
							: dayGames.length > 0
								? 'border-rule bg-parchment hover:bg-paper'
								: 'border-rule border-dashed text-ink-muted hover:border-accent';

						return (
							<button
								key={dateKey}
								type="button"
								disabled={isFuture}
								aria-pressed={isSelected}
								aria-label={`${formatDate(dateKey, {
									weekday: 'long',
									day: 'numeric',
									month: 'long'
								})}: ${dayGames.length} ${
									dayGames.length === 1 ? 'game' : 'games'
								} played`}
								onClick={() => setSelectedDate(dateKey)}
								className={`flex min-h-14 flex-col items-center justify-center border text-sm transition-colors disabled:cursor-not-allowed ${dayClass} ${
									isSelected
										? 'outline-accent outline-2 outline-offset-1'
										: dateKey === today
											? 'border-accent'
											: ''
								}`}
							>
								<span className="tabular-nums">{Number(dateKey.slice(8))}</span>
								{dayGames.length > 0 && (
									<span className="text-accent text-xs font-semibold tabular-nums">
										{dayGames.length}
									</span>
								)}
							</button>
						);
					})}
				</div>

				<p className="text-ink-muted mt-3 text-sm">
					The number on a date shows how many games you played. Select a date to
					view its results.
				</p>
			</PaperCard>

			<PaperCard>
				<h2 className="font-display mb-4 text-2xl">
					{selectedDate
						? formatDate(selectedDate, {
								weekday: 'long',
								day: 'numeric',
								month: 'long'
							})
						: 'Select a date'}
				</h2>
				{selectedGames.length > 0 ? (
					<InkTable
						columns={['Puzzle', 'Moves', 'Mistakes']}
						rows={selectedGames.map(game => [
							game.puzzle,
							game.moves,
							game.mistakes
						])}
					/>
				) : (
					<p className="text-ink-muted">
						{selectedDate
							? 'You did not play a game on this date.'
							: 'Choose a date on the calendar to see its games.'}
					</p>
				)}
			</PaperCard>
		</div>
	);
}
