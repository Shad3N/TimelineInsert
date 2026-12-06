/** A pulsing placeholder box that stands in for content still loading. */
export function SkeletonBlock({ className }: { className: string }) {
	return (
		<span
			aria-hidden="true"
			className={`bg-rule/30 block animate-pulse ${className}`}
		/>
	);
}
