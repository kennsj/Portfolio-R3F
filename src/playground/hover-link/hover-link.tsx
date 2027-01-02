import { type PointerEvent } from "react"
import { smooth, useInteraction, type Settings } from "../motion"
import styles from "./hover-link.module.css"

type Props = {
	effect: "diffusion" | "signal" | "local"
	settings: Settings
	href: string
	children: string
}

function track(event: PointerEvent<HTMLAnchorElement>) {
	const link = event.currentTarget
	link.style.setProperty("--x", event.nativeEvent.offsetX + "px")
	link.style.setProperty("--y", event.nativeEvent.offsetY + "px")
}

export function HoverLink({ effect, settings, href, children }: Props) {
	const signal = effect === "signal"
	const { progress, events } = useInteraction(settings, 0.16, signal)
	const { reduced, intensity, spread, diffusion } = settings
	const local = effect === "local" && !reduced
	return (
		<a
			className={styles["link"]}
			data-effect={effect}
			href={href}
			{...events}
			onPointerEnter={(event) => {
				if (local) track(event)
				events.onPointerEnter()
			}}
			onPointerMove={local ? track : undefined}
		>
			{children}
			{!reduced && progress > 0 && (
				<span
					aria-hidden='true'
					className={styles[effect]}
					style={{
						opacity:
							intensity * (signal || local ? 1 : smooth(progress, 0, 0.45)),
					}}
				>
					{signal ? (
						<span
							style={{ transform: `translateX(${(progress - 1) * 100}%)` }}
						/>
					) : local ? (
						<span
							style={{
								opacity: smooth(progress),
								maskImage: `radial-gradient(circle ${1.5 + diffusion * 3}em at var(--x, 50%) var(--y, 50%), black, transparent)`,
							}}
						>
							{children}
						</span>
					) : (
						Array.from(children, (letter, index) => {
							// Adjacent letters share a phase, with a slight ripple inside each cluster.
							const cluster = Math.floor((index + 1) / 2.5)
							const delay =
								(((cluster * 0.618 + 0.3) % 1) * 0.55 + (index % 2) * 0.08) *
								Math.min(1.4, spread)
							return (
								<span
									key={index}
									style={{
										opacity: smooth(progress, delay, Math.min(1, delay + 0.44)),
									}}
								>
									{letter}
								</span>
							)
						})
					)}
				</span>
			)}
		</a>
	)
}
