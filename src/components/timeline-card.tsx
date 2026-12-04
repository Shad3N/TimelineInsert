import type { MotionStyle } from 'motion/react';
import type { ComponentProps, CSSProperties } from 'react';

import { StampSeal } from '@/components/ornaments/stamp-seal';
import type { Era } from '@/game/eras';
import type { HandCard } from '@/game/types';
import type { TimelineCard as TimelineCardData, TimelineDate } from '@/types';

import './timeline-card.css';

export type CardVariant = 'hand' | 'placed' | 'anchor';
export type CardFeedback = 'correct' | 'miss';
type CardShellProps = Omit<ComponentProps<'div'>, 'className'> & {
	cardId: TimelineCardData['id'];
	/** The skin of the card; 'mixed' is the vellum card used across eras. */
	era: Era | 'mixed';
	variant: CardVariant | 'back';
	feedback?: CardFeedback;
	/** Accepted for callers that pass light and motion variables; the plain card draws no light effects. */
	glossStyle?: MotionStyle;
};

const compactNumber = new Intl.NumberFormat('en', { notation: 'compact' });

function formatYear({ year }: TimelineDate) {
	const magnitude = Math.abs(year);
	const text =
		magnitude >= 1_000_000
			? compactNumber.format(magnitude)
			: String(magnitude);
	return year < 0 ? `${text} BCE` : text;
}

function CardShell({
	cardId,
	era,
	variant,
	feedback,
	glossStyle: _glossStyle,
	children,
	...props
}: CardShellProps) {
	return (
		<div
			{...props}
			className="timeline-card"
			data-card-id={cardId}
			data-era={era}
			data-variant={variant}
			data-feedback={feedback}
		>
			<div className="timeline-card-shadow" />
			<div className="timeline-card-body">
				{children}
			</div>
		</div>
	);
}

/** Only the shadow of a card, sized like the card. */
export function TimelineCardShadow({
	cardId,
	era,
	shadow
}: Pick<CardShellProps, 'cardId' | 'era'> & {
	/** CSS drop-shadow value that replaces the default. */
	shadow: string;
}) {
	return (
		<div
			style={{ '--card-shadow': shadow } as CSSProperties}
			className="timeline-card"
			data-card-id={cardId}
			data-era={era}
		>
			<div className="timeline-card-shadow" />
		</div>
	);
}

/** Corner tab showing the card's year, or a question mark while the date is hidden. */
function YearTab({ date }: { date: TimelineDate | null }) {
	return (
		<span className="timeline-card-year-tab font-display">
			{date ? formatYear(date) : '?'}
		</span>
	);
}

/** Event card face, sized by `--card-width`. */
export function TimelineCard({
	card,
	imageSource,
	variant,
	...props
}: Omit<CardShellProps, 'cardId' | 'variant' | 'children'> & {
	card: HandCard & Partial<Pick<TimelineCardData, 'date'>>;
	variant: CardVariant;
	imageSource: string;
}) {
	const { author, license, sourceUrl } = card.image;
	return (
		<CardShell cardId={card.id} variant={variant} {...props}>
			<div className="timeline-card-frame">
				<div className="timeline-card-content">
					<div className="timeline-card-image">
						{/* eslint-disable-next-line @next/next/no-img-element */}
						<img src={imageSource} alt="" draggable={false} />
					</div>
					<div className="timeline-card-caption">
						<h3 className="timeline-card-title font-display">{card.title}</h3>
					</div>
				</div>
				<YearTab date={variant === 'hand' ? null : (card.date ?? null)} />
			</div>
			<a
				className="timeline-card-credit"
				href={sourceUrl}
				target="_blank"
				rel="noreferrer"
			>
				Image: {author}, {license}
			</a>
		</CardShell>
	);
}

/** Face-down side of an event card, with the same size as its face. */
export function TimelineCardBack(
	props: Omit<CardShellProps, 'variant' | 'children'>
) {
	return (
		<CardShell variant="back" {...props}>
			<div className="timeline-card-back">
				<StampSeal className="timeline-card-seal" />
			</div>
		</CardShell>
	);
}
