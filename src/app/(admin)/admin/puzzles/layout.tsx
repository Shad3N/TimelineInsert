import { notFound, redirect } from 'next/navigation';
import { type ReactNode, Suspense } from 'react';

import { AccessDeniedError, requireAdmin } from '@/auth/authorization';
import { signInHref } from '@/auth/return-path';

async function AdminGate({ children }: { children: ReactNode }) {
	await requireAdmin().catch((error: unknown) => {
		if (error instanceof AccessDeniedError) {
			if (error.status === 401) redirect(signInHref('/admin/puzzles'));
			notFound();
		}
		throw error;
	});
	return <div className="contents">{children}</div>;
}

export default function PuzzleAdminLayout({
	children
}: LayoutProps<'/admin/puzzles'>) {
	return (
		<div className="flex flex-col gap-6">
			<p className="text-ink-muted font-display text-sm">Admin</p>
			<Suspense fallback={<p className="text-ink-muted">Loading…</p>}>
				<AdminGate>{children}</AdminGate>
			</Suspense>
		</div>
	);
}
