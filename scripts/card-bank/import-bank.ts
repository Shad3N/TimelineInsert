import { randomUUID } from 'node:crypto';

import { eq } from 'drizzle-orm';

import type { BankCard } from '@/card-bank/bank-file';
import { cardIdFor } from '@/card-bank/card-id';
import type { CommonsImage } from '@/card-bank/commons/commons';
import { limitConcurrency } from '@/card-bank/commons/limit-concurrency';
import { cards, images } from '@/database/schema';
import type { AppDatabase } from '@/database/test-database';
import type { CardDateSource, WikidataId } from '@/types';
import type { CatalogueEntry } from '@/wikidata/catalogue-types';

export type ImportDependencies = {
	/** Dated facts of the given items, as `parseCatalogueRows` returns them. */
	fetchEntries: (items: WikidataId[]) => Promise<CatalogueEntry[]>;
	/** The image and its credit, or `null` when the file is not freely licensed. */
	fetchImage: (
		file: string
	) => Promise<{ image: CommonsImage; webp: Buffer } | null>;
	/** Opening paragraph of each Wikipedia article, keyed by title; missing titles have none. */
	fetchLeads: (titles: string[]) => Promise<Map<string, string>>;
};

export type ImportSummary = {
	inserted: number;
	updated: number;
	/** Cards whose Wikidata fields and lead are already up to date; nothing is written. */
	unchanged: number;
	skipped: { item: WikidataId; reason: string }[];
};

/**
 * Fields that come from Wikidata and Wikipedia; the import refreshes them on cards
 * already in the bank.
 */
type WikidataFields = Pick<
	typeof cards.$inferInsert,
	| 'year'
	| 'month'
	| 'day'
	| 'precision'
	| 'approximate'
	| 'description'
	| 'sitelinks'
	| 'summary'
>;

function wikidataFields(
	entry: CatalogueEntry,
	summary: string | null
): WikidataFields {
	return {
		year: entry.date.year,
		month: entry.date.month ?? null,
		day: entry.date.day ?? null,
		precision: entry.date.precision,
		approximate: entry.date.approximate,
		description: entry.description,
		sitelinks: entry.sitelinks,
		summary
	};
}

/** Whether a stored card already holds these Wikidata fields. */
function isUpToDate(
	stored: typeof cards.$inferSelect,
	fields: WikidataFields
): boolean {
	return Object.entries(fields).every(
		([column, value]) => stored[column as keyof WikidataFields] === value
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
 * Seeds the bank: cards from the file that are not in the database yet are inserted with
 * their images. The database is the source of truth for cards already there: only their
 * Wikidata fields (date, description, sitelinks) and Wikipedia lead are refreshed, while the title, area,
 * image and retirement an admin set are never changed, and no card is retired.
 */
export async function importBank(
	database: AppDatabase,
	bankCards: readonly BankCard[],
	dependencies: ImportDependencies
): Promise<ImportSummary> {
	const storedById = new Map(
		(await database.select().from(cards)).map(card => [card.id, card])
	);
	const isStored = (card: BankCard) =>
		storedById.has(cardIdFor(card.wikidataItem, card.dateSource));
	const summary: ImportSummary = {
		inserted: 0,
		updated: 0,
		unchanged: 0,
		skipped: []
	};

	const entries = await dependencies.fetchEntries([
		...new Set(bankCards.map(card => card.wikidataItem))
	]);
	const leads = await dependencies.fetchLeads([
		...new Set(bankCards.map(card => card.wikipediaTitle))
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
			bankCards
				.filter(
					card =>
						!isStored(card) &&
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

	for (const card of bankCards) {
		const entry = entryByFact.get(factKey(card.wikidataItem, card.dateSource));
		if (!entry) {
			summary.skipped.push({
				item: card.wikidataItem,
				reason: 'date not found on Wikidata'
			});
			continue;
		}
		const id = cardIdFor(card.wikidataItem, card.dateSource);
		const stored = storedById.get(id);
		// A lead Wikipedia did not return keeps the stored one.
		const fields = wikidataFields(
			entry,
			leads.get(card.wikipediaTitle) ?? stored?.summary ?? null
		);
		if (stored) {
			if (isUpToDate(stored, fields)) {
				summary.unchanged++;
			} else {
				await database
					.update(cards)
					.set({ ...fields, updatedAt: new Date() })
					.where(eq(cards.id, id));
				summary.updated++;
			}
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
		await database.insert(cards).values({
			id,
			...fields,
			title: card.title,
			area: card.area,
			wikidataItem: card.wikidataItem,
			dateSource: card.dateSource,
			wikipediaTitle: card.wikipediaTitle,
			imageId
		});
		summary.inserted++;
	}
	return summary;
}
