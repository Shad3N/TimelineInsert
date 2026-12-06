import type { Metadata } from 'next';
import { Suspense } from 'react';

import { bodyFont, titleFont } from '@/app/fonts';
import { AppHeader } from '@/components/app-header';
import { AccountNavigation } from '@/components/auth/account-navigation';
import { InkToaster } from '@/components/ink-toast';

import './globals.css';

export const metadata: Metadata = {
	title: 'TimelineInsert'
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
	return (
		<html
			lang="en"
			className={`${titleFont.variable} ${bodyFont.variable} h-full antialiased`}
		>
			<body className="flex min-h-full flex-col">
				<Suspense>
					<AppHeader
						account={
							<Suspense>
								<AccountNavigation />
							</Suspense>
						}
					/>
				</Suspense>
				<InkToaster />
				<main className="mx-auto w-full max-w-5xl flex-1 px-4 pt-6 pb-4 sm:px-6 sm:pt-10 sm:pb-16">
					{children}
				</main>
				<footer className="text-ink-muted self-end p-4 text-xs">
					Icons by{' '}
					<a
						className="underline"
						href="https://github.com/webalys-hq/streamline-vectors"
					>
						Streamline
					</a>
					, licensed{' '}
					<a
						className="underline"
						href="https://creativecommons.org/licenses/by/4.0/"
					>
						CC BY 4.0
					</a>
				</footer>
			</body>
		</html>
	);
}
