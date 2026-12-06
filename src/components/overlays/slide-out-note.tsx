import type { ComponentProps } from 'react';

/**
 * A parchment note that grows out of the footprint of the element it is anchored to
 * and shrinks back into it, with a slight overshoot and tilt. Rendered as the panel of a Headless UI
 * popup that has `transition`, so it takes the popup's open and close state.
 */
export function SlideOutNote({
	children,
	...props
}: Omit<ComponentProps<'div'>, 'className'>) {
	return (
		<div
			{...props}
			className="group min-w-40 overflow-visible! pt-3 transition-[clip-path,opacity] outline-none [clip-path:inset(0_-3rem_-3rem_-3rem)] data-closed:opacity-0 data-closed:[clip-path:inset(0_100%_100%_0)] data-enter:duration-450 data-enter:ease-[cubic-bezier(0.34,1.5,0.64,1),steps(1,start)] data-leave:duration-250 data-leave:ease-[cubic-bezier(0.5,0,0.75,0),steps(1,end)]"
		>
			<div className="bg-parchment origin-top rotate-2 bg-(image:--texture-paper-grain) shadow-[0_10px_28px_rgb(70_48_12/0.32)] transition-transform group-data-closed:-translate-y-3 group-data-closed:-rotate-3 group-data-enter:duration-450 group-data-enter:ease-[cubic-bezier(0.34,1.8,0.64,1)] group-data-leave:duration-250 group-data-leave:ease-in">
				{children}
			</div>
		</div>
	);
}
