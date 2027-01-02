import { useEffect, useId, useRef } from "react"
import gsap from "gsap"
import { LinkText } from "../../app/components/UI/AnimatedLink/AnimatedLink"
import { organicDissipation } from "../../app/components/UI/AnimatedLink/organic-dissipation"
import footer from "../../app/components/Layout/Footer/footer.module.css"
import styles from "./arrow-studies.module.css"

const experiments = [
	["reform", "Deconstruct and reform"],
	["light", "Travelling light"],
	["stem", "Missing diagonal"],
	["cycle", "Split and cycle"],
] as const
type Effect = (typeof experiments)[number][0]
type Props = { email: string; slow: boolean; reduced: boolean }

// KMark's original paths, with its up-right CSS transform moved inside
// the SVG so the two outer groups translate in screen directions.
const orientation = "rotate(-45 46.8 67.9) translate(93.6 0) scale(-1 1)"
function Arrow({ effect }: { effect: Effect }) {
	const id = useId().replace(/:/g, "")
	return (
		<svg
			aria-hidden='true'
			width='1em'
			height='1em'
			viewBox='0 0 93.6 135.8'
			fill='currentColor'
		>
			<defs>
				{effect === "cycle" && (
					<clipPath id={id}>
						<rect x='-25' y='18' width='108' height='133' />
					</clipPath>
				)}
				{effect === "light" && (
					<radialGradient
						id={id}
						data-light=''
						gradientUnits='userSpaceOnUse'
						cx='-60'
						cy='31'
						r='32'
					>
						<stop stopColor='#effff7' />
						<stop offset='1' stopColor='#bcffdf' stopOpacity='0' />
					</radialGradient>
				)}
			</defs>
			{effect === "stem" && (
				<path
					data-stem=''
					d='M-15 117L69 33'
					stroke='currentColor'
					strokeWidth='17'
					opacity='0'
					pathLength='1'
					strokeDasharray='1'
				/>
			)}
			<g
				id={id + "-head"}
				clipPath={effect === "cycle" ? "url(#" + id + ")" : undefined}
			>
				<g data-horizontal=''>
					<path
						transform={orientation}
						d='M78.5,0H47.1L7,40.1c0,0-15.7,14.2,0,29.9L78.5,0z'
					/>
				</g>
				<g data-vertical=''>
					<path
						transform={orientation}
						d='M93.6,135.8H64L26.3,98.1c0,0-14.8-13.3,0-28.1L93.6,135.8z'
					/>
				</g>
			</g>
			{effect === "light" && (
				<use href={"#" + id + "-head"} fill={"url(#" + id + ")"} />
			)}
		</svg>
	)
}

function animate(root: HTMLElement, effect: Effect) {
	const select = gsap.utils.selector(root)
	const timeline = gsap.timeline()
	const horizontal = select("[data-horizontal]")
	const vertical = select("[data-vertical]")
	if (effect === "light") {
		const light = select("[data-light]")
		return timeline
			.set(light, { attr: { cx: -60, cy: 31 } })
			.to(light, { attr: { cx: 67 }, duration: 0.25, ease: "sine.out" })
			.to(light, { attr: { cy: 184 }, duration: 0.28, ease: "sine.in" }, 0.27)
	}
	if (effect === "stem") {
		const stem = select("[data-stem]")
		timeline
			.fromTo(
				stem,
				{ strokeDashoffset: 1, opacity: 0 },
				{ strokeDashoffset: 0, opacity: 1, duration: 0.26, ease: "power2.out" },
				0,
			)
			.to(
				stem,
				{ strokeDashoffset: -1, opacity: 0, duration: 0.25, ease: "power2.in" },
				0.31,
			)
	}
	;[horizontal, vertical].forEach((stroke, i) => {
		const start = i * 0.04
		if (effect === "cycle") {
			const exit = i ? { y: -134 } : { x: 112 }
			const entry = i ? { y: 134 } : { x: -112 }
			timeline
				.to(stroke, { ...exit, duration: 0.15, ease: "power2.in" }, start)
				.set(stroke, entry, start + 0.15)
				.to(
					stroke,
					{ x: 0, y: 0, duration: 0.23, ease: "power3.out" },
					start + 0.15,
				)
		} else {
			if (effect === "reform") {
				timeline
					.to(
						stroke,
						{
							...(i ? { y: 23 } : { x: -23 }),
							opacity: 0.23,
							duration: 0.16,
							ease: "power2.in",
						},
						start,
					)
					.to(
						stroke,
						{ x: 0, y: 0, opacity: 1, duration: 0.26, ease: "power2.out" },
						start + 0.16,
					)
			}
			timeline
				.to(stroke, { fill: "#ceffe6", duration: 0.09 }, start + 0.18)
				.to(
					stroke,
					{ fill: getComputedStyle(root).color, duration: 0.15 },
					start + 0.27,
				)
		}
	})
	return timeline
}

function Study({
	email,
	slow,
	reduced,
	effect,
	title,
}: { effect: Effect; title: string } & Props) {
	const row = useRef<HTMLDivElement>(null)
	const arrow = useRef<gsap.core.Timeline | null>(null)
	const text = useRef<gsap.core.Timeline | null>(null)
	const speed = slow ? 0.25 : 1
	useEffect(() => {
		arrow.current?.timeScale(speed)
		text.current?.timeScale(speed)
	}, [speed])
	useEffect(
		() => () => {
			arrow.current?.revert()
			text.current?.revert()
		},
		[reduced],
	)
	function play(link = false) {
		const root = row.current
		if (!root || reduced) return
		if (!arrow.current?.isActive())
			arrow.current = animate(root, effect).timeScale(speed)
		if (link && !text.current?.isActive()) {
			const letters = Array.from(
				root.querySelectorAll<HTMLElement>("[data-link-text] > span"),
			)
			text.current = organicDissipation(letters, getComputedStyle(root).color)
				.timeScale(speed)
				.play()
		}
	}
	return (
		<div ref={row} className={styles["study"]}>
			<h3>{title}</h3>
			<a
				className={footer["email"]}
				href={"mailto:" + email}
				aria-label={email}
				onPointerEnter={(event) => {
					if (event.pointerType !== "touch") play(true)
				}}
				onFocus={(event) => {
					if (event.currentTarget.matches(":focus-visible")) play(true)
				}}
			>
				<LinkText>{email + " "}</LinkText>
				<Arrow effect={effect} />
			</a>
			<button
				type='button'
				aria-label={"Replay " + title}
				onPointerEnter={(event) => {
					if (event.pointerType !== "touch") play()
				}}
				onClick={() => play()}
			>
				<Arrow effect={effect} />
			</button>
		</div>
	)
}

export function ArrowStudies(props: Props) {
	return experiments.map(([effect, title], index) => (
		<Study
			key={effect}
			{...props}
			effect={effect}
			title={"0" + (index + 1) + " — " + title}
		/>
	))
}
