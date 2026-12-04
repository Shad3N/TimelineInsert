'use client';

import { useState } from 'react';

import { FillButton } from '@/components/fill-button';
import { InkCard } from '@/components/ink-card';
import { InkDialog } from '@/components/ink-dialog';
import { InkTable } from '@/components/ink-table';
import { PaperCard } from '@/components/paper-card';
import { SlipButton } from '@/components/slip-button';
import { useUser } from '@/user/use-user';

export default function ProfilePage() {
	const { user, logOut } = useUser();
	const [isLogoutDialogOpen, setLogoutDialogOpen] = useState(false);
	if (!user) {
		return (
			<div className="flex flex-col gap-8">
				<h1 className="font-display text-4xl">Profile</h1>
				<div className="border-rule border border-dashed px-6 py-10 text-center">
					<h2 className="font-display text-xl font-semibold">
						Keep your streak with an account
					</h2>
					<p className="text-ink-muted mx-auto mt-1 max-w-sm">
						You are not signed in. Sign in to track your statistics,
						achievements, and game history.
					</p>
					{/* TODO implement sign-in */}
					<div className="mt-5">
						<FillButton variant="accented" disabled>
							Sign in
						</FillButton>
					</div>
				</div>
			</div>
		);
	}

	const stats = [
		{ label: 'Played', value: user.stats.played },
		{ label: 'Day streak', value: user.stats.dayStreak },
		{ label: 'Best streak', value: user.stats.bestStreak },
		{ label: 'First-try rate', value: `${user.stats.firstTryRate} %` }
	];

	return (
		<div className="flex flex-col gap-8">
			<header className="flex flex-wrap items-end justify-between gap-4">
				<h1 className="font-display text-4xl">
					{user.displayName}&apos;s archive of days
				</h1>
				<SlipButton onClick={() => setLogoutDialogOpen(true)}>
					Log out
				</SlipButton>
			</header>

			<ul className="grid grid-cols-2 gap-4 sm:grid-cols-4">
				{stats.map(stat => (
					<li key={stat.label}>
						<InkCard>
							<p className="text-3xl">{stat.value}</p>
							<p className="text-ink-muted font-sans text-sm">{stat.label}</p>
						</InkCard>
					</li>
				))}
			</ul>

			<PaperCard>
				<h2 className="font-display mb-4 text-2xl">Achievements</h2>
				<ul className="grid gap-4 sm:grid-cols-3">
					{user.achievements.map(achievement => (
						<li key={achievement.title}>
							<InkCard>
								<p className="text-xl">{achievement.title}</p>
								<p className="font-sans text-base leading-snug">
									{achievement.description}
								</p>
								<p className="text-ink-muted mt-2 font-sans text-sm">
									Earned {achievement.earnedOn}
								</p>
							</InkCard>
						</li>
					))}
				</ul>
			</PaperCard>

			<PaperCard>
				<h2 className="font-display mb-4 text-2xl">History</h2>
				<InkTable
					columns={['Date', 'Puzzle', 'Moves', 'Mistakes']}
					rows={user.history.map(game => [
						game.date,
						game.puzzle,
						game.moves,
						game.mistakes
					])}
				/>
			</PaperCard>

			<InkDialog
				open={isLogoutDialogOpen}
				onClose={() => setLogoutDialogOpen(false)}
				title="Log out?"
			>
				<p>Are you sure you want to log out?</p>
				<div className="mt-6 flex justify-end gap-4">
					<FillButton
						variant="plain"
						onClick={() => setLogoutDialogOpen(false)}
					>
						Cancel
					</FillButton>
					<FillButton variant="accented" onClick={logOut}>
						Log out
					</FillButton>
				</div>
			</InkDialog>
		</div>
	);
}
