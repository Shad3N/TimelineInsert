import type { BankCard } from '@/card-bank/bank-file';
import { cardIdFor } from '@/card-bank/card-id';
import type { UUID, WikidataId } from '@/types';

/**
 * What an import does: every card in the file is written (new, changed or brought back),
 * and every imported card in the database that left the file and is not retired yet gets
 * retired. Cards an admin made by hand have no Wikidata item and are never touched.
 */
export function planImport(
	fileCards: readonly BankCard[],
	databaseCards: readonly {
		id: UUID;
		retiredAt: Date | null;
		wikidataItem: WikidataId | null;
	}[]
): { upsert: BankCard[]; retire: UUID[] } {
	const fileIds = new Set(
		fileCards.map(card => cardIdFor(card.wikidataItem, card.dateSource))
	);
	return {
		upsert: [...fileCards],
		retire: databaseCards
			.filter(
				card =>
					card.wikidataItem !== null &&
					!fileIds.has(card.id) &&
					card.retiredAt === null
			)
			.map(card => card.id)
	};
}
