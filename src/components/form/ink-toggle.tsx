'use client';

import { Checkbox, Field, Label } from '@headlessui/react';
import type { ReactNode } from 'react';

import { InkOutline } from '@/components/ornaments/strokes/ink-outline';
import { CheckMark } from '@/components/ornaments/symbols/check-mark';

type InkToggleProps = {
	children: ReactNode;
	checked?: boolean;
	disabled?: boolean;
	defaultChecked?: boolean;
	onChange?: (checked: boolean) => void;
};

export function InkToggle({
	children,
	disabled,
	...checkboxProps
}: InkToggleProps) {
	return (
		<Field disabled={disabled} className="font-display flex items-center gap-3">
			<Checkbox
				{...checkboxProps}
				className="group text-accent data-disabled:faded-ink relative size-6 shrink-0 cursor-pointer"
			>
				{({ checked }) => (
					<>
						<InkOutline strokeWidth={1.2} poolScale={0.5} />
						<CheckMark
							isDrawn={checked}
							className="absolute inset-0 size-full overflow-visible opacity-0 group-data-checked:opacity-100 group-[:not([data-disabled]):hover]:opacity-100"
						/>
					</>
				)}
			</Checkbox>
			<Label className="data-disabled:faded-ink cursor-pointer">
				{children}
			</Label>
		</Field>
	);
}
