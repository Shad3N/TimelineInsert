import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import { migrate } from 'drizzle-orm/libsql/migrator';

import * as schema from '@/database/schema';

/** A fresh in-memory database with every migration applied, for tests. */
export async function createTestDatabase() {
	const database = drizzle({
		client: createClient({ url: ':memory:' }),
		schema
	});
	await migrate(database, { migrationsFolder: '.drizzle' });
	return database;
}

export type AppDatabase = Awaited<ReturnType<typeof createTestDatabase>>;
