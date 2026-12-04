import { z } from 'zod';

import { type Area, areas } from '@/card-bank/areas';
import {
	type BankCard,
	bankCardSchema,
	type Candidate,
	candidateSchema,
	readBankFile,
	type Rejected,
	rejectedSchema,
	writeBankFile
} from '@/card-bank/bank-file';
import type { WikidataId } from '@/types';

const wikidataIdSchema = z
	.string()
	.regex(/^Q\d+$/)
	.transform(id => id as WikidataId);

/** `data/review/<area>.json`: the decisions on one area's candidates. */
export const areaReviewSchema = z.object({
	accept: z.array(wikidataIdSchema),
	reject: z.record(wikidataIdSchema, z.string()),
	titles: z.record(wikidataIdSchema, z.string().min(1))
});

export type AreaReview = z.infer<typeof areaReviewSchema>;

/**
 * Applies a review to the bank: accepted candidates become bank cards (replacing an earlier
 * card of the same item), with title overrides; rejections are added with their reasons.
 *
 * @throws {Error} When an item is both accepted and rejected, or is not among the candidates.
 */
export function applyReview(
	review: AreaReview,
	candidates: readonly Candidate[],
	bank: { cards: readonly BankCard[]; rejected: Rejected }
): { cards: BankCard[]; rejected: Rejected } {
	const candidateByItem = new Map(
		candidates.map(candidate => [candidate.wikidataItem, candidate])
	);
	const rejectedItems = Object.keys(review.reject) as WikidataId[];
	for (const item of [...review.accept, ...rejectedItems]) {
		if (!candidateByItem.has(item)) {
			throw new Error(`${item} is not a candidate`);
		}
	}
	const conflict = review.accept.find(item =>
		Object.hasOwn(review.reject, item)
	);
	if (conflict) {
		throw new Error(`${conflict} is both accepted and rejected`);
	}

	const accepted = review.accept.map(item => {
		const candidate = candidateByItem.get(item) as Candidate;
		return bankCardSchema.parse({
			...candidate,
			title: review.titles[item] ?? candidate.title
		});
	});
	const acceptedItems = new Set(review.accept);
	return {
		cards: [
			...bank.cards.filter(card => !acceptedItems.has(card.wikidataItem)),
			...accepted
		],
		rejected: { ...bank.rejected, ...review.reject }
	};
}

async function main() {
	const area = process.argv[2] as Area;
	if (!areas.includes(area)) {
		throw new Error(`Usage: pnpm cards:apply-review <${areas.join('|')}>`);
	}
	const review = await readBankFile(
		`data/review/${area}.json`,
		areaReviewSchema
	);
	const candidates = await readBankFile(
		'data/candidates.json',
		z.array(candidateSchema)
	);
	const cards = await readBankFile('data/cards.json', z.array(bankCardSchema));
	const rejected = await readBankFile('data/rejected.json', rejectedSchema);
	const result = applyReview(review, candidates, { cards, rejected });
	await writeBankFile('data/cards.json', result.cards);
	await writeBankFile('data/rejected.json', result.rejected);
	console.log(
		`${area}: ${review.accept.length} accepted, ${Object.keys(review.reject).length} rejected; bank has ${result.cards.length} cards`
	);
}

if (process.argv[1]?.endsWith('apply-review.ts')) {
	main().catch((error: unknown) => {
		console.error(error);
		process.exitCode = 1;
	});
}
