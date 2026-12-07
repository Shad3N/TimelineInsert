import { PaperCard } from '@/components/surfaces/paper-card';
import { SkeletonBlock } from '@/components/surfaces/skeleton-block';

const tileCount = 4;
const placeholderCardCount = 5;

/** Placeholders shaped like the end screen: own stats, the two comparison charts, the card picker and the bottom row. */
export function EndScreenLoading() {
	return (
		<div aria-live="polite" aria-busy="true" className="flex flex-col gap-8">
			<span className="sr-only">Loading your results</span>
			<PaperCard>
				<SkeletonBlock className="h-7 w-40" />
				<div className="mt-4 grid grid-cols-[repeat(auto-fit,minmax(8rem,1fr))] gap-4">
					{Array.from({ length: tileCount }, (_, index) => (
						<SkeletonBlock key={index} className="h-28" />
					))}
				</div>
			</PaperCard>
			<PaperCard>
				<SkeletonBlock className="h-7 w-64" />
				<div className="mt-4 grid gap-8 md:grid-cols-2">
					<SkeletonBlock className="h-48" />
					<SkeletonBlock className="h-48" />
				</div>
			</PaperCard>
			<PaperCard>
				<SkeletonBlock className="mb-4 h-7 w-48" />
				<div className="flex gap-3">
					{Array.from({ length: placeholderCardCount }, (_, index) => (
						<SkeletonBlock key={index} className="aspect-[5/7] w-24" />
					))}
				</div>
			</PaperCard>
			<div className="grid gap-8 md:grid-cols-2">
				<SkeletonBlock className="h-28" />
				<SkeletonBlock className="h-28" />
			</div>
		</div>
	);
}
