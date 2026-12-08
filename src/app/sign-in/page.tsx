import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';

import { CredentialForm } from '@/app/sign-in/credential-form';
import { safeReturnPath, signInHref } from '@/auth/return-path';
import { getRegisteredUser } from '@/auth/session';
import { PaperCard } from '@/components/surfaces/paper-card';

export const metadata: Metadata = {
	title: 'Sign in',
	description: 'Sign in or create an account to save your results.'
};

export default function SignInPage({ searchParams }: PageProps<'/sign-in'>) {
	return (
		<div className="mx-auto max-w-md">
			<Suspense
				fallback={<output className="block">Loading sign-in form…</output>}
			>
				<SignInContent searchParams={searchParams} />
			</Suspense>
		</div>
	);
}

async function SignInContent({
	searchParams
}: Pick<PageProps<'/sign-in'>, 'searchParams'>) {
	const { mode, returnTo } = await searchParams;
	const destination = safeReturnPath(returnTo);
	if (await getRegisteredUser()) redirect(destination);

	const registering = mode === 'register';
	const alternateHref =
		signInHref(destination) + (registering ? '' : '&mode=register');

	return (
		<>
			<h1 className="font-display mb-6 text-4xl">
				{registering ? 'Create an account' : 'Sign in'}
			</h1>
			<PaperCard>
				<CredentialForm
					key={registering ? 'register' : 'sign-in'}
					mode={registering ? 'register' : 'sign-in'}
					returnTo={destination}
				/>
			</PaperCard>
			<p className="text-ink-muted mt-4">
				{registering ? 'Already have an account? ' : 'No account yet? '}
				<Link
					href={alternateHref}
					className="text-accent font-semibold underline"
				>
					{registering ? 'Sign in' : 'Create an account'}
				</Link>
			</p>
		</>
	);
}
