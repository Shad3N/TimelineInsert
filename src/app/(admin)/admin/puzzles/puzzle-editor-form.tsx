'use client';

import Link from 'next/link';
import {
	Fragment,
	useActionState,
	useRef,
	useState,
	type PointerEvent as ReactPointerEvent
} from 'react';
import { createPortal } from 'react-dom';

import { savePuzzleAction } from '@/admin/puzzles/actions';
import {
	maxPuzzleCardCount,
	type AdminPuzzleKind
} from '@/admin/puzzles/dates';
import type { PuzzleEditorCard } from '@/admin/puzzles/queries';
import { areas } from '@/card-bank/areas';
import { eras } from '@/card-bank/format';
import { getCardImageUrl } from '@/card-bank/image-url';
import { FillButton } from '@/components/buttons/fill-button';
import { InkInput } from '@/components/form/ink-input';
import { formatYear, TimelineCard } from '@/components/timeline-card';
import type { DatePrecision, UUID } from '@/types';

import { PuzzleGenerateForm } from './puzzle-generate-form';

/* oxlint-disable jsx-a11y/no-noninteractive-element-interactions -- Dragging supplements the keyboard-accessible Add, Remove, and reorder controls. */
type DraggedCard = { source: 'pool' | 'selected'; cardId: UUID };
type PointerDragSession = DraggedCard & {
	pointerId: number;
	startX: number;
	startY: number;
	active: boolean;
};
type DragTarget = { type: 'selected'; index: number } | { type: 'pool' } | null;

const dragThreshold = 6;

function categoryLabel(value: string) {
	return value
		.split('-')
		.map(word => word[0]!.toUpperCase() + word.slice(1))
		.join(' ');
}

function initialScope(
	themeId: string | undefined,
	selectedCards: { id: UUID; title: string }[],
	candidates: PuzzleEditorCard[]
) {
	const themeParts = /^area:([^:]+):era:([^:]+)$/.exec(themeId ?? '');
	const themeArea = areas.find(area => area === themeParts?.[1]);
	const themeEra = eras.find(era => era === themeParts?.[2]);
	if (themeArea && themeEra) return { area: themeArea, era: themeEra };

	const selected = selectedCards
		.map(card => candidates.find(candidate => candidate.id === card.id))
		.filter((card): card is PuzzleEditorCard => card !== undefined);
	const allSelectedFound = selected.length === selectedCards.length;
	const area =
		allSelectedFound &&
		selected.length > 0 &&
		selected.every(card => card.area === selected[0]!.area)
			? selected[0]!.area
			: '';
	const era =
		allSelectedFound &&
		selected.length > 0 &&
		selected.every(card => card.era === selected[0]!.era)
			? selected[0]!.era
			: '';
	return { area, era };
}

export function PuzzleEditorForm({
	puzzleId,
	kind,
	date,
	themeId,
	selectedCards,
	candidates
}: {
	puzzleId?: UUID;
	kind: AdminPuzzleKind;
	date: string;
	themeId?: string;
	selectedCards: {
		id: UUID;
		title: string;
		precision: DatePrecision;
	}[];
	candidates: PuzzleEditorCard[];
}) {
	const [state, action, isPending] = useActionState(savePuzzleAction, {});
	const [selectedIds, setSelectedIds] = useState<UUID[]>(
		selectedCards.map(card => card.id)
	);
	const [scope] = useState(() =>
		initialScope(themeId, selectedCards, candidates)
	);
	const [area, setArea] = useState(scope.area);
	const [era, setEra] = useState(scope.era);
	const [query, setQuery] = useState('');
	const [draggedCard, setDraggedCard] = useState<DraggedCard | null>(null);
	const [dropIndex, setDropIndex] = useState<number | null>(null);
	const [dragPosition, setDragPosition] = useState({ x: 0, y: 0 });
	const dragSessionRef = useRef<PointerDragSession | null>(null);
	const selectedSet = new Set(selectedIds);
	const cardsById = new Map(candidates.map(card => [card.id, card]));
	const selectedTitles = new Map(
		selectedCards.map(card => [card.id, card.title])
	);
	const dragPreviewCard = draggedCard
		? cardsById.get(draggedCard.cardId)
		: undefined;
	const isInScope = (card: PuzzleEditorCard | undefined) =>
		Boolean(card?.area === area && card.era === era);
	const selectedOutsideScope = selectedIds.filter(
		id => !isInScope(cardsById.get(id))
	);
	const filteredPool =
		area && era
			? candidates.filter(
					card => !card.retired && card.area === area && card.era === era
				)
			: [];
	const needle = query.trim().toLocaleLowerCase();
	const availablePool = filteredPool.filter(card => !selectedSet.has(card.id));
	const poolMatches = availablePool.filter(
		card =>
			!needle ||
			`${card.title} ${card.area} ${card.dateLabel}`
				.toLocaleLowerCase()
				.includes(needle)
	);
	const visibleSelectedIds = selectedIds.filter(
		id => draggedCard?.source !== 'selected' || id !== draggedCard.cardId
	);

	function moveCard(index: number, direction: -1 | 1) {
		setSelectedIds(previous => {
			const next = [...previous];
			const target = index + direction;
			if (target < 0 || target >= next.length) return previous;
			[next[index], next[target]] = [next[target]!, next[index]!];
			return next;
		});
	}

	function dropTargetAt(x: number, y: number): DragTarget {
		const target = document.elementFromPoint(x, y);
		const slot = target?.closest<HTMLElement>('[data-selected-drop-index]');
		if (slot) {
			const index = Number(slot.dataset['selectedDropIndex']);
			if (Number.isInteger(index)) return { type: 'selected', index };
		}

		const row = target?.closest<HTMLElement>('[data-selected-index]');
		if (row) {
			const index = Number(row.dataset['selectedIndex']);
			const bounds = row.getBoundingClientRect();
			if (Number.isInteger(index)) {
				return {
					type: 'selected',
					index: index + (y > bounds.top + bounds.height / 2 ? 1 : 0)
				};
			}
		}

		if (target?.closest('[data-selected-list]')) {
			return {
				type: 'selected',
				index: selectedIds.length - (draggedCard?.source === 'selected' ? 1 : 0)
			};
		}
		if (target?.closest('[data-card-pool]')) return { type: 'pool' };
		return null;
	}

	function beginPointerDrag(
		event: ReactPointerEvent<HTMLElement>,
		source: DraggedCard['source'],
		cardId: UUID
	) {
		if (event.button !== 0 || !event.isPrimary) return;
		if (
			event.target instanceof Element &&
			event.target.closest('button, a, input, select, textarea')
		) {
			return;
		}
		event.preventDefault();
		dragSessionRef.current = {
			source,
			cardId,
			pointerId: event.pointerId,
			startX: event.clientX,
			startY: event.clientY,
			active: false
		};
		event.currentTarget.setPointerCapture(event.pointerId);
	}

	function movePointerDrag(event: ReactPointerEvent<HTMLElement>) {
		const session = dragSessionRef.current;
		if (!session || session.pointerId !== event.pointerId) return;
		if (
			!session.active &&
			Math.hypot(
				event.clientX - session.startX,
				event.clientY - session.startY
			) < dragThreshold
		) {
			return;
		}

		if (!session.active) {
			session.active = true;
			setDraggedCard({ source: session.source, cardId: session.cardId });
		}
		setDragPosition({ x: event.clientX, y: event.clientY });
		const target = dropTargetAt(event.clientX, event.clientY);
		setDropIndex(target?.type === 'selected' ? target.index : null);
	}

	function finishPointerDrag(event: ReactPointerEvent<HTMLElement>) {
		const session = dragSessionRef.current;
		if (!session || session.pointerId !== event.pointerId) return;

		if (session.active) {
			const target = dropTargetAt(event.clientX, event.clientY);
			if (target?.type === 'selected') {
				if (session.source === 'pool') {
					const card = availablePool.find(
						candidate => candidate.id === session.cardId
					);
					if (card) {
						setSelectedIds(previous => {
							if (
								previous.includes(card.id) ||
								previous.length >= maxPuzzleCardCount
							) {
								return previous;
							}
							const next = [...previous];
							next.splice(Math.min(target.index, next.length), 0, card.id);
							return next;
						});
					}
				} else {
					setSelectedIds(previous => {
						if (!previous.includes(session.cardId)) return previous;
						const next = previous.filter(id => id !== session.cardId);
						next.splice(Math.min(target.index, next.length), 0, session.cardId);
						return next;
					});
				}
			} else if (target?.type === 'pool' && session.source === 'selected') {
				setSelectedIds(previous =>
					previous.filter(id => id !== session.cardId)
				);
			}
		}

		dragSessionRef.current = null;
		setDraggedCard(null);
		setDropIndex(null);
	}

	function cancelPointerDrag(event: ReactPointerEvent<HTMLElement>) {
		if (dragSessionRef.current?.pointerId !== event.pointerId) return;
		dragSessionRef.current = null;
		setDraggedCard(null);
		setDropIndex(null);
	}

	return (
		<div className="grid items-start gap-6 lg:grid-cols-2">
			{draggedCard &&
				createPortal(
					<div
						aria-hidden="true"
						className="pointer-events-none fixed top-0 left-0 z-50 w-48 opacity-90"
						style={{
							left: dragPosition.x,
							top: dragPosition.y,
							transform: 'translate(-50%, -50%)'
						}}
					>
						{dragPreviewCard ? (
							<TimelineCard
								card={dragPreviewCard}
								era={dragPreviewCard.era}
								variant="placed"
								imageSource={getCardImageUrl(dragPreviewCard.image.id)}
							/>
						) : (
							<div className="bg-parchment border-rule border p-4">
								{selectedTitles.get(draggedCard.cardId) ?? draggedCard.cardId}
							</div>
						)}
					</div>,
					document.body
				)}
			<div className="flex min-w-0 flex-col gap-5">
				<section className="border-rule flex flex-wrap items-center justify-between gap-4 border p-4">
					<div>
						<h2 className="font-display text-xl">
							Generate from the card bank
						</h2>
						<p className="text-ink-muted text-sm">
							{puzzleId
								? 'Replace this puzzle with a generated set.'
								: 'Create a generated set, then edit it if you want.'}
						</p>
					</div>
					<PuzzleGenerateForm
						kind={kind}
						date={date}
						label={puzzleId ? 'Regenerate' : 'Generate'}
						openGeneratedPuzzle={!puzzleId}
						showPageLoading
					/>
				</section>

				<form action={action} className="flex flex-col gap-5">
					<input type="hidden" name="kind" value={kind} />
					<input type="hidden" name="date" value={date} />
					{puzzleId && <input type="hidden" name="puzzleId" value={puzzleId} />}
					{selectedIds.map(id => (
						<input key={id} type="hidden" name="cardId" value={id} />
					))}

					<section className="border-rule flex flex-col gap-4 border p-4">
						<h2 className="font-display text-xl">Puzzle filters</h2>
						<div className="grid gap-5 sm:grid-cols-2">
							<label className="font-display flex flex-col gap-1 text-sm">
								Area
								<select
									name="area"
									value={area}
									onChange={event => setArea(event.target.value)}
									required
									className="border-rule bg-parchment border-b-2 px-1 py-2 font-sans text-base"
								>
									<option value="">Choose an area</option>
									{areas.map(option => (
										<option key={option} value={option}>
											{categoryLabel(option)}
										</option>
									))}
								</select>
							</label>
							<label className="font-display flex flex-col gap-1 text-sm">
								Era
								<select
									name="era"
									value={era}
									onChange={event => setEra(event.target.value)}
									required
									className="border-rule bg-parchment border-b-2 px-1 py-2 font-sans text-base"
								>
									<option value="">Choose an era</option>
									{eras.map(option => (
										<option key={option} value={option}>
											{categoryLabel(option)}
										</option>
									))}
								</select>
							</label>
						</div>
					</section>

					{selectedOutsideScope.length > 0 && (
						<p role="alert" className="text-accent">
							{selectedOutsideScope.length} selected{' '}
							{selectedOutsideScope.length === 1 ? 'card is' : 'cards are'}{' '}
							outside this theme. Remove them or change the area and era before
							saving.
						</p>
					)}

					<section className="border-rule flex flex-col gap-3 border p-4">
						<div>
							<h2 className="font-display text-xl">
								Selected set ({selectedIds.length}/{maxPuzzleCardCount})
							</h2>
							<p className="text-ink-muted text-sm">
								Drag any row to reorder or insert a card. Use the arrow controls
								to reorder with the keyboard. The first card is the dated
								starting card.
							</p>
						</div>
						<ol
							data-selected-list
							className="divide-rule max-h-96 divide-y overflow-y-auto"
						>
							{selectedIds.map((id, index) => {
								const card = cardsById.get(id);
								const title = card?.title ?? selectedTitles.get(id) ?? id;
								const isBeingDragged =
									draggedCard?.source === 'selected' &&
									draggedCard.cardId === id;
								const visibleIndex = visibleSelectedIds.indexOf(id);
								return (
									<Fragment key={id}>
										{!isBeingDragged && (
											<li
												aria-hidden="true"
												data-selected-drop-index={visibleIndex}
												className="h-2 list-none border-0"
											>
												<div
													className={`border-t-2 ${draggedCard && dropIndex === visibleIndex ? 'border-accent' : 'border-transparent'}`}
												/>
											</li>
										)}
										<li
											data-selected-index={
												visibleIndex < 0 ? undefined : visibleIndex
											}
											aria-hidden={isBeingDragged}
											className={`flex flex-wrap items-center justify-between gap-3 py-3 ${isBeingDragged ? 'pointer-events-none h-0 max-h-0 min-h-0 overflow-hidden border-0 p-0 opacity-0' : 'cursor-grab active:cursor-grabbing'}`}
											onPointerDown={event =>
												beginPointerDrag(event, 'selected', id)
											}
											onPointerMove={movePointerDrag}
											onPointerUp={finishPointerDrag}
											onPointerCancel={cancelPointerDrag}
										>
											<span>
												<span className="font-display text-ink-muted mr-2 text-sm">
													{visibleIndex === 0
														? 'Starting card'
														: `Card ${visibleIndex}`}
												</span>
												{title}
												{card && (
													<span className="text-ink-muted text-sm">
														{' '}
														· {formatYear(card.date)}
													</span>
												)}
												{card?.retired && (
													<span className="text-accent ml-2 text-xs">
														retired
													</span>
												)}
												{!isInScope(card) && (
													<span className="text-accent ml-2 text-xs">
														outside theme
													</span>
												)}
											</span>
											<span className="flex items-center gap-3">
												<button
													type="button"
													aria-label={`Move ${title} up`}
													disabled={index === 0}
													onClick={() => moveCard(index, -1)}
													className="text-accent enabled:hover:text-ink disabled:faded-ink cursor-pointer transition-colors disabled:cursor-default"
												>
													↑
												</button>
												<button
													type="button"
													aria-label={`Move ${title} down`}
													disabled={index === selectedIds.length - 1}
													onClick={() => moveCard(index, 1)}
													className="text-accent enabled:hover:text-ink disabled:faded-ink cursor-pointer transition-colors disabled:cursor-default"
												>
													↓
												</button>
												<button
													type="button"
													onClick={() =>
														setSelectedIds(previous =>
															previous.filter(cardId => cardId !== id)
														)
													}
													className="text-accent hover:text-ink cursor-pointer underline underline-offset-2 transition-colors"
												>
													Remove
												</button>
											</span>
										</li>
									</Fragment>
								);
							})}
							<li
								aria-hidden="true"
								data-selected-drop-index={visibleSelectedIds.length}
								className="h-2 list-none border-0"
							>
								<div
									className={`border-t-2 ${draggedCard && dropIndex === visibleSelectedIds.length ? 'border-accent' : 'border-transparent'}`}
								/>
							</li>
						</ol>
					</section>

					{state.error && (
						<p role="alert" className="text-accent">
							{state.error}
						</p>
					)}
					<div className="flex flex-wrap items-center gap-4">
						<FillButton
							type="submit"
							name="intent"
							value="draft"
							variant="plain"
							disabled={
								isPending || !area || !era || selectedOutsideScope.length > 0
							}
						>
							{isPending ? 'Working…' : 'Save draft'}
						</FillButton>
						<FillButton
							type="submit"
							name="intent"
							value="publish"
							variant="accented"
							disabled={
								isPending || !area || !era || selectedOutsideScope.length > 0
							}
						>
							{isPending ? 'Working…' : 'Publish'}
						</FillButton>
					</div>
				</form>
			</div>

			<section className="border-rule flex min-w-0 flex-col gap-3 border p-4">
				<div>
					<h2 className="font-display text-xl">
						Available card pool ({availablePool.length})
					</h2>
					<p className="text-ink-muted text-sm">
						Drag a row into the selected set to add it, or use Add. Selected
						cards are kept out of this pool; drag a selected row here to remove
						it.
					</p>
				</div>
				<InkInput
					label="Search this card pool"
					variant="underlined"
					type="search"
					value={query}
					onChange={event => setQuery(event.target.value)}
				/>
				<ul
					data-card-pool
					className={`divide-rule max-h-[42rem] min-h-16 divide-y overflow-y-auto ${draggedCard?.source === 'selected' ? 'border-accent border-2' : ''}`}
				>
					{!area || !era ? (
						<li className="text-ink-muted p-3">
							Choose an area and era to browse cards.
						</li>
					) : filteredPool.length < 2 ? (
						<li className="text-accent p-3">
							Fewer than two active cards with images match this theme.{' '}
							<Link
								href="/admin/cards"
								className="underline underline-offset-2"
							>
								Manage cards
							</Link>
						</li>
					) : poolMatches.length > 0 ? (
						poolMatches.map(card => {
							const isBeingDragged =
								draggedCard?.source === 'pool' &&
								draggedCard.cardId === card.id;
							return (
								<li
									key={card.id}
									aria-hidden={isBeingDragged}
									className={`flex flex-wrap items-center justify-between gap-2 py-2 ${isBeingDragged ? 'pointer-events-none h-0 max-h-0 min-h-0 overflow-hidden border-0 p-0 opacity-0' : 'cursor-grab active:cursor-grabbing'}`}
									onPointerDown={event => {
										if (selectedIds.length >= maxPuzzleCardCount) return;
										beginPointerDrag(event, 'pool', card.id);
									}}
									onPointerMove={movePointerDrag}
									onPointerUp={finishPointerDrag}
									onPointerCancel={cancelPointerDrag}
								>
									<span>
										{card.title}{' '}
										<span className="text-ink-muted text-sm">
											· {card.dateLabel}
										</span>
									</span>
									<button
										type="button"
										disabled={selectedIds.length >= maxPuzzleCardCount}
										onClick={() =>
											setSelectedIds(previous => [...previous, card.id])
										}
										className="text-accent enabled:hover:text-ink disabled:faded-ink cursor-pointer underline underline-offset-2 transition-colors disabled:cursor-not-allowed"
									>
										Add
									</button>
								</li>
							);
						})
					) : (
						<li className="text-ink-muted p-3">
							{availablePool.length === 0
								? 'All matching cards are already in the selected set.'
								: 'No available cards match the search.'}
						</li>
					)}
				</ul>
			</section>
		</div>
	);
}
