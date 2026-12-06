import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { type ReactNode, Suspense } from 'react';

import { AccessDeniedError, requireAdmin } from '@/auth/authorization';
import { signInHref } from '@/auth/return-path';

export const metadata: Metadata = {
	title: { template: '%s · Admin', default: 'Admin' },
	robots: { index: false, follow: false }
};

/** Renders the admin pages only for an admin; others are sent to sign in or get the not-found page. */
async function AdminGate({ children }: { children: ReactNode }) {
	await requireAdmin().catch((error: unknown) => {
		if (error instanceof AccessDeniedError) {
			if (error.status === 401) redirect(signInHref('/admin/cards'));
			notFound();
		}
		throw error;
	});
	return <div className="contents">{children}</div>;
}

export default function AdminLayout({ children }: LayoutProps<'/admin/cards'>) {
	return (
		<div className="flex flex-col gap-6">
			<p className="text-ink-muted font-display text-sm">Admin</p>
			<Suspense fallback={<p className="text-ink-muted">Loading…</p>}>
				<AdminGate>{children}</AdminGate>
			</Suspense>
		</div>
	);
}
