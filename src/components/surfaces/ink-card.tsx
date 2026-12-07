import type { ReactNode } from 'react';

import { InkDrip } from '@/components/ornaments/strokes/ink-drip';
import { InkOutline } from '@/components/ornaments/strokes/ink-outline';

export function InkCard({ children }: { children: ReactNode }) {
	return (
		<div className="font-display relative p-4">
			<InkOutline />
			<InkDrip className="absolute right-[calc(0.2%+2.75px)] bottom-[calc(0.4%-0.25px)] h-[7px] w-1.5" />
			{children}
		</div>
	);
}
