import { PaperCard } from '@/components/surfaces/paper-card';

const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function SkeletonBlock({ className }: { className: string }) {
	return (
		<span
			aria-hidden="true"
			className={`bg-rule/30 block animate-pulse ${className}`}
		/>
	);
}

export function ArchiveCalendarLoading() {
	return (
		<div aria-live="polite" aria-busy="true" className="flex flex-col gap-6">
			<span className="sr-only">Loading archive</span>
			<PaperCard>
				<header className="mb-4 flex items-center justify-between gap-3">
					<SkeletonBlock className="h-7 w-40" />
					<SkeletonBlock className="h-10 w-40" />
				</header>
				<div className="grid grid-cols-7 gap-1">
					{weekdays.map(day => (
						<div key={day} className="text-ink-muted pb-1 text-center text-sm">
							{day}
						</div>
					))}
					{Array.from({ length: 35 }, (_, index) => (
						<SkeletonBlock key={index} className="min-h-14" />
					))}
				</div>
			</PaperCard>
			<PaperCard>
				<SkeletonBlock className="mb-4 h-7 w-48" />
				<SkeletonBlock className="h-10 w-full" />
			</PaperCard>
		</div>
	);
}
