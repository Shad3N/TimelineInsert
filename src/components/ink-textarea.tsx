'use client';

import { Textarea, type TextareaProps } from '@headlessui/react';

import { InkField, useClearableControl } from '@/components/ink-field';

type InkTextareaProps = Omit<TextareaProps, 'className'> & {
	label: string;
	variant: 'underlined' | 'outlined';
};

const fadedDashedRulesStyle = {
	backgroundImage:
		'repeating-linear-gradient(to bottom, transparent 0 1.25px, color-mix(in srgb, currentColor 35%, transparent) 1.25px 2.75px, transparent 2.75px 2rem)',
	maskImage:
		'repeating-linear-gradient(to right, #000 0 8.5px, transparent 8.5px 13px)'
};

export function InkTextarea({
	label,
	variant,
	disabled,
	...textareaProps
}: InkTextareaProps) {
	const { reference, clear } = useClearableControl<HTMLTextAreaElement>();
	const isUnderlined = variant === 'underlined';

	return (
		<InkField
			label={label}
			variant={variant}
			disabled={disabled}
			onClear={clear}
		>
			{isUnderlined && (
				<div
					aria-hidden="true"
					style={fadedDashedRulesStyle}
					className="absolute inset-x-0 top-8 bottom-1"
				/>
			)}
			<Textarea
				{...textareaProps}
				ref={reference}
				className={`text-ink relative [field-sizing:content] w-full resize-none bg-transparent font-sans outline-none ${isUnderlined ? 'min-h-25 pb-1 leading-8' : 'min-h-24 px-3 py-2'}`}
			/>
		</InkField>
	);
}
