'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useTransition } from 'react';
import { Controller, useForm } from 'react-hook-form';

import { updateCard } from '@/admin/cards/actions';
import {
	type CardEditFieldErrors,
	type CardEditInput,
	cardEditSchema
} from '@/admin/cards/schemas';
import { areas } from '@/card-bank/areas';
import { FillButton } from '@/components/buttons/fill-button';
import { InkInput } from '@/components/form/ink-input';
import { showToast } from '@/components/overlays/ink-toast';

function FieldError({ message }: { message?: string }) {
	return message ? (
		<p role="alert" className="text-accent text-sm">
			{message}
		</p>
	) : null;
}

/** Edits the title, area and image of a card; the server checks everything again. */
export function CardEditForm({
	id,
	defaults
}: {
	id: string;
	defaults: CardEditInput;
}) {
	const [isPending, startTransition] = useTransition();
	const {
		control,
		register,
		handleSubmit,
		setError,
		reset,
		formState: { errors, isDirty }
	} = useForm<CardEditInput>({
		resolver: zodResolver(cardEditSchema),
		defaultValues: defaults
	});

	const onSubmit = handleSubmit(values =>
		startTransition(async () => {
			const result = await updateCard(id, values);
			if (result.ok) {
				// The saved values become the new baseline, so the form is clean again.
				reset(values);
				showToast('Card saved');
				return;
			}
			for (const [field, message] of Object.entries(result.fieldErrors ?? {})) {
				setError(field as keyof CardEditFieldErrors, { message });
			}
			if (result.message) {
				showToast(result.message);
			}
		})
	);

	return (
		<form onSubmit={onSubmit} className="flex flex-col gap-5" noValidate>
			<div>
				<Controller
					control={control}
					name="title"
					render={({ field }) => (
						<InkInput
							label="Title"
							variant="underlined"
							name={field.name}
							value={field.value}
							onChange={field.onChange}
							onBlur={field.onBlur}
							invalid={Boolean(errors.title)}
						/>
					)}
				/>
				<FieldError message={errors.title?.message} />
			</div>
			<label className="font-display flex flex-col gap-1 text-sm">
				Area
				<select
					{...register('area')}
					className="border-rule bg-parchment border-b-2 px-1 py-1 font-sans text-base"
				>
					{areas.map(area => (
						<option key={area} value={area}>
							{area}
						</option>
					))}
				</select>
				<FieldError message={errors.area?.message} />
			</label>
			<div>
				<Controller
					control={control}
					name="commonsFile"
					render={({ field }) => (
						<InkInput
							label="Image (Wikimedia Commons file name)"
							variant="underlined"
							name={field.name}
							value={field.value}
							onChange={field.onChange}
							onBlur={field.onBlur}
							invalid={Boolean(errors.commonsFile)}
						/>
					)}
				/>
				<FieldError message={errors.commonsFile?.message} />
			</div>
			<div>
				<FillButton
					variant="accented"
					type="submit"
					disabled={isPending || !isDirty}
				>
					{isPending ? 'Saving…' : 'Save'}
				</FillButton>
			</div>
		</form>
	);
}
