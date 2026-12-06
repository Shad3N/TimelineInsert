import type { ReactNode } from 'react';

import { Pin } from '@/components/game/game-slips';
import { InkCard } from '@/components/surfaces/ink-card';
import { InkTable } from '@/components/surfaces/ink-table';
import { PaperCard } from '@/components/surfaces/paper-card';
import {
	achievements as achievementConfig,
	rarities
} from '@/game/achievements';
import type { ProfileData } from '@/user/mock-page-data';

type ProfileContentProps =
	| { loading: true }
	| {
			displayName: string;
			data?: ProfileData;
			loading?: boolean;
			error?: string;
	  };

const statNoteRotations = ['-rotate-2', 'rotate-1', '-rotate-1', 'rotate-2'];

export function ProfileContent(props: ProfileContentProps) {
	const authLoading = 'loading' in props;
	const isLoading = authLoading || props.loading === true;
	const displayName = authLoading ? null : props.displayName;
	const data = authLoading ? undefined : props.data;
	const error = authLoading ? undefined : props.error;
	const stats = data
		? [
				{ label: 'Played', value: data.stats.played },
				{ label: 'Day streak', value: data.stats.dayStreak },
				{ label: 'Best streak', value: data.stats.bestStreak },
				{ label: 'First-try rate', value: `${data.stats.firstTryRate} %` }
			]
		: ['Played', 'Day streak', 'Best streak', 'First-try rate'].map(label => ({
				label,
				value: isLoading ? undefined : '—'
			}));
	const achievements =
		data?.achievements ??
		(isLoading ? Array.from({ length: 3 }, () => null) : []);
	const historyRows: ReactNode[][] = data
		? data.recentGames.map(game => [
				formatShortDate(game.date),
				game.puzzle,
				game.moves,
				game.mistakes
			])
		: isLoading
			? Array.from({ length: 4 }, () => [
					<SkeletonBlock key="date" className="h-4 w-12" />,
					<SkeletonBlock key="puzzle" className="h-4 w-24" />,
					<SkeletonBlock key="moves" className="h-4 w-8" />,
					<SkeletonBlock key="mistakes" className="h-4 w-8" />
				])
			: [];

	return (
		<div
			aria-live={isLoading ? 'polite' : undefined}
			aria-busy={isLoading}
			className="flex flex-col gap-8"
		>
			{isLoading && <span className="sr-only">Loading profile</span>}
			<header>
				{displayName ? (
					<h2 className="font-display text-2xl">
						{displayName}&apos;s archive of days
					</h2>
				) : (
					<SkeletonBlock className="h-7 w-56" />
				)}
			</header>
			{error && <p role="alert">{error}</p>}

			<ul className="flex flex-wrap gap-6">
				{stats.map((stat, index) => (
					<li
						key={stat.label}
						className={`slip-surface min-w-[8em] flex-1 max-sm:basis-[calc(50%-0.75rem)] ${statNoteRotations[index % statNoteRotations.length]}`}
					>
						<Pin />
						<p className="text-3xl tabular-nums">
							{stat.value ?? <SkeletonBlock className="h-9 w-12" />}
						</p>
						<p className="text-ink-muted font-sans text-sm">{stat.label}</p>
					</li>
				))}
			</ul>

			<PaperCard>
				<h2 className="font-display mb-4 text-2xl">Achievements</h2>
				<ul className="grid gap-4 sm:grid-cols-3">
					{achievements.map((achievement, index) => (
						<li key={achievement?.id ?? `loading-${index}`}>
							<InkCard>
								{achievement ? (
									<>
										<p className="flex items-center gap-2 text-xl">
											<span
												className={`${achievementConfig[achievement.id].icon} ${rarities[achievementConfig[achievement.id].rarity].color} size-6 shrink-0`}
											/>
											{achievementConfig[achievement.id].title}
										</p>
										<p
											className={`font-sans text-sm tracking-widest uppercase ${rarities[achievementConfig[achievement.id].rarity].color}`}
										>
											{rarities[achievementConfig[achievement.id].rarity].label}
										</p>
										<p className="font-sans text-base leading-snug">
											{achievementConfig[achievement.id].description}
										</p>
										<p className="text-ink-muted mt-2 font-sans text-sm">
											Earned {achievement.earnedOn}
										</p>
									</>
								) : (
									<>
										<SkeletonBlock className="h-6 w-32" />
										<SkeletonBlock className="mt-2 h-8 w-full" />
										<SkeletonBlock className="mt-2 h-4 w-20" />
									</>
								)}
							</InkCard>
						</li>
					))}
				</ul>
			</PaperCard>

			<PaperCard>
				<h2 className="font-display mb-4 text-2xl">Recent games</h2>
				<InkTable
					columns={['Date', 'Puzzle', 'Moves', 'Mistakes']}
					rows={historyRows}
				/>
			</PaperCard>
		</div>
	);
}

function formatShortDate(date: string) {
	return new Date(`${date}T12:00:00Z`).toLocaleDateString('en-GB', {
		day: 'numeric',
		month: 'short',
		timeZone: 'UTC'
	});
}

function SkeletonBlock({ className }: { className: string }) {
	return (
		<span
			aria-hidden="true"
			className={`bg-rule/30 block animate-pulse ${className}`}
		/>
	);
}
