import type { ComponentProps } from 'react';

export function SlipButton({ children, ...props }: ComponentProps<'button'>) {
	return (
		<button
			{...props}
			className="group font-display disabled:faded-ink cursor-pointer text-lg"
		>
			<span className="bg-parchment glued-paper-strip block h-3 drop-shadow-[0_1px_1.4px_rgb(70_48_12/0.32)]" />
			<span className="bg-parchment paper-flap group-[:enabled:hover]:drop-shadow-lift block origin-top [transform:perspective(20rem)_rotateX(14deg)] px-5 pt-1 pb-2 drop-shadow-[0_16px_14px_rgb(70_48_12/0.4)] transition duration-100 group-[:enabled:active]:[transform:none] group-[:enabled:active]:drop-shadow-[0_1px_1.4px_rgb(70_48_12/0.32)] group-[:enabled:active]:duration-150 group-[:enabled:hover]:[transform:none] group-[:enabled:hover]:duration-500">
				{children}
			</span>
		</button>
	);
}
