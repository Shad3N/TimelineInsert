import Link from 'next/link';

import { signInHref } from '@/auth/return-path';
import { InkOutline } from '@/components/ornaments/strokes/ink-outline';

export function SignInPrompt({ returnTo }: { returnTo: string }) {
	return (
		<div className="border-rule border border-dashed px-6 py-10 text-center">
			<h2 className="font-display text-xl font-semibold">
				Keep your streak with an account
			</h2>
			<p className="text-ink-muted mx-auto mt-1 max-w-sm">
				You are not signed in. Sign in to track your statistics, achievements,
				and game history.
			</p>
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
