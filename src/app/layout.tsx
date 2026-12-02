import type { Metadata } from 'next';
import { Crimson_Pro, IM_Fell_English } from 'next/font/google';

import { AppHeader } from '@/components/app-header';

import './globals.css';

const titleFont = IM_Fell_English({
	variable: '--font-im-fell-english',
	weight: '400',
	style: ['normal', 'italic'],
	subsets: ['latin']
});

const bodyFont = Crimson_Pro({
	variable: '--font-crimson-pro',
	subsets: ['latin']
});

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
				<AppHeader />
				<main className="mx-auto w-full max-w-5xl flex-1 px-4 pt-6 pb-4 sm:px-6 sm:pt-10 sm:pb-16">
					{children}
				</main>
			</body>
		</html>
	);
}
