import gsap from "gsap"
import { useId, useRef, useEffect, type PointerEvent } from "react"
import {
	type ProjectProps,
	ProjectImage,
	projectSource,
} from "../project-image/project-image"
import { useInteraction, smooth } from "../motion"
import styles from "./hover-image.module.css"

export type HoverEffect = "light" | "bend" | "trails" | "combined"

export function HoverImage({
	fullWidth,
	effect,
	label,
	settings,
	project,
}: ProjectProps & { effect: HoverEffect; label: string }) {
	const id = "lens-" + useId().replace(/:/g, "")
	const { events, progress } = useInteraction(settings, 0.22)
	const {
		intensity,
		diffusion,
		displacement,
		noise,
		spread,
		duration,
		slow,
		reduced,
	} = settings
	const bend = effect === "bend" || effect === "combined"
	const trails = effect === "trails"
	const strength = smooth(progress) * (effect === "combined" ? 0.68 : 1)
	const pool = useRef<HTMLSpanElement>(null)
	const previous = useRef({ x: 0, y: 0, slot: 0 })
	useEffect(() => {
		const rays = Array.from(pool.current?.children ?? [])
		return () => {
			if (rays.length) gsap.killTweensOf(rays)
		}
	}, [reduced])

	function move(event: PointerEvent<HTMLDivElement>) {
		if (reduced) return
		const target = event.currentTarget
		const box = target.getBoundingClientRect()
		const x = event.clientX - box.left,
			y = event.clientY - box.top
		target.style.setProperty("--x", x + "px")
		target.style.setProperty("--y", y + "px")
		const last = previous.current
		const rays = pool.current?.children
		if (!rays || Math.hypot(x - last.x, y - last.y) < 6) return
		const index = last.slot % rays.length
		previous.current = { x, y, slot: last.slot + 1 }
		gsap.fromTo(
			rays[index],
			{ x, y, opacity: 0.29 * intensity, scaleY: 0.58 },
			{
				y: y - 12 * diffusion,
				scaleY: 1.2 + 0.3 * Math.sin(index),
				opacity: 0,
				duration: duration * (slow ? 1.4 : 0.35),
				overwrite: true,
				ease: "power2.out",
			},
		)
	}
	return (
		<div
			className={styles["target"]}
			tabIndex={0}
			role='group'
			aria-label={project.name + " — " + label}
			{...events}
			onPointerEnter={(event) => {
				events.onPointerEnter()
				move(event)
			}}
			onPointerMove={move}
			onFocus={(event) => {
				events.onFocus(event)
				if (event.currentTarget.matches(":focus-visible")) {
					event.currentTarget.style.removeProperty("--x")
					event.currentTarget.style.removeProperty("--y")
				}
			}}
		>
			<ProjectImage project={project} fullWidth={fullWidth}>
				{!reduced && (
					<>
						{trails && (
							<span className={styles["traces"]} ref={pool} aria-hidden='true'>
								{Array.from({ length: 14 }, (_, i) => (
									<span
										key={i}
										style={{
											width: 4 + spread * 3 + "%",
											height: 24 + diffusion * 32 + "%",
										}}
									/>
								))}
							</span>
						)}
						{strength > 0 && (
							<>
								{bend && (
									<svg
										aria-hidden='true'
										style={{
											opacity: strength,
											maskImage: `radial-gradient(ellipse ${12 + spread * 21}% ${18 + spread * 29}% at var(--x,50%) var(--y,50%), black 10%, transparent)`,
										}}
									>
										<defs>
											<filter id={id} colorInterpolationFilters='sRGB'>
												<feTurbulence
													type='fractalNoise'
													baseFrequency={`${noise * 0.018} ${noise * 0.006}`}
													numOctaves='2'
													result='flow'
												/>
												<feDisplacementMap
													in='SourceGraphic'
													in2='flow'
													scale={noise ? 16 * displacement : 0}
													xChannelSelector='R'
													yChannelSelector='G'
												/>
												<feGaussianBlur
													stdDeviation={`0 ${0.65 * diffusion}`}
												/>
											</filter>
										</defs>
										<image
											href={projectSource(project, fullWidth)}
											width='100%'
											height='100%'
											preserveAspectRatio='none'
											filter={`url(#${id})`}
										/>
									</svg>
								)}
								{effect !== "bend" && (
									<span
										className={styles["glow"]}
										style={{
											opacity: strength * intensity * 0.42,
											transform: `scale(${0.52 + 0.48 * strength},${0.72 + 0.28 * strength})`,
											width:
												(trails ? 5 : 22) + spread * (trails ? 4 : 27) + "%",
											height: 36 + diffusion * 54 + "%",
										}}
									>
										{!trails && (
											<span style={{ opacity: smooth(progress, 0.28, 1) }} />
										)}
									</span>
								)}
							</>
						)}
					</>
				)}
			</ProjectImage>
		</div>
	)
}
