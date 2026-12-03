'use client';

import { Input, type InputProps } from '@headlessui/react';

import { InkField, useClearableControl } from '@/components/ink-field';

type InkInputProps = Omit<InputProps, 'className'> & {
	label: string;
	variant: 'underlined' | 'outlined';
};

export function InkInput({
	label,
	variant,
	disabled,
	...inputProps
}: InkInputProps) {
	const { reference, clear } = useClearableControl<HTMLInputElement>();

	return (
		<InkField
			label={label}
			variant={variant}
			disabled={disabled}
			onClear={clear}
		>
			<Input
				{...inputProps}
				ref={reference}
				className={`text-ink w-full bg-transparent font-sans outline-none ${variant === 'underlined' ? 'pb-2' : 'px-3 py-2'}`}
			/>
		</InkField>
	);
}
