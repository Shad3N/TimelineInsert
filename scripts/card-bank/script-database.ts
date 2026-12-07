import { existsSync } from 'node:fs';

import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';

import type { AppDatabase } from '@/database/test-database';

export function isLocalDatabaseUrl(url: string) {
	try {
		const parsedUrl = new URL(url);
		if (parsedUrl.protocol === 'file:') {
			return !parsedUrl.hostname || parsedUrl.hostname === 'localhost';
		}
		return (
			['http:', 'https:'].includes(parsedUrl.protocol) &&
			['localhost', '127.0.0.1', '[::1]'].includes(parsedUrl.hostname)
		);
	} catch {
		return false;
	}
}

/**
 * Opens the database named by `TURSO_DATABASE_URL` (and `TURSO_AUTH_TOKEN` for Turso) for scripts,
 * reading `.env` when it exists. Unlike the app's client it does not need Next.js.
 */
export function openScriptDatabase({
	localOnly = false
}: { localOnly?: boolean } = {}): AppDatabase {
	if (existsSync('.env')) {
		process.loadEnvFile('.env');
	}
	const url = process.env['TURSO_DATABASE_URL'];
	if (!url) {
		throw new Error('Environment variable TURSO_DATABASE_URL is not set');
	}
	if (localOnly && !isLocalDatabaseUrl(url)) {
		throw new Error(
			'This command only supports local file or loopback database URLs.'
		);
	}
	return drizzle({
		client: createClient({ url, authToken: process.env['TURSO_AUTH_TOKEN'] })
	});
}
