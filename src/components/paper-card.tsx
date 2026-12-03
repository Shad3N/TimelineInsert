import type { ReactNode } from 'react';

export function PaperCard({
	children,
	raised = false
}: {
	children: ReactNode;
	raised?: boolean;
}) {
	return (
		<section
			className={`bg-parchment ${raised ? 'drop-shadow-raised' : 'drop-shadow-lift'} bg-[url('/textures/paper-grain.svg')] p-6`}
		>
			{children}
		</section>
	);
}
