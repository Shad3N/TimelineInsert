import type { ComponentProps } from 'react';

/**
 * A parchment note that slides out from under the element it is anchored to,
 * with a slight overshoot and tilt. Rendered as the panel of a Headless UI
 * popup that has `transition`, so it takes the popup's open and close state.
 */
export function SlideOutNote({
	children,
	...props
}: Omit<ComponentProps<'div'>, 'className'>) {
	return (
		<div
			{...props}
			className="group min-w-40 overflow-visible! pt-3 transition-opacity duration-400 outline-none [clip-path:inset(0_-3rem_-3rem_-3rem)] data-closed:opacity-0 data-enter:ease-[steps(1,start)] data-leave:ease-[steps(1,end)]"
		>
			<div className="bg-parchment drop-shadow-lift origin-top rotate-2 bg-[url('/textures/paper-grain.svg')] transition-transform duration-400 group-data-closed:-translate-y-[calc(100%+0.75rem)] group-data-closed:-rotate-3 group-data-enter:ease-[cubic-bezier(0.34,1.8,0.64,1)] group-data-leave:ease-in">
				{children}
			</div>
		</div>
	);
}
