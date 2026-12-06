'use client';

import {
	Listbox,
	ListboxButton,
	ListboxOption,
	ListboxOptions
} from '@headlessui/react';

import { SlipButton } from '@/components/buttons/slip-button';
import { InkOutline } from '@/components/ornaments/strokes/ink-outline';
import { CheckMark } from '@/components/ornaments/symbols/check-mark';
import { SlideOutNote } from '@/components/overlays/slide-out-note';

export type InkSelectOption = {
	value: string;
	label: string;
	disabled?: boolean;
};

type InkSelectProps = {
	options: InkSelectOption[];
	value?: string[];
	defaultValue?: string[];
	onChange?: (value: string[]) => void;
	placeholder?: string;
	disabled?: boolean;
};

export function InkSelect({
	options,
	placeholder = 'Select',
	disabled,
	...listboxProps
}: InkSelectProps) {
	return (
		<Listbox {...listboxProps} multiple disabled={disabled}>
			<ListboxButton as={SlipButton}>
				{({ value }) => (
					<span>
						{options
							.filter(option => value.includes(option.value))
							.map(option => option.label)
							.join(', ') || placeholder}
					</span>
				)}
			</ListboxButton>
			<ListboxOptions as={SlideOutNote} anchor="bottom start" transition>
				{options.map(({ value, label, disabled: optionDisabled }) => (
					<ListboxOption
						key={value}
						value={value}
						disabled={optionDisabled}
						className="group font-display text-ink data-focus:text-accent data-disabled:faded-ink flex w-full cursor-pointer items-center gap-3 px-5 py-2 text-lg"
					>
						{({ selected }) => (
							<>
								<span className="relative size-5 shrink-0">
									<InkOutline strokeWidth={1.2} poolScale={0.5} />
									<CheckMark
										isDrawn={selected}
										className="absolute inset-0 size-full overflow-visible"
									/>
								</span>
								{label}
							</>
						)}
					</ListboxOption>
				))}
			</ListboxOptions>
		</Listbox>
	);
}
