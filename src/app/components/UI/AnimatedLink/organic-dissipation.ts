import gsap from "gsap"

const { random, shuffle } = gsap.utils

export function organicDissipation(
	letters: HTMLElement[],
	accent: string,
	diffusion = 1,
	intensity = 1,
) {
	const timeline = gsap.timeline({ paused: true })
	const order = shuffle(letters.map((_, i) => i))
	const light = gsap.utils.interpolate(
		accent,
		"#fff",
		Math.min(0.5, 0.66 * 0.4 * intensity),
	)

	letters.forEach((letter, i) => {
		// Keep a late finish in the pattern even for short labels.
		const late = order[i] === 0
		const start = random(late ? 0.13 : 0, 0.16)
		const fade = random(0.08, 0.14)
		const restore = start + fade
		const rise = random(
			late ? Math.max(0.2, 0.45 - restore) : 0.2,
			Math.min(0.32, 0.55 - restore),
		)
		const faint = !late && (order[i] === 1 || Math.random() < 0.2)
		const floor = faint ? random(0.72, 0.9) : random(0.05, 0.35)
		const blur = Math.min(2, (1 - floor) * random(1.3, 2.4) * diffusion)
		const peak = rise * 0.25
		timeline
			.to(
				letter,
				{
					opacity: floor,
					filter: `blur(${blur}px)`,
					duration: fade,
					ease: "sine.inOut",
				},
				start,
			)
			.to(
				letter,
				{
					opacity: 1,
					filter: "blur(0px)",
					duration: rise,
					ease: "power2.out",
					clearProps: "filter,opacity",
				},
				restore,
			)
			.to(letter, { color: light, duration: peak }, restore)
			.to(letter, { color: accent, duration: rise - peak }, restore + peak)
	})
	return timeline.duration(1.8)
}
