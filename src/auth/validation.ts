import { z } from 'zod';

export const displayName = z
	.string()
	.trim()
	.min(1, 'Enter a display name.')
	.max(64, 'Use at most 64 characters for your display name.');

export const minimumPasswordLength = 8;
export const maximumPasswordLength = 128;

export const credentials = z.object({
	email: z.email('Enter a valid email address.'),
	password: z.string().min(1, 'Enter your password.')
});

export const registration = credentials.extend({
	name: displayName,
	password: z
		.string()
		.min(minimumPasswordLength, 'Use at least 8 characters for your password.')
		.max(maximumPasswordLength, 'Use at most 128 characters for your password.')
});
