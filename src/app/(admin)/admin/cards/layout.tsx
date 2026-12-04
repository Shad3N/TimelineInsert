import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { type ReactNode, Suspense } from 'react';

import { isAdminDemoEnabled } from '@/admin/access';

export const metadata: Metadata = {
	title: { template: '%s · Admin', default: 'Admin' },
	robots: { index: false, follow: false }
};

/** Renders the admin pages only when the demo is turned on; read at request time. */
async function AdminGate({ children }: { children: ReactNode }) {
	await connection();
	if (!isAdminDemoEnabled()) {
		notFound();
	}
	return <div className="contents">{children}</div>;
}

export default function AdminLayout({ children }: LayoutProps<'/admin/cards'>) {
	return (
		<div className="flex flex-col gap-6">
			<p className="text-ink-muted font-display text-sm">
				Admin · demo without login
			</p>
			<Suspense fallback={<p className="text-ink-muted">Loading…</p>}>
				<AdminGate>{children}</AdminGate>
			</Suspense>
		</div>
	);
}
