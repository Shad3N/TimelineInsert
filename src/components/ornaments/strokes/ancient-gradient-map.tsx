/** Defines the SVG filter that maps an image's luminance through an ochre ramp and blends the result over the source; apply it with `filter: url(#ancient-gradient-map)`. Renders nothing visible. */
export function AncientGradientMap() {
	return (
		<svg aria-hidden="true" width="0" height="0" className="absolute">
			<filter id="ancient-gradient-map" colorInterpolationFilters="sRGB">
				<feColorMatrix
					type="matrix"
					values="0.2126 0.7152 0.0722 0 0  0.2126 0.7152 0.0722 0 0  0.2126 0.7152 0.0722 0 0  0 0 0 1 0"
				/>
				<feComponentTransfer result="mapped">
					<feFuncR
						type="table"
						tableValues="0.165 0.431 0.643 0.788 0.886 0.937"
					/>
					<feFuncG
						type="table"
						tableValues="0.149 0.184 0.271 0.588 0.788 0.910"
					/>
					<feFuncB
						type="table"
						tableValues="0.133 0.133 0.173 0.184 0.557 0.839"
					/>
				</feComponentTransfer>
				<feComposite
					in="mapped"
					in2="SourceGraphic"
					operator="arithmetic"
					k1="0"
					k2="0.7"
					k3="0.3"
					k4="0"
				/>
			</filter>
		</svg>
	);
}
