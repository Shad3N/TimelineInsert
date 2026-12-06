'use client';

import { useEffect, useRef, useState } from 'react';

import './play-area.css';

const momentumFriction = 0.95;
const momentumStopSpeed = 0.1;

/** Whether the element's content is wider than the element itself, kept current as either is resized. */
function useHorizontalOverflow(element: HTMLElement | null) {
	const [isOverflowing, setIsOverflowing] = useState(false);

	useEffect(() => {
		if (!element?.firstElementChild) return;
		const observer = new ResizeObserver(() =>
			setIsOverflowing(element.scrollWidth > element.clientWidth)
		);
		observer.observe(element);
		observer.observe(element.firstElementChild);
		return () => observer.disconnect();
	}, [element]);

	return isOverflowing;
}

/** The cloth surface the timeline lies on. When the timeline band overflows, a mouse drag on empty cloth pans it sideways and keeps gliding briefly on release. */
export function PlayArea({
	isHoldingCard,
	children
}: {
	isHoldingCard: boolean;
	children: React.ReactNode;
}) {
	const glide = useRef(0);
	const playAreaElement = useRef<HTMLDivElement>(null);
	const [band, setBand] = useState<HTMLElement | null>(null);
	const isOverflowing = useHorizontalOverflow(band);

	useEffect(() => {
		if (isHoldingCard) cancelAnimationFrame(glide.current);
	}, [isHoldingCard]);

	useEffect(() => {
		setBand(
			playAreaElement.current?.querySelector<HTMLElement>(
				'[data-timeline-band]'
			) ?? null
		);
	}, []);

	function startPan(event: React.PointerEvent<HTMLDivElement>) {
		const playArea = event.currentTarget;
		const band = playArea.querySelector<HTMLElement>('[data-timeline-band]');
		const target = event.target as Element;
		cancelAnimationFrame(glide.current);
		if (
			isHoldingCard ||
			!isOverflowing ||
			event.pointerType !== 'mouse' ||
			event.button !== 0 ||
			!band?.contains(target) ||
			target.closest('.timeline-card')
		)
			return;

		let lastX = event.clientX;
		let lastTime = event.timeStamp;
		let velocity = 0;
		playArea.dataset['panning'] = '';
		band.setPointerCapture(event.pointerId);

		const move = (moveEvent: PointerEvent) => {
			const deltaX = moveEvent.clientX - lastX;
			band.scrollLeft -= deltaX;
			velocity = -deltaX / Math.max(moveEvent.timeStamp - lastTime, 1);
			lastX = moveEvent.clientX;
			lastTime = moveEvent.timeStamp;
		};
		const end = (endEvent: PointerEvent) => {
			band.removeEventListener('pointermove', move);
			band.removeEventListener('pointerup', end);
			band.removeEventListener('pointercancel', end);
			delete playArea.dataset['panning'];
			const stale = endEvent.timeStamp - lastTime > 80;
			let speed = stale ? 0 : velocity * 16;
			const step = () => {
				band.scrollLeft += speed;
				speed *= momentumFriction;
				if (Math.abs(speed) > momentumStopSpeed)
					glide.current = requestAnimationFrame(step);
			};
			step();
		};
		band.addEventListener('pointermove', move);
		band.addEventListener('pointerup', end);
		band.addEventListener('pointercancel', end);
	}

	return (
		<div
			ref={playAreaElement}
			className="play-area isolate"
			data-holding={isHoldingCard ? '' : undefined}
			data-overflowing={isOverflowing ? '' : undefined}
			onPointerDown={startPan}
		>
			{children}
		</div>
	);
}
