'use server';

import { headers } from 'next/headers';
import { redirect } from 'next/navigation';

import { postAuth } from '@/auth/request';
import { safeReturnPath } from '@/auth/return-path';
import { auth } from '@/auth/server';
import { credentials, registration } from '@/auth/validation';

export type CredentialMode = 'sign-in' | 'register';
export type AuthFormState = {
	message?: string;
	errors?: Partial<Record<'name' | 'email' | 'password', string[]>>;
};

export async function submitCredentials(
	mode: CredentialMode,
	returnTo: string,
	_previousState: AuthFormState,
	formData: FormData
): Promise<AuthFormState> {
	const email = formData.get('email');
	const input = {
		name: formData.get('name'),
		email: typeof email === 'string' ? email.trim() : null,
		password: formData.get('password')
	};
	const registering = mode === 'register';
	const result = (registering ? registration : credentials).safeParse(input);
	if (!result.success) {
		return { errors: result.error.flatten().fieldErrors };
	}

	try {
		const path = registering ? '/sign-up/email' : '/sign-in/email';
		const response = await postAuth(path, result.data);

		if (response.status === 429) {
			return { message: 'Too many attempts. Wait a moment and try again.' };
		}

		if (!response.ok) {
			const error: unknown = await response.json();
			const code =
				error && typeof error === 'object' && 'code' in error
					? error.code
					: undefined;
			switch (code) {
				case 'INVALID_EMAIL_OR_PASSWORD':
					return { message: 'Incorrect email or password.' };
				case 'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL':
				case 'USER_ALREADY_EXISTS':
					return {
						message: 'An account already uses this email. Try signing in.'
					};
				default:
					return { message: 'Authentication failed. Please try again.' };
			}
		}
	} catch {
		return { message: 'Authentication failed. Please try again.' };
	}

	redirect(safeReturnPath(returnTo));
}

export async function signOut(): Promise<AuthFormState> {
	try {
		await auth.api.signOut({ headers: await headers() });
	} catch {
		return { message: 'Could not sign out. Please try again.' };
	}

	redirect('/');
}
