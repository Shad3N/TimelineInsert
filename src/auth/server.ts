import 'server-only';

import { betterAuth } from 'better-auth';
import { APIError } from 'better-auth/api';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { nextCookies } from 'better-auth/next-js';
import { anonymous } from 'better-auth/plugins';

import {
	displayName,
	maximumPasswordLength,
	minimumPasswordLength
} from '@/auth/validation';
import { database } from '@/database/client';
import { account, session, user, verification } from '@/database/schema/auth';
import { environment } from '@/environment';

export const auth = betterAuth({
	baseURL: environment.betterAuthUrl,
	secret: environment.betterAuthSecret,
	database: drizzleAdapter(database, {
		provider: 'sqlite',
		schema: { user, session, account, verification }
	}),
	emailAndPassword: {
		enabled: true,
		minPasswordLength: minimumPasswordLength,
		maxPasswordLength: maximumPasswordLength
	},
	databaseHooks: {
		user: {
			create: {
				before: async user => ({
					data: { name: validateDisplayName(user.name) }
				})
			},
			update: {
				before: async user => {
					if (user.name === undefined) return;
					return { data: { name: validateDisplayName(user.name) } };
				}
			}
		}
	},
	user: {
		additionalFields: {
			role: {
				type: ['user', 'admin'],
				required: false,
				defaultValue: 'user',
				input: false
			}
		}
	},
	plugins: [anonymous({ disableDeleteAnonymousUser: true }), nextCookies()]
});

function validateDisplayName(value: string) {
	const result = displayName.safeParse(value);
	if (!result.success) {
		throw new APIError('BAD_REQUEST', {
			message: result.error.issues[0]?.message ?? 'Enter a valid display name.'
		});
	}

	return result.data;
}
