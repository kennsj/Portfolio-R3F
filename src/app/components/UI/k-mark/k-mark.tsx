import styles from "./k-mark.module.css"

type KMarkProps = {
	direction?: "left" | "right" | "up" | "up-right"
	size?: number | string
	color?: string
	navigation?: boolean
}

// Original lower and upper paths from public/kj-logo.svg.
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
			<path d='M93.6,135.8H64L26.3,98.1c0,0-14.8-13.3,0-28.1L93.6,135.8z' />
			<path d='M78.5,0H47.1L7,40.1c0,0-15.7,14.2,0,29.9L78.5,0z' />
		</svg>
	)
}
