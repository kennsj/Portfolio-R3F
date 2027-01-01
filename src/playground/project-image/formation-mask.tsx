import { smooth, type Settings } from "../motion"

// Stable, irregular origins let replay and scrubbing reproduce the same frame.
// Each tuple gives the centre, relative width and signed sideways drift.
const regions = [
	[0.08, 0.69, 0.84, 28],
	[0.18, 0.24, 1.14, -19],
	[0.29, 0.48, 0.91, 34],
	[0.39, 0.81, 1.13, -27],
	[0.46, 0.26, 0.76, 21],
	[0.59, 0.58, 1.22, -32],
	[0.69, 0.19, 0.84, -18],
	[0.76, 0.78, 1.02, 24],
	[0.88, 0.4, 1.19, -33],
	[0.98, 0.64, 0.88, 17],
]

type Props = {
	id: string
	height: number
	settings: Settings
	progress: number
}

export function FormationMask({ id, height, settings, progress }: Props) {
	const { noise, spread } = settings
	return (
		<>
			<filter
				id={id + "-folds"}
				filterUnits='userSpaceOnUse'
				x='-32'
				y='-32'
				width='1024'
				height={height + 64}
				colorInterpolationFilters='sRGB'
			>
				<feTurbulence
					type='fractalNoise'
					baseFrequency={`${noise * 0.006} ${noise * 0.004}`}
					numOctaves='2'
					seed='9'
					result='folds'
				/>
				<feDisplacementMap
					in='SourceGraphic'
					in2='folds'
					scale={noise ? 106 : 0}
					xChannelSelector='R'
					yChannelSelector='G'
				/>
			</filter>
			<g filter={`url(#${id}-folds)`}>
				{regions.map(([x, y, width, drift], i) => {
					// The hero's golden-ratio phase separates neighbouring starts.
					const phase = (i * 0.618 + 0.37) % 1
					const start = 0.28 * phase ** 1.6
					const growth = smooth(progress, start, start + 0.52 + phase * 0.19)
					return (
						<ellipse
							key={i}
							cx={960 * x + drift * growth}
							cy={height * y}
							rx={(35 + growth * 178) * width * spread}
							ry={height * (0.22 + growth * (0.69 + phase * 0.25))}
							opacity={smooth(progress, start, start + 0.26 + phase * 0.13)}
							fill={`url(#${id}-spot)`}
						/>
					)
				})}
			</g>
		</>
	)
}
