import { FillButton } from '@/components/fill-button';

export function SignInPrompt() {
	return (
		<div className="border-rule border border-dashed px-6 py-10 text-center">
			<h2 className="font-display text-xl font-semibold">
				Keep your streak with an account
			</h2>
			<p className="text-ink-muted mx-auto mt-1 max-w-sm">
				You are not signed in. Sign in to track your statistics, achievements,
				and game history.
			</p>
			<div className="mt-5">
				<FillButton variant="accented" disabled>
					Sign in
				</FillButton>
			</div>
		</div>
	);
}
