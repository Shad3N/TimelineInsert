import { z } from 'zod';

import { areas } from '@/card-bank/areas';

export const titleMaxLength = 120;

/** What the edit form sends; shared by the form and the server action. */
export const cardEditSchema = z.object({
	title: z
		.string()
		.trim()
		.min(1, 'Enter a title')
		.max(titleMaxLength, `Keep the title under ${titleMaxLength} characters`),
	area: z.enum(areas, 'Choose an area'),
	commonsFile: z
		.string()
		.transform(file =>
			file
				.trim()
				.replace(/^File:/i, '')
				.trim()
		)
		.pipe(
			z
				.string()
				.min(1, 'Enter a Wikimedia Commons file name')
				.regex(
					/^[^#<>[\]{}|]+$/,
					'A Commons file name cannot contain # < > [ ] { } or |'
				)
		)
});

export type CardEditInput = z.input<typeof cardEditSchema>;

export type CardEditFieldErrors = Partial<Record<keyof CardEditInput, string>>;

export type ActionResult =
	| { ok: true; id: string }
	| { ok: false; message?: string; fieldErrors?: CardEditFieldErrors };
