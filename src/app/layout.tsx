import type { Metadata } from 'next';
import { Suspense } from 'react';

import { bodyFont, titleFont } from '@/app/fonts';
import { AppHeader } from '@/components/app-header';
import { AccountNavigation } from '@/components/auth/account-navigation';
import { AncientGradientMap } from '@/components/ornaments/strokes/ancient-gradient-map';
import { InkToaster } from '@/components/overlays/ink-toast';

import './globals.css';

export const metadata: Metadata = {
	metadataBase: new URL('https://timeline-insert.vercel.app'),
	title: { default: 'TimelineInsert', template: '%s · TimelineInsert' },
	description:
		'Place historical events on a timeline. A new challenge every day, no account needed.',
	openGraph: { siteName: 'TimelineInsert', type: 'website', locale: 'en_US' },
	twitter: { card: 'summary_large_image' }
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
	return (
		<html
			lang="en"
			className={`${titleFont.variable} ${bodyFont.variable} h-full antialiased`}
		>
			<body className="flex min-h-full flex-col overflow-x-clip">
				<AncientGradientMap />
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
				<main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 pt-6 pb-4 sm:px-6 sm:pt-10 sm:pb-16">
					{children}
				</main>
				<footer className="text-ink-muted flex flex-col items-end p-4 text-xs">
					<span>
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
					</span>
				</footer>
			</body>
		</html>
	);
}
