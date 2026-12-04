import { randomUUID } from 'node:crypto';

import { eq, inArray } from 'drizzle-orm';

import type { BankCard } from '@/card-bank/bank-file';
import { cardIdFor } from '@/card-bank/card-id';
import { cards, images } from '@/database/schema';
import type { AppDatabase } from '@/database/test-database';
import type { CardDateSource, UUID, WikidataId } from '@/types';
import type { CatalogueEntry } from '@/wikidata/catalogue-types';

import type { CommonsImage } from './commons';
import { limitConcurrency } from './limit-concurrency';
import { planImport } from './plan-import';

export type ImportDependencies = {
	/** Dated facts of the given items, as `parseCatalogueRows` returns them. */
	fetchEntries: (items: WikidataId[]) => Promise<CatalogueEntry[]>;
	/** The image and its credit, or `null` when the file is not freely licensed. */
	fetchImage: (
		file: string
	) => Promise<{ image: CommonsImage; webp: Buffer } | null>;
};

export type ImportSummary = {
	inserted: number;
	updated: number;
	/** Cards already stored exactly as the file and Wikidata give them; nothing is written. */
	unchanged: number;
	retired: number;
	skipped: { item: WikidataId; reason: string }[];
};

type CardValues = Omit<
	typeof cards.$inferInsert,
	'id' | 'createdAt' | 'updatedAt'
>;

/** Whether a stored card already holds every value the import would write. */
function isUnchanged(
	stored: typeof cards.$inferSelect,
	values: CardValues
): boolean {
	return Object.entries(values).every(([column, value]) =>
		column === 'dateSource'
			? JSON.stringify(stored.dateSource) === JSON.stringify(value)
			: stored[column as keyof CardValues] === value
	);
}

/** At most this many image downloads run at once, as Wikimedia asks. */
const parallelDownloads = 2;

function factKey(item: WikidataId, dateSource: CardDateSource): string {
	return JSON.stringify([
		item,
		dateSource.type === 'item'
			? [dateSource.property]
			: [
					dateSource.statementProperty,
					dateSource.statementValue,
					dateSource.qualifierProperty
				]
	]);
}

/**
 * Writes the approved cards and their images into the database. Dates, descriptions and
 * sitelinks are read again from Wikidata; an image is downloaded only when no stored image
 * has its Commons file. Cards are never deleted: cards that left the file are retired.
 */
export async function importBank(
	database: AppDatabase,
	bankCards: readonly BankCard[],
	dependencies: ImportDependencies
): Promise<ImportSummary> {
	const storedCards = await database.select().from(cards);
	const plan = planImport(bankCards, storedCards);
	const storedById = new Map(storedCards.map(card => [card.id, card]));
	const summary: ImportSummary = {
		inserted: 0,
		updated: 0,
		unchanged: 0,
		retired: 0,
		skipped: []
	};

	const entries = await dependencies.fetchEntries([
		...new Set(plan.upsert.map(card => card.wikidataItem))
	]);
	const entryByFact = new Map(
		entries.map(entry => [factKey(entry.item, entry.dateSource), entry])
	);

	const imageIdByFile = new Map(
		(
			await database
				.select({ id: images.id, commonsFile: images.commonsFile })
				.from(images)
		).map(image => [image.commonsFile, image.id])
	);
	const missingFiles = [
		...new Set(
			plan.upsert
				.filter(card =>
					entryByFact.has(factKey(card.wikidataItem, card.dateSource))
				)
				.map(card => card.commonsFile)
				.filter(file => !imageIdByFile.has(file))
		)
	];
	const failedDownloads = new Map<string, string>();
	await limitConcurrency(missingFiles, parallelDownloads, async file => {
		let result: Awaited<ReturnType<ImportDependencies['fetchImage']>>;
		try {
			result = await dependencies.fetchImage(file);
		} catch (error) {
			failedDownloads.set(file, `image download failed: ${String(error)}`);
			return;
		}
		if (!result) {
			return;
		}
		// Stored right away, so a later failure does not lose downloaded images.
		const id = randomUUID();
		await database.insert(images).values({
			id,
			data: result.webp,
			author: result.image.author,
			license: result.image.license,
			sourceUrl: result.image.sourceUrl,
			commonsFile: file
		});
		imageIdByFile.set(file, id);
	});

	for (const card of plan.upsert) {
		const entry = entryByFact.get(factKey(card.wikidataItem, card.dateSource));
		if (!entry) {
			summary.skipped.push({
				item: card.wikidataItem,
				reason: 'date not found on Wikidata'
			});
			continue;
		}
		const imageId = imageIdByFile.get(card.commonsFile);
		if (!imageId) {
			summary.skipped.push({
				item: card.wikidataItem,
				reason:
					failedDownloads.get(card.commonsFile) ??
					'image is not freely licensed'
			});
			continue;
		}
		const id = cardIdFor(card.wikidataItem, card.dateSource);
		const values: CardValues = {
			title: card.title,
			description: entry.description,
			year: entry.date.year,
			month: entry.date.month ?? null,
			day: entry.date.day ?? null,
			precision: entry.date.precision,
			approximate: entry.date.approximate,
			area: card.area,
			sitelinks: entry.sitelinks,
			wikidataItem: card.wikidataItem,
			dateSource: card.dateSource,
			wikipediaTitle: card.wikipediaTitle,
			imageId,
			retiredAt: null
		};
		const stored = storedById.get(id);
		if (stored && isUnchanged(stored, values)) {
			summary.unchanged++;
		} else if (stored) {
			await database
				.update(cards)
				.set({ ...values, updatedAt: new Date() })
				.where(eq(cards.id, id));
			summary.updated++;
		} else {
			await database.insert(cards).values({ id, ...values });
			summary.inserted++;
		}
	}

	if (plan.retire.length > 0) {
		await database
			.update(cards)
			.set({ retiredAt: new Date() })
			.where(inArray(cards.id, plan.retire as UUID[]));
		summary.retired = plan.retire.length;
	}
	return summary;
}
