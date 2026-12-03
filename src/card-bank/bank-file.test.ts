import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';
import { z } from 'zod';

import {
	type BankCard,
	bankCardSchema,
	readBankFile,
	writeBankFile
} from '@/card-bank/bank-file';

const card: BankCard = {
	wikidataItem: 'Q48314',
	dateSource: { type: 'item', property: 'P585' },
	title: 'Battle of Waterloo',
	area: 'history',
	commonsFile: 'Battle of Waterloo 1815.PNG',
	wikipediaTitle: 'Battle_of_Waterloo'
};

describe('bankCardSchema', () => {
	it('accepts a valid card', () => {
		expect(bankCardSchema.parse(card)).toEqual(card);
	});

	it('rejects an unknown area', () => {
		expect(() => bankCardSchema.parse({ ...card, area: 'cooking' })).toThrow();
	});

	it('rejects an item id that is not a Q-id', () => {
		expect(() =>
			bankCardSchema.parse({ ...card, wikidataItem: 'P585' })
		).toThrow();
	});
});

describe('bank files', () => {
	it('round-trips cards sorted by area then item, tab-indented with a final newline', async () => {
		const path = join(await mkdtemp(join(tmpdir(), 'bank-')), 'cards.json');
		const later: BankCard = { ...card, wikidataItem: 'Q9', area: 'arts' };
		const earlier: BankCard = { ...card, wikidataItem: 'Q10', area: 'arts' };
		await writeBankFile(path, [card, later, earlier]);

		const text = await readFile(path, 'utf8');
		expect(text.endsWith('}\n]\n')).toBe(true);
		expect(text).toContain('\n\t{');
		const cards = await readBankFile(path, z.array(bankCardSchema));
		expect(cards.map(entry => entry.wikidataItem)).toEqual([
			'Q10',
			'Q9',
			'Q48314'
		]);
	});
});
