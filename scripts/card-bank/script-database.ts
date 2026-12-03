import { existsSync } from 'node:fs';

import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';

import type { AppDatabase } from '@/database/test-database';

/**
 * Opens the database named by `DATABASE_URL` (and `AUTH_TOKEN` for Turso) for scripts,
 * reading `.env` when it exists. Unlike the app's client it does not need Next.js.
 */
export function openScriptDatabase(): AppDatabase {
	if (existsSync('.env')) {
		process.loadEnvFile('.env');
	}
	const url = process.env['DATABASE_URL'];
	if (!url) {
		throw new Error('Environment variable DATABASE_URL is not set');
	}
	return drizzle({
		client: createClient({ url, authToken: process.env['AUTH_TOKEN'] })
	});
}
