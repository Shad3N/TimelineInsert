import 'server-only';

function readRequiredVariable(name: string): string {
	const value = process.env[name];
	if (!value) {
		throw new Error(`Environment variable ${name} is not set`);
	}
	return value;
}

export const environment = {
	databaseUrl: readRequiredVariable('TURSO_DATABASE_URL'),
	databaseAuthToken: process.env['TURSO_AUTH_TOKEN'],
	ownerUserId: process.env['OWNER_USER_ID']?.trim(),
	get betterAuthUrl() {
		return readRequiredVariable('BETTER_AUTH_URL');
	},
	get betterAuthSecret() {
		return readRequiredVariable('BETTER_AUTH_SECRET');
	}
};
