import { toast, Toaster } from 'sonner';

export function InkToaster() {
	return <Toaster position="top-right" />;
}

export function showToast(message: string) {
	toast.custom(() => (
		<div className="bg-parchment drop-shadow-raised bg-[url('/textures/paper-grain.svg')] px-5 py-3 font-sans">
			{message}
		</div>
	));
}
