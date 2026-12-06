'use client';

import { Field, Label } from '@headlessui/react';
import { type ReactNode, type RefObject, useRef } from 'react';

import { InkOutline } from '@/components/ornaments/strokes/ink-outline';
import { InkUnderline } from '@/components/ornaments/strokes/ink-underline';

export type InkFieldVariant = 'underlined' | 'outlined';

/** Frames a text control as a hand-inked field: a dotted box with the label above, or a signing line with a clear button and the label beneath. `children` renders the control, which must take the given ref; the clear button empties it as if the user had erased it, notifying change listeners and returning focus to it. */
export function InkField<
	Control extends HTMLInputElement | HTMLTextAreaElement
>({
	label,
	variant,
	disabled,
	children
}: {
	label: string;
	variant: InkFieldVariant;
	disabled?: boolean;
	children: (reference: RefObject<Control | null>) => ReactNode;
}) {
	const reference = useRef<Control>(null);
	const clear = () => {
		const control = reference.current;
		if (!control) return;
		Object.getOwnPropertyDescriptor(
			Object.getPrototypeOf(control),
			'value'
		)?.set?.call(control, '');
		control.dispatchEvent(new Event('input', { bubbles: true }));
		control.focus();
	};
	const isUnderlined = variant === 'underlined';
	const labelElement = (
		<Label className="font-display text-ink-muted text-sm">{label}</Label>
	);

	return (
		<Field
			disabled={disabled}
			className="data-disabled:faded-ink flex flex-col gap-1"
		>
			{!isUnderlined && labelElement}
			<div className="text-ink focus-within:text-accent relative flex items-baseline gap-2 transition-colors">
				{isUnderlined ? (
					<InkUnderline />
				) : (
					<InkOutline dotted strokeWidth={2} />
				)}
				{isUnderlined && (
					<button
						type="button"
						aria-label="Clear"
						disabled={disabled}
						onClick={clear}
						className="font-display cursor-pointer text-lg disabled:cursor-default"
					>
						×
					</button>
				)}
				{children(reference)}
			</div>
			{isUnderlined && labelElement}
		</Field>
	);
}
