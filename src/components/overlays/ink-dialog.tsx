import {
	Dialog,
	DialogBackdrop,
	DialogPanel,
	DialogTitle
} from '@headlessui/react';
import type { ReactNode } from 'react';

import { PaperCard } from '@/components/surfaces/paper-card';

export function InkDialog({
	open,
	onClose,
	title,
	children
}: {
	open: boolean;
	onClose: () => void;
	title: string;
	children: ReactNode;
}) {
	return (
		<Dialog open={open} onClose={onClose} transition className="relative z-50">
			<DialogBackdrop
				transition
				className="fixed inset-0 bg-[rgb(42_32_22/0.55)] transition duration-200 data-closed:opacity-0"
			/>
			<div className="fixed inset-0 flex items-center justify-center p-4">
				<DialogPanel
					transition
					className="w-full max-w-md transition duration-300 ease-out data-closed:-translate-y-4 data-closed:opacity-0"
				>
					<PaperCard raised>
						<div className="flex items-start justify-between gap-4">
							<DialogTitle className="font-display text-3xl">
								{title}
							</DialogTitle>
							<button
								type="button"
								aria-label="Close"
								onClick={onClose}
								className="hover:text-accent cursor-pointer text-2xl leading-none transition-colors"
							>
								×
							</button>
						</div>
						<div className="mt-3">{children}</div>
					</PaperCard>
				</DialogPanel>
			</div>
		</Dialog>
	);
}
