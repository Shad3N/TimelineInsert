import type { ReactNode } from 'react';

import { AppHeader } from '@/components/app-header';

/** Mirrors the root layout: header, centred main column and footer. */
export function PageShell({ children }: { children: ReactNode }) {
	return (
		<div className="flex min-h-screen flex-col overflow-x-clip">
			<AppHeader />
			<main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 pt-6 pb-4 sm:px-6 sm:pt-10 sm:pb-16">
				{children}
			</main>
			<footer className="text-ink-muted self-end p-4 text-xs">
				Icons by Streamline, licensed CC BY 4.0
			</footer>
		</div>
	);
}
