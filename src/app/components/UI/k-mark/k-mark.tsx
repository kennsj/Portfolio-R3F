import styles from "./k-mark.module.css"
import { useId } from "react"

type KMarkProps = {
	direction?: "left" | "right" | "up" | "up-right"
	size?: number | string
	color?: string
	navigation?: boolean
}

// Original lower and upper paths from public/kj-logo.svg.
const lower = "M93.6,135.8H64L26.3,98.1c0,0-14.8-13.3,0-28.1L93.6,135.8z"
const upper = "M78.5,0H47.1L7,40.1c0,0-15.7,14.2,0,29.9L78.5,0z"

export function CyclingKMark() {
	const clip = useId()
	// Orient the paths inside the translating groups to keep motion axis-aligned.
	const orientation = "rotate(-45 46.8 67.9) translate(93.6 0) scale(-1 1)"
	return (
		<svg
			aria-hidden='true'
			focusable='false'
			width='1em'
			height='1em'
			viewBox='0 0 93.6 135.8'
			fill='currentColor'
			overflow='visible'
		>
			<defs>
				<clipPath id={clip}>
					<rect x='-25' y='18' width='108' height='133' />
				</clipPath>
			</defs>
			<g clipPath={`url(#${clip})`}>
				<g data-horizontal=''>
					<path transform={orientation} d={upper} />
				</g>
				<g data-vertical=''>
					<path transform={orientation} d={lower} />
				</g>
			</g>
		</svg>
	)
}

export default function KMark({
	direction = "left",
	size = "1em",
	color = "currentColor",
	navigation = false,
}: KMarkProps) {
	return (
		<svg
			aria-hidden='true'
			focusable='false'
			className={styles["mark"]}
			data-direction={direction}
			data-navigation={navigation || undefined}
			width={size}
			height={size}
			viewBox='0 0 93.6 135.8'
			fill={color}
		>
			<path d={lower} />
			<path d={upper} />
		</svg>
	)
}
