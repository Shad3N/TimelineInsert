'use client';

import { motion } from 'motion/react';
import { type ReactNode, useEffect, useId, useRef, useState } from 'react';

import { FixedDigits } from '@/components/fixed-digits';
import { formatDuration, formatSigned } from '@/components/game/format';
import { InkHatch } from '@/components/ornaments/strokes/ink-hatch';
import { InkOutline } from '@/components/ornaments/strokes/ink-outline';
import { InkStar } from '@/components/ornaments/symbols/ink-star';
import type {
	GameState,
	PuzzleDifficulty,
	PlacementOutcome,
	CardDifficultyLine,
	ScoreBreakdown,
	ScoreLine
} from '@/game/types';

/** The pin that holds a slip, centred on its top edge. */
export function Pin({ className = '' }: { className?: string }) {
	return (
		<span
			aria-hidden="true"
			className={`bg-accent compact:top-[0.3em] compact:size-[0.6em] absolute top-[0.4em] left-1/2 size-[0.8em] -translate-x-1/2 rounded-full shadow-[inset_-0.1em_-0.1em_0.15em_rgb(0_0_0/0.35),0_0.15em_0.2em_rgb(70_48_12/0.4)] ${className}`}
		/>
	);
}

function Eyebrow({ children }: { children: ReactNode }) {
	return (
		<p className="text-ink-muted text-[0.75em] tracking-widest uppercase">
			{children}
		</p>
	);
}

const difficultyDisplay = {
	easy: {
		label: 'Easy',
		icon: 'icon-[streamline-freehand--smiley-smile-2]',
		color: 'text-correct'
	},
	medium: {
		label: 'Medium',
		icon: 'icon-[streamline-freehand--media-protection-shield]',
		color: 'text-ink'
	},
	hard: {
		label: 'Hard',
		icon: 'icon-[streamline-freehand--delete-skull]',
		color: 'text-accent'
	}
} satisfies Record<
	PuzzleDifficulty,
	{ label: string; icon: string; color: string }
>;

/** The difficulty of the puzzle as an icon and a word, coloured by level. */
function DifficultyMarker({ difficulty }: Pick<GameState, 'difficulty'>) {
	const { label, icon, color } = difficultyDisplay[difficulty];
	return (
		<p
			className={`flex items-center gap-[0.3em] text-[0.75em] tracking-widest uppercase ${color}`}
		>
			<span className={`${icon} size-[1.2em] shrink-0`} />
			<span className="sr-only">Difficulty: </span>
			{label}
		</p>
	);
}

/** The theme of the puzzle, how its dates are compared and its difficulty. */
function PuzzleDetails({
	theme,
	comparisonMode,
	difficulty
}: Pick<GameState, 'theme' | 'comparisonMode' | 'difficulty'>) {
	return (
		<div>
			<div className="flex items-center justify-between gap-[1em]">
				<Eyebrow>Theme</Eyebrow>
				<DifficultyMarker difficulty={difficulty} />
			</div>
			<h1 className="font-display compact:text-[1.35em] flex items-center gap-[0.4em] text-[1.6em] leading-tight">
				<span className="icon-[streamline-freehand--book-bookmark] size-[1em] shrink-0" />
				{theme.label}
			</h1>
			<p className="text-ink-muted compact:mt-[0.2em] mt-[0.4em] flex items-center gap-[0.4em] text-[0.875em]">
				<span className="icon-[streamline-freehand--calendar-date] size-[1.1em] shrink-0" />
				Compared by {comparisonMode === 'year' ? 'year' : 'full date'}
			</p>
		</div>
	);
}

/** A number that drops in with a small bounce each time its value changes. */
function TickingNumber({ value }: { value: number }) {
	return (
		<motion.span
			key={value}
			className="inline-block"
			initial={{ y: '-0.5em', scale: 1.3, opacity: 0 }}
			animate={{ y: 0, scale: 1, opacity: 1 }}
			transition={{ type: 'spring', stiffness: 500, damping: 14 }}
		>
			<FixedDigits>{value}</FixedDigits>
		</motion.span>
	);
}

const hatchColorByType = {
	correct: 'text-correct',
	incorrect: 'text-wrong'
};

/** A small card outline for one move: empty while undecided, hatched in green or red once judged; a card placed quickly carries a clock badge on its top-right corner, in amber for the larger time bonus. */
function MoveCard({
	outcome,
	isAnimated = false
}: {
	outcome?: PlacementOutcome;
	isAnimated?: boolean;
}) {
	const timeBonus = outcome?.type === 'correct' ? outcome.timeBonus : 0;
	return (
		<li className="text-ink relative aspect-[5/7] w-(--move-card-width)">
			<InkOutline strokeWidth={1.25} poolScale={0.3} />
			{outcome && (
				<span
					className={`absolute inset-[2px] overflow-hidden ${hatchColorByType[outcome.type]}`}
				>
					<InkHatch
						order="top-to-bottom"
						fadesOut={false}
						isAnimated={isAnimated}
						strokeDelay={0.06}
						strokeWidth={1.25}
					/>
				</span>
			)}
			{timeBonus > 0 && (
				<motion.span
					className={`bg-parchment absolute top-0 right-0 grid size-[calc(max(0.9rem,calc(var(--move-card-width)*0.9))-2px)] translate-x-[calc(50%-2px)] -translate-y-1/2 place-items-center rounded-full ${timeBonus === 2 ? 'text-gold' : 'text-ink'}`}
					initial={isAnimated ? { opacity: 0, scale: 0.5 } : false}
					animate={{ opacity: 1, scale: 1 }}
					transition={{
						delay: 0.6,
						type: 'spring',
						stiffness: 500,
						damping: 14
					}}
				>
					<span className="icon-[streamline-freehand--time-clock-circle] size-[80%]" />
				</motion.span>
			)}
		</li>
	);
}

const maximumMoveRows = 3;

function ScoreRow({
	label,
	line,
	isSigned = true
}: {
	label: string;
	line: CardDifficultyLine | ScoreLine;
	isSigned?: boolean;
}) {
	const format = isSigned ? formatSigned : String;
	return (
		<tr>
			<th scope="row" className="pr-[1em] text-left font-normal">
				{label}
			</th>
			<td className="pr-[1em] text-right whitespace-nowrap">
				{'pointsEach' in line && `${line.count} × ${format(line.pointsEach)}`}
			</td>
			<td className="text-right">{format(line.subtotal)}</td>
		</tr>
	);
}

/** The time since the first card was revealed, ticking every second until the game ends; zero before the first reveal. */
function DurationFigure({
	startedAt,
	finishedAt
}: Pick<GameState, 'startedAt' | 'finishedAt'>) {
	const [clock, setClock] = useState<{ startedAt: number; now: number }>();

	useEffect(() => {
		if (startedAt === null || finishedAt !== null) return;
		const update = () => setClock({ startedAt, now: Date.now() });
		const initialUpdate = setTimeout(update, 0);
		const interval = setInterval(update, 1000);
		return () => {
			clearTimeout(initialUpdate);
			clearInterval(interval);
		};
	}, [startedAt, finishedAt]);

	const duration =
		startedAt === null
			? 0
			: Math.max(
					0,
					(finishedAt ??
						(clock?.startedAt === startedAt ? clock.now : startedAt)) -
						startedAt
				);

	return (
		<p className="font-display compact:text-[1.35em] flex items-center gap-[0.3em] text-[1.6em] leading-tight">
			<span className="icon-[streamline-freehand--time-stopwatch] size-[0.9em] shrink-0" />
			<span className="sr-only">Duration</span>
			<FixedDigits>{formatDuration(duration)}</FixedDigits>
		</p>
	);
}

/** The score with a star; its breakdown opens in a paper tooltip on hover, keyboard focus and tap. */
function ScoreFigure({ scoreBreakdown }: { scoreBreakdown: ScoreBreakdown }) {
	const tooltipId = useId();
	const root = useRef<HTMLDivElement>(null);
	const [isOpen, setIsOpen] = useState(false);
	const { placed, cardDifficulty, mistakes, fast, veryFast, total } =
		scoreBreakdown;

	useEffect(() => {
		if (!isOpen) return;
		const closeOutside = (event: PointerEvent) => {
			if (!root.current?.contains(event.target as Node)) setIsOpen(false);
		};
		document.addEventListener('pointerdown', closeOutside);
		return () => document.removeEventListener('pointerdown', closeOutside);
	}, [isOpen]);

	return (
		<div
			ref={root}
			className="relative inline-block"
			onPointerEnter={event => event.pointerType === 'mouse' && setIsOpen(true)}
			onPointerLeave={event =>
				event.pointerType === 'mouse' && setIsOpen(false)
			}
		>
			<button
				type="button"
				aria-describedby={tooltipId}
				className="font-display compact:text-[1.35em] flex cursor-help items-center gap-[0.3em] text-[1.6em] leading-tight"
				onFocus={() => setIsOpen(true)}
				onBlur={() => setIsOpen(false)}
				onKeyDown={event => event.key === 'Escape' && setIsOpen(false)}
				onPointerUp={event =>
					event.pointerType !== 'mouse' && setIsOpen(open => !open)
				}
			>
				<InkStar className="size-[0.9em] shrink-0" />
				<span className="sr-only">Score</span>
				<TickingNumber value={total} />
			</button>
			<div
				id={tooltipId}
				role="tooltip"
				hidden={!isOpen}
				className="absolute top-full left-0 z-20 max-w-[calc(100vw-2rem)] pt-[0.4em]"
			>
				<div className="bg-parchment drop-shadow-lift rotate-1 bg-(image:--texture-paper-grain) px-[1em] py-[0.8em] text-[0.875rem] whitespace-nowrap">
					<table className="[font-variant-numeric:lining-nums_tabular-nums]">
						<tbody>
							<ScoreRow
								label="Placed correctly"
								line={placed}
								isSigned={false}
							/>
							<ScoreRow label="Card difficulty" line={cardDifficulty} />
							<ScoreRow label="Mistakes" line={mistakes} />
							{fast.count > 0 && <ScoreRow label="Fast (< 5 s)" line={fast} />}
							{veryFast.count > 0 && (
								<ScoreRow label="Very fast (< 3 s)" line={veryFast} />
							)}
						</tbody>
						<tfoot className="font-bold">
							<tr>
								<th scope="row" colSpan={2} className="pt-[0.4em] text-left">
									Score
								</th>
								<td className="pt-[0.4em] text-right">{total}</td>
							</tr>
						</tfoot>
					</table>
				</div>
			</div>
		</div>
	);
}

/** The score and the game duration, then one card outline per move in order. The row wraps and its cards shrink so it never exceeds a fixed number of lines. */
function ScoreDetails({
	placements,
	scoreBreakdown,
	startedAt,
	finishedAt,
	undecidedCardCount,
	stamp
}: Pick<
	GameState,
	'placements' | 'scoreBreakdown' | 'startedAt' | 'finishedAt'
> & {
	undecidedCardCount: number;
	stamp: ReactNode;
}) {
	const [restoredMoveCount] = useState(placements.length);
	const moveCount = placements.length + undecidedCardCount;
	const correctCount = placements.filter(
		({ type }) => type === 'correct'
	).length;
	const bonusCount = scoreBreakdown.fast.count + scoreBreakdown.veryFast.count;

	return (
		<div className="@container">
			{stamp}
			<div className="flex items-center justify-between gap-[1.2em]">
				<ScoreFigure scoreBreakdown={scoreBreakdown} />
				<DurationFigure startedAt={startedAt} finishedAt={finishedAt} />
			</div>
			<p className="sr-only">{`Placed correctly: ${correctCount}. Mistakes: ${placements.length - correctCount}. Time bonuses: ${bonusCount}.`}</p>
			<ul
				aria-hidden="true"
				style={
					{
						'--moves-per-row': Math.max(
							1,
							Math.ceil(moveCount / maximumMoveRows)
						)
					} as React.CSSProperties
				}
				className="compact:[--move-card-base:0.9em] flex flex-wrap items-start gap-[calc(var(--move-card-width)*0.3)] pt-[0.7em] [--move-card-base:1.1em] [--move-card-width:min(var(--move-card-base),calc(100cqw/(var(--moves-per-row)*1.3)))] empty:hidden"
			>
				{placements.map((outcome, index) => (
					<MoveCard
						key={index}
						outcome={outcome}
						isAnimated={index >= restoredMoveCount}
					/>
				))}
				{Array.from({ length: undecidedCardCount }, (_, index) => (
					<MoveCard key={placements.length + index} />
				))}
			</ul>
		</div>
	);
}

/** Two slips side by side, merged into one pinned slip on narrow screens. A stamp, when given, is pressed onto the score slip. */
export function GameSlips({
	theme,
	comparisonMode,
	difficulty,
	placements,
	scoreBreakdown,
	startedAt,
	finishedAt,
	undecidedCardCount,
	stamp
}: Pick<
	GameState,
	| 'theme'
	| 'comparisonMode'
	| 'difficulty'
	| 'placements'
	| 'scoreBreakdown'
	| 'startedAt'
	| 'finishedAt'
> & {
	undecidedCardCount: number;
	/** Pressed onto the score slip. */
	stamp?: ReactNode;
}) {
	return (
		<section className="max-sm:slip-surface flex flex-wrap items-end justify-between gap-x-[1.5em] gap-y-[0.4em] max-sm:-rotate-1 sm:grid sm:grid-cols-2 sm:items-stretch sm:gap-6">
			<Pin className="sm:hidden" />
			<div className="sm:slip-surface max-sm:contents sm:-rotate-1">
				<Pin className="max-sm:hidden" />
				<PuzzleDetails
					theme={theme}
					comparisonMode={comparisonMode}
					difficulty={difficulty}
				/>
			</div>
			<div className="sm:slip-surface max-sm:min-w-[10em] max-sm:flex-1 sm:rotate-1">
				<Pin className="max-sm:hidden" />
				<ScoreDetails
					placements={placements}
					scoreBreakdown={scoreBreakdown}
					startedAt={startedAt}
					finishedAt={finishedAt}
					undecidedCardCount={undecidedCardCount}
					stamp={stamp}
				/>
			</div>
		</section>
	);
}
