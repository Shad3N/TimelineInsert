'use client';

import { Input, type InputProps } from '@headlessui/react';

import { InkField, type InkFieldVariant } from '@/components/form/ink-field';

type InkInputProps = Omit<InputProps, 'className'> & {
	label: string;
	variant: InkFieldVariant;
};

export function InkInput({
	label,
	variant,
	disabled,
	...inputProps
}: InkInputProps) {
	return (
		<InkField<HTMLInputElement>
			label={label}
			variant={variant}
			disabled={disabled}
		>
			{reference => (
				<Input
					{...inputProps}
					ref={reference}
					className={`text-ink w-full bg-transparent font-sans outline-none ${variant === 'underlined' ? 'pb-2' : 'px-3 py-2'}`}
				/>
			)}
		</InkField>
	);
}
