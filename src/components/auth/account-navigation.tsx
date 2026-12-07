import Link from 'next/link';

import { getRegisteredActor } from '@/auth/authorization';
import { SignOutButton } from '@/components/auth/sign-out-button';

export async function AccountNavigation() {
	const user = await getRegisteredActor();

	if (!user) {
		return (
			<Link
				href="/sign-in"
				className="text-accent font-semibold underline underline-offset-2"
			>
				Sign in
			</Link>
		);
	}

	return (
		<div className="flex min-w-0 flex-wrap items-center gap-x-3">
			<Link href="/profile" className="max-w-40 truncate font-semibold">
				{user.name}
			</Link>
			{user.role !== 'user' && (
				<>
					<Link
						href="/admin/cards"
						className="text-accent font-semibold underline underline-offset-2"
					>
						Cards
					</Link>
					<Link
						href="/admin/puzzles"
						className="text-accent font-semibold underline underline-offset-2"
					>
						Puzzles
					</Link>
					<Link
						href="/admin/roles"
						className="text-accent font-semibold underline underline-offset-2"
					>
						Manage roles
					</Link>
				</>
			)}
			<SignOutButton />
		</div>
	);
}
