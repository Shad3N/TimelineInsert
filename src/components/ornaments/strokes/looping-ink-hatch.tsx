'use client';

import { useState } from 'react';

import { InkHatch } from './ink-hatch';

/** Hatches across a positioned parent as wide as `aspectRatio` times its height, clears and starts again, until it is unmounted. */
export function LoopingInkHatch({ aspectRatio }: { aspectRatio: number }) {
	const [sweepCount, setSweepCount] = useState(0);
	return (
		<InkHatch
			key={sweepCount}
			aspectRatio={aspectRatio}
			strokeCount={18}
			strokeDelay={0.02}
			onComplete={() => setSweepCount(count => count + 1)}
		/>
	);
}
