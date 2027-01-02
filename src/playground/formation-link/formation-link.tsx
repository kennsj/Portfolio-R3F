import { organicDissipation } from "../../app/components/UI/AnimatedLink/organic-dissipation"
import gsap from "gsap"
import { useEffect, useRef, type PointerEvent } from "react"
import { auroraTextRevealConfig as hero } from "../../app/components/Layout/Header/aurora-text-reveal"
import { defaults, type Settings } from "../motion"
import styles from "./formation-link.module.css"

export const formations = [
	["organic", "Organic dissipation"],
	["random", "Random dissolve and reform"],
	["ripple", "Entry ripple"],
	["double", "Double exposure"],
] as const

type Props = {
	effect: (typeof formations)[number][0]
	settings: Settings
	children: string
	href: string
}

const { random, shuffle } = gsap.utils

function nearest(letters: HTMLElement[], x: number) {
	const distances = letters.map((letter) => {
		const { left, width } = letter.getBoundingClientRect()
		return Math.abs(left + width / 2 - x)
	})
	return distances.indexOf(Math.min(...distances))
}

export function FormationLink({ effect, settings, children, href }: Props) {
	const link = useRef<HTMLAnchorElement>(null)
	const active = useRef<gsap.core.Timeline | null>(null)
	const { reduced, slow, duration, diffusion, intensity } = settings
	const double = effect === "double"

	useEffect(() => {
		const node = link.current
		return () => {
			active.current?.kill()
			active.current = null
			node
				?.querySelectorAll("span")
				.forEach((span) => span.removeAttribute("style"))
		}
	}, [reduced])

	function enter(event: PointerEvent<HTMLAnchorElement>) {
		if (reduced || event.pointerType === "touch") return
		active.current?.kill()
		const node = event.currentTarget
		const letters = Array.from(
			node.querySelectorAll<HTMLElement>(":scope > span"),
		)
		const origin = effect === "ripple" ? nearest(letters, event.clientX) : 0
		const order = shuffle(letters.map((_, i) => i))
		const reform = shuffle([...order])
		if (reform.every((rank, i) => rank === order[i])) reform.reverse()
		const accent = getComputedStyle(node)
			.getPropertyValue("--tertiary-color")
			.trim()
		if (effect === "organic") {
			const timeline = organicDissipation(letters, accent, diffusion, intensity)
			active.current = timeline
			timeline
				.timeScale(
					(timeline.timeScale() * defaults.duration) /
						duration /
						(slow ? 4 : 1),
				)
				.play()
			return
		}
		const light = gsap.utils.interpolate(
			accent,
			"#fff",
			Math.min(0.5, hero.lightIntensity * intensity * 0.4),
		)
		const timeline = gsap.timeline({ paused: true })
		active.current = timeline
		let cluster = 0
		let clusterEnd = 0
		let clusterDelay = 0

		letters.forEach((letter, i) => {
			const original = double ? letter.firstElementChild : letter
			const copy = double ? letter.lastElementChild : null
			let start = random(0, 0.16)
			let fade = random(0.08, 0.14)
			let restore = start + fade
			let rise = random(0.2, 0.32)
			let floor = random(0.05, 0.35)

			if (effect === "random") {
				const steps = Math.max(1, letters.length - 1)
				start = (0.1 * order[i]) / steps
				restore = 0.15 + (0.13 * reform[i]) / steps
				fade = Math.min(0.17, restore - start)
				floor = random(0.25, 0.5)
				rise = 0.25
			} else if (effect === "ripple") {
				const distance = Math.abs(i - origin)
				start = distance
					? (distance * 0.2) / Math.max(origin, letters.length - 1 - origin) +
						random(0, 0.015)
					: 0
				restore = start + fade
			} else {
				if (i === clusterEnd) {
					clusterEnd += random(1, 3, 1)
					clusterDelay = ((cluster++ * 0.618 + Math.random() * 0.2) % 1) * 0.18
				}
				start = clusterDelay + random(0, 0.035)
				fade = 0.29
				floor = 0
			}

			const blur = Math.min(2, (1 - floor) * random(1.3, 2.4) * diffusion)
			timeline.to(
				original,
				{
					opacity: floor,
					filter: `blur(${blur}px)`,
					duration: fade,
					ease: "sine.inOut",
				},
				start,
			)
			if (copy) {
				timeline.to(
					copy,
					{
						opacity: 1,
						filter: "blur(0px)",
						duration: 0.32,
						ease: "sine.inOut",
					},
					start + 0.025,
				)
				restore = start + 0.025
				rise = 0.32
			} else {
				// Expand a soft radial mask as the glyph comes back into focus.
				if (effect === "random") {
					timeline
						.set(
							letter,
							{
								maskImage:
									"radial-gradient(ellipse farthest-corner, black 48%, rgb(0 0 0 / 45%))",
							},
							start,
						)
						.to(letter, { maskSize: "65% 65%", duration: fade }, start)
						.to(
							letter,
							{ maskSize: "240% 240%", duration: rise, ease: "power2.out" },
							restore,
						)
				}
				timeline.to(
					letter,
					{
						opacity: 1,
						filter: "blur(0px)",
						duration: rise,
						ease: "power2.out",
						clearProps: "filter,opacity,maskSize,maskImage",
					},
					restore,
				)
			}
			const target = copy ?? letter
			const peak = rise * hero.focusStart
			timeline
				.to(target, { color: light, duration: peak }, restore)
				.to(target, { color: accent, duration: rise - peak }, restore + peak)
		})
		timeline.timeScale(defaults.duration / duration / (slow ? 4 : 1)).play()
	}

	function leave(event: PointerEvent<HTMLAnchorElement>) {
		if (!active.current || reduced || event.pointerType === "touch") return
		active.current.kill()
		const node = event.currentTarget
		const timeline = gsap.timeline({
			defaults: { duration: 0.2, ease: "sine.out", clearProps: "all" },
			onComplete: () => {
				active.current = null
			},
		})
		active.current = timeline
		timeline.to(
			node.querySelectorAll(double ? "span > span:first-child" : "span"),
			{
				opacity: 1,
				filter: "blur(0px)",
				color: getComputedStyle(node).color,
				...(effect === "random" && { maskSize: "240% 240%" }),
			},
			0,
		)
		if (double)
			timeline.to(
				node.querySelectorAll("span > span:last-child"),
				{ opacity: 0, filter: "blur(1px)" },
				0,
			)
	}

	return (
		<a
			ref={link}
			className={styles["link"]}
			data-effect={effect}
			href={href}
			aria-label={children}
			onPointerEnter={enter}
			onPointerLeave={leave}
			onPointerCancel={leave}
		>
			{Array.from(children, (letter, i) => (
				<span aria-hidden='true' key={i}>
					{double ? (
						<>
							<span>{letter}</span>
							<span className={styles["copy"]}>{letter}</span>
						</>
					) : (
						letter
					)}
				</span>
			))}
		</a>
	)
}
