import { readFile, writeFile } from 'node:fs/promises';

import { z } from 'zod';

import { areas } from '@/card-bank/areas';
import type {
	CardDateSource,
	DatePrecision,
	TimelineDate,
	WikidataId
} from '@/types';

const wikidataIdSchema = z
	.string()
	.regex(/^Q\d+$/)
	.transform(id => id as WikidataId);

const propertyIdSchema = z
	.string()
	.regex(/^P\d+$/)
	.transform(id => id as `P${number}`);

const dateSourceSchema: z.ZodType<CardDateSource> = z.union([
	z.object({ type: z.literal('item'), property: propertyIdSchema }),
	z.object({
		type: z.literal('statement'),
		statementProperty: propertyIdSchema,
		statementValue: wikidataIdSchema,
		qualifierProperty: propertyIdSchema
	})
]);

/** One approved card in `data/cards.json`. Dates, descriptions and sitelinks are re-read from Wikidata on import. */
export const bankCardSchema = z.object({
	wikidataItem: wikidataIdSchema,
	dateSource: dateSourceSchema,
	title: z.string().min(1),
	area: z.enum(areas),
	commonsFile: z.string().min(1),
	wikipediaTitle: z.string().min(1)
});

export type BankCard = z.infer<typeof bankCardSchema>;

/** `data/rejected.json`: rejected Wikidata items with the reason. */
export const rejectedSchema = z.record(wikidataIdSchema, z.string());

export type Rejected = Record<WikidataId, string>;

const datePrecisions = [
	'billion-years',
	'hundred-million-years',
	'ten-million-years',
	'million-years',
	'hundred-thousand-years',
	'ten-thousand-years',
	'millennium',
	'century',
	'decade',
	'year',
	'month',
	'day'
] as const satisfies readonly DatePrecision[];

const timelineDateSchema: z.ZodType<TimelineDate> = z.object({
	year: z.number().int(),
	month: z.number().int().optional(),
	day: z.number().int().optional(),
	precision: z.enum(datePrecisions),
	approximate: z.boolean()
});

/** One entry of `data/candidates.json`, a card waiting for review. */
export const candidateSchema = bankCardSchema.extend({
	label: z.string(),
	description: z.string().nullable(),
	date: timelineDateSchema,
	sitelinks: z.number().int(),
	coarse: z.boolean()
});

export type Candidate = z.infer<typeof candidateSchema>;

/** Reads and validates a JSON bank file. */
export async function readBankFile<T>(
	path: string,
	schema: z.ZodType<T>
): Promise<T> {
	return schema.parse(JSON.parse(await readFile(path, 'utf8')));
}

function compareCards(
	first: { area: string; wikidataItem: string },
	second: { area: string; wikidataItem: string }
): number {
	return (
		first.area.localeCompare(second.area) ||
		first.wikidataItem.localeCompare(second.wikidataItem)
	);
}

function isCardList(
	value: unknown
): value is { area: string; wikidataItem: string }[] {
	return (
		Array.isArray(value) &&
		value.every(
			entry =>
				typeof entry === 'object' &&
				entry !== null &&
				'area' in entry &&
				'wikidataItem' in entry
		)
	);
}

/**
 * Writes a bank file as tab-indented JSON with a final newline. Lists of cards are
 * sorted by area, then Wikidata item, so diffs stay small.
 */
export async function writeBankFile(
	path: string,
	value: unknown
): Promise<void> {
	const sorted = isCardList(value) ? value.toSorted(compareCards) : value;
	await writeFile(path, `${JSON.stringify(sorted, null, '\t')}\n`, 'utf8');
}
