import Link from 'next/link';

import { signInHref } from '@/auth/return-path';
import { FixedDigits } from '@/components/fixed-digits';
import { formatDuration, formatSigned } from '@/components/game/format';
import { InkCard } from '@/components/surfaces/ink-card';
import { InkTable } from '@/components/surfaces/ink-table';
import { PaperCard } from '@/components/surfaces/paper-card';
import type { EndScreenStats, ScoreLine } from '@/game/types';

function pluralize(count: number, singular: string, plural: string) {
	return `${count} ${count === 1 ? singular : plural}`;
}

function Tile({
	label,
	value,
	detail
}: {
	label: string;
	value: string;
	detail: string;
}) {
	return (
		<InkCard>
			<p className="text-ink-muted font-sans text-sm">{label}</p>
			<p className="text-3xl">
				<FixedDigits>{value}</FixedDigits>
			</p>
			<p className="text-ink-muted font-sans text-sm">{detail}</p>
		</InkCard>
	);
}

function AccountNudge() {
	return (
		<InkCard>
			<p className="text-ink-muted font-sans text-sm">Streak</p>
			<p className="font-sans text-base leading-snug">
				<Link
					href={`${signInHref('/profile')}&mode=register`}
					className="text-accent underline"
				>
					Create an account
				</Link>{' '}
				to keep a streak and play the archive.
			</p>
		</InkCard>
	);
}

function breakdownRow(label: string, line: ScoreLine, isSigned: boolean) {
	const format = isSigned ? formatSigned : String;
	return [
		label,
		`${line.count} × ${format(line.pointsEach)}`,
		format(line.subtotal)
	];
}

/** The player's own result: score, accuracy, time and streak, then the score breakdown. A player who is not signed in gets a nudge in place of the streak. */
export function OwnStats({
	own,
	streak,
	showsStreak
}: Pick<EndScreenStats, 'own' | 'streak'> & { showsStreak: boolean }) {
	const { score, cardCount, firstTryCardIds, mistakeCount } = own;
	const bonusLines = [
		['Fast (< 5 s)', score.fast],
		['Very fast (< 3 s)', score.veryFast]
	] as const;
	return (
		<PaperCard>
			<h2 className="font-display text-2xl">Your game</h2>
			<ul className="mt-4 grid auto-rows-fr grid-cols-[repeat(auto-fit,minmax(8rem,1fr))] gap-4 *:*:h-full">
				<li>
					<Tile
						label="Score"
						value={String(score.total)}
						detail={`${pluralize(score.placed.count, 'card', 'cards')} placed`}
					/>
				</li>
				<li>
					<Tile
						label="Accuracy"
						value={`${firstTryCardIds.length} / ${cardCount}`}
						detail={`first try, ${pluralize(mistakeCount, 'mistake', 'mistakes')}`}
					/>
				</li>
				<li>
					<Tile
						label="Time"
						value={formatDuration(own.durationMilliseconds)}
						detail={`${formatDuration(own.averageMillisecondsPerCard)} per card`}
					/>
				</li>
				{streak && showsStreak && (
					<li>
						<Tile
							label="Streak"
							value={pluralize(streak.current, 'day', 'days')}
							detail={`Best: ${pluralize(streak.best, 'day', 'days')}`}
						/>
					</li>
				)}
				{!streak && (
					<li>
						<AccountNudge />
					</li>
				)}
			</ul>
			<h3 className="font-display mt-6 mb-2 text-xl">Score breakdown</h3>
			<InkTable
				columns={['Source', 'Cards', 'Points']}
				rows={[
					breakdownRow('Placed correctly', score.placed, false),
					[
						'Card difficulty',
						pluralize(score.cardDifficulty.count, 'card', 'cards'),
						formatSigned(score.cardDifficulty.subtotal)
					],
					breakdownRow('Mistakes', score.mistakes, true),
					...bonusLines
						.filter(([, line]) => line.count > 0)
						.map(([label, line]) => breakdownRow(label, line, true)),
					[
						<strong key="label">Score</strong>,
						'',
						<strong key="total">{score.total}</strong>
					]
				]}
			/>
		</PaperCard>
	);
}
