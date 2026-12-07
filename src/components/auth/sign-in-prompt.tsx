import Link from 'next/link';

import { signInHref } from '@/auth/return-path';
import { InkOutline } from '@/components/ornaments/strokes/ink-outline';

const wordingByPurpose = {
	account: {
		heading: 'Keep your streak with an account',
		description:
			'You are not signed in. Sign in to track your statistics, achievements, and game history.'
	},
	archive: {
		heading: 'Sign in to play the archive',
		description:
			'Closed puzzles are open to signed-in players only. Sign in or create an account to play them.'
	}
};

/** Asks the visitor to sign in and return to `returnTo`; `purpose` selects the wording. */
export function SignInPrompt({
	returnTo,
	purpose = 'account'
}: {
	returnTo: string;
	purpose?: keyof typeof wordingByPurpose;
}) {
	const { heading, description } = wordingByPurpose[purpose];
	return (
		<div className="border-rule border border-dashed px-6 py-10 text-center">
			<h2 className="font-display text-xl font-semibold">{heading}</h2>
			<p className="text-ink-muted mx-auto mt-1 max-w-sm">{description}</p>
			<div className="mt-5">
				<Link
					href={signInHref(returnTo)}
					className="font-display text-accent relative inline-block px-5 py-2 text-lg"
				>
					<InkOutline filled />
					<span className="text-parchment relative">Sign in</span>
				</Link>
			</div>
		</div>
	);
}
