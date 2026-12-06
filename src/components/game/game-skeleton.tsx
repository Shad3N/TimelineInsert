import './game.css';
import { HatchFill } from '@/components/loading-spinner';

const placeholderCardCount = 5;

function HatchBlock({
	shape,
	className = ''
}: {
	shape: 'rectangle' | 'card';
	className?: string;
}) {
	return (
		<div
			aria-hidden="true"
			className={`hatch-block text-ink border-ink/25 relative border ${className}`}
		>
			<HatchFill shape={shape} />
		</div>
	);
}

/** Hatched blocks laid out like the game while it loads: the two slips on top, the cloth in the middle and the fanned hand at the bottom. */
export function GameSkeleton() {
	return (
		<output
			className="game compact:gap-4 flex flex-1 flex-col gap-8"
			style={
				{ '--finish-progress': 0, '--entry-count': 1 } as React.CSSProperties
			}
		>
			<span className="sr-only">Loading your puzzle</span>
			<div className="grid gap-6 sm:grid-cols-2">
				<HatchBlock shape="rectangle" className="h-24 -rotate-1 sm:h-36" />
				<HatchBlock
					shape="rectangle"
					className="hidden h-36 rotate-1 sm:block"
				/>
			</div>
			<HatchBlock
				shape="rectangle"
				className="mx-[calc((100%-max(100%,var(--navbar-width),80vw))/2)] min-h-[calc(var(--unit)*2.2)] w-[max(100%,var(--navbar-width),80vw)] flex-1"
			/>
			<div
				aria-hidden="true"
				className="pointer-events-none fixed inset-x-0 bottom-0 flex justify-center [--card-width:var(--hand-card-width,6rem)] [--fan-radius:calc(var(--card-width)*3.2)] [--fan-step:6deg]"
			>
				<div className="relative aspect-[5/7] w-(--card-width) translate-y-[calc(var(--card-width)*0.7)]">
					{Array.from({ length: placeholderCardCount }, (_, index) => (
						<div
							key={index}
							className="absolute inset-0"
							style={
								{
									'--angle': `calc(var(--fan-step) * ${index - (placeholderCardCount - 1) / 2})`,
									'transform':
										'translate(calc(var(--fan-radius) * sin(var(--angle))), calc(var(--fan-radius) * (1 - cos(var(--angle))))) rotate(var(--angle))'
								} as React.CSSProperties
							}
						>
							<HatchBlock shape="card" className="bg-parchment size-full" />
						</div>
					))}
				</div>
			</div>
		</output>
	);
}
