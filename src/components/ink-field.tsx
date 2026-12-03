'use client';

import { Field, Label } from '@headlessui/react';
import { useRef, type ReactNode } from 'react';

import { InkOutline } from '@/components/ornaments/ink-outline';
import { InkUnderline } from '@/components/ornaments/ink-underline';

/** Gives a ref for a text control and a function that empties it as if the user had erased it, notifying change listeners and returning focus to it. */
export function useClearableControl<
	Control extends HTMLInputElement | HTMLTextAreaElement
>() {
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
	return { reference, clear };
}

type InkFieldProps = {
	label: string;
	variant: 'underlined' | 'outlined';
	disabled?: boolean;
	onClear: () => void;
	children: ReactNode;
};

/** Frames a text control as a hand-inked field: a dotted box with the label above, or a signing line with a clear button and the label beneath. */
export function InkField({
	label,
	variant,
	disabled,
	onClear,
	children
}: InkFieldProps) {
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
						onClick={onClear}
						className="font-display cursor-pointer text-lg disabled:cursor-default"
					>
						×
					</button>
				)}
				{children}
			</div>
			{isUnderlined && labelElement}
		</Field>
	);
}
