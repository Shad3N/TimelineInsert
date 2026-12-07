import { ComparisonChart } from '@/components/game/end-screen/comparison-chart';
import { formatDuration } from '@/components/game/format';
import { PaperCard } from '@/components/surfaces/paper-card';
import type { EndScreenStats, GameKind, PlayerComparison } from '@/game/types';

const playerGroupByKind: Record<GameKind, string> = {
	daily: 'Players today',
	weekly: 'Players this week',
	archive: 'Players while it was open'
};

/** The player's score and time set against everyone who played the puzzle. */
export function Comparison({
	own,
	players,
	kind
}: Pick<EndScreenStats, 'own'> & {
	players: PlayerComparison;
	kind: GameKind;
}) {
	const { durationCurve, beatenScorePercent, beatenTimePercent } = players;
	const score = own.score.total;
	return (
		<PaperCard>
			<h2 className="font-display text-2xl">
				{playerGroupByKind[kind]}: {players.playerCount.toLocaleString('en')}
			</h2>
			<div className="mt-4 grid gap-8 md:grid-cols-2">
				<section>
					<h3 className="font-display text-xl">Score</h3>
					<ComparisonChart
						heights={players.scoreCounts.toReversed()}
						from={players.scoreCounts.length - 1}
						to={0}
						median={players.medianScore}
						own={score}
						record={players.bestScore}
						recordLabel="Best"
						isRecord={score >= players.bestScore}
						formatValue={String}
						description="Scores of all players"
						summary={{
							recordText: 'Best score of all players, well played.',
							beatenPercent: beatenScorePercent,
							beatenText: `Strong score, ahead of ${beatenScorePercent} % of players.`,
							plainText: `You scored higher than ${beatenScorePercent} % of players.`
						}}
					/>
				</section>
				<section>
					<h3 className="font-display text-xl">Time</h3>
					<ComparisonChart
						heights={durationCurve.map(({ density }) => density)}
						from={durationCurve[0]!.durationMilliseconds}
						to={durationCurve.at(-1)!.durationMilliseconds}
						median={players.medianDurationMilliseconds}
						own={own.durationMilliseconds}
						record={players.fastestDurationMilliseconds}
						recordLabel="Fastest"
						isRecord={
							own.durationMilliseconds <= players.fastestDurationMilliseconds
						}
						formatValue={formatDuration}
						description="Game durations of all players"
						summary={{
							recordText: 'Fastest time of all players, well done.',
							beatenPercent: beatenTimePercent,
							beatenText: `Quick work, ahead of ${beatenTimePercent} % of players.`,
							plainText: `You were faster than ${beatenTimePercent} % of players.`
						}}
					/>
				</section>
			</div>
		</PaperCard>
	);
}
