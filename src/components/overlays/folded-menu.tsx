import { Menu, MenuButton, MenuItem, MenuItems } from '@headlessui/react';

import { SlipButton } from '@/components/buttons/slip-button';
import { SlideOutNote } from '@/components/overlays/slide-out-note';

const ROW_CLASS =
	'font-display text-ink data-focus:text-accent data-disabled:faded-ink block w-full cursor-pointer px-5 py-2 text-left text-lg';

export type FoldedMenuItem = {
	label: string;
	onSelect: () => void;
	disabled?: boolean;
};

/**
 * A parchment note tucked under its trigger. Opening shoves the note down out
 * from under the trigger with a slight overshoot and tilt; closing slides it
 * back in. The note is clipped at the trigger's bottom edge while it moves.
 */
export function FoldedMenu({
	label,
	items,
	disabled
}: {
	label: string;
	disabled?: boolean;
	items: FoldedMenuItem[];
}) {
	return (
		<Menu>
			<MenuButton as={SlipButton} disabled={disabled}>
				{label}
			</MenuButton>
			<MenuItems as={SlideOutNote} anchor="bottom start" transition>
				{items.map(({ label: itemLabel, onSelect, disabled: itemDisabled }) => (
					<MenuItem key={itemLabel} disabled={itemDisabled}>
						<button onClick={onSelect} className={ROW_CLASS}>
							{itemLabel}
						</button>
					</MenuItem>
				))}
			</MenuItems>
		</Menu>
	);
}
