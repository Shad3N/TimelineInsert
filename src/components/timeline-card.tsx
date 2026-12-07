import type { MotionStyle } from 'motion/react';
import * as motion from 'motion/react-client';
import type { ComponentProps, CSSProperties } from 'react';

import { StampSeal } from '@/components/ornaments/symbols/stamp-seal';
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
	/** Style of the gloss overlay, where the era's light effects read their light and motion variables. */
	glossStyle?: MotionStyle;
};

const wearOutlineCount = 4;

const compactNumber = new Intl.NumberFormat('en', { notation: 'compact' });

function hashOf(id: string) {
	return Array.from(id).reduce(
		(sum, character) => sum + character.charCodeAt(0),
		0
	);
}

/** The wear of a card, fixed by its id: one of its torn outlines and the percentage offsets of its ink-wear mask. */
function wearAttributesOf(id: string) {
	const hash = hashOf(id);
	return {
		'data-wear': hash % wearOutlineCount,
		'style': {
			'--wear-mask-x': `${(hash * 37) % 100}%`,
			'--wear-mask-y': `${(hash * 61) % 100}%`
		} as CSSProperties
	};
}

export function formatYear({ year }: Pick<TimelineDate, 'year'>) {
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
	glossStyle,
	children,
	...props
}: CardShellProps) {
	const { style, ...wear } = wearAttributesOf(cardId);
	return (
		<div
			{...props}
			{...wear}
			style={{ ...style, ...props.style }}
			className="timeline-card"
			data-era={era}
			data-variant={variant}
			data-feedback={feedback}
		>
			<div className="timeline-card-shadow" />
			<div className="timeline-card-body">
				{children}
				<motion.div className="timeline-card-gloss" style={glossStyle} />
			</div>
		</div>
	);
}

/** Only the shadow of a card, drawn in the card's outline and sized like the card. */
export function TimelineCardShadow({
	cardId,
	era,
	shadow
}: Pick<CardShellProps, 'cardId' | 'era'> & {
	/** CSS drop-shadow value that replaces the era's. */
	shadow: string;
}) {
	const { style, ...wear } = wearAttributesOf(cardId);
	return (
		<div
			{...wear}
			style={{ ...style, '--card-shadow': shadow } as CSSProperties}
			className="timeline-card"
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

/** Event card face, drawn in the skin of the given era and sized by `--card-width`. */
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

/** Face of an event card without content, framed like a real face; `children` are drawn over the empty frame. */
export function TimelineCardBlank({
	children,
	...props
}: Omit<CardShellProps, 'variant'>) {
	return (
		<CardShell variant="hand" {...props}>
			<div className="timeline-card-frame">
				<div className="timeline-card-content" />
				{children}
			</div>
		</CardShell>
	);
}

/** Face-down side of an event card, in the same era skin and torn outline as its face. */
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
