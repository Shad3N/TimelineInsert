/** Text in which every digit takes the same width, so a changing number does not shift what surrounds it; other characters keep their natural width. */
export function FixedDigits({ children }: { children: string | number }) {
	const text = String(children);
	return (
		<>
			<span className="sr-only">{text}</span>
			<span aria-hidden="true">
				{text.split(/(\d)/).map((part, index) =>
					index % 2 === 1 ? (
						<span key={index} className="inline-block w-[0.5em] text-center">
							{part}
						</span>
					) : (
						part
					)
				)}
			</span>
		</>
	);
}
