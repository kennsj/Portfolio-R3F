export const variations = ["A — Atmospheric", "B — Signal", "C — Hybrid"]
export const groups = {
	sky: "Atmosphere",
	logo: "Monogram",
	heading: "H1 formation",
	role: "Role",
	nav: "Navigation",
	language: "Language",
	contact: "Contact",
	photo: "Photograph",
	indicator: "KP light",
	divider: "Divider",
	labels: "Project labels",
	metadata: "Metadata",
}
export type Group = keyof typeof groups
export type Timing = { start: number; duration: number }
const timing = (start: number, duration: number) => ({ start, duration })

export function preset(index: number) {
	const a = index === 0,
		b = index === 1
	return {
		version: 1,
		variation: ["A", "B", "C"][index],
		seed: 6714,
		diffusion: a ? 1.45 : b ? 0.15 : 1,
		randomness: a ? 1.35 : b ? 0 : 1,
		stagger: a ? 1.25 : 1,
		edge: a ? 0 : b ? 0.85 : 0.48,
		imageIntensity: a ? 1 : b ? 0 : 0.8,
		groups: {
			sky: timing(0, 1.4),
			logo: timing(0.1, a ? 0.88 : b ? 0.45 : 0.65),
			heading: timing(0.2, 2.2),
			role: timing(0.55, a ? 1.1 : b ? 0.64 : 0.85),
			nav: timing(0.75, a ? 0.95 : b ? 0.6 : 0.75),
			language: timing(0.9, b ? 0.4 : 0.55),
			contact: timing(0.95, b ? 0.5 : 0.65),
			photo: timing(1.05, a ? 1.4 : b ? 0.84 : 1.15),
			indicator: timing(1.15, b ? 0.28 : 0.4),
			divider: timing(1.2, a ? 1.05 : b ? 0.78 : 0.95),
			labels: timing(1.35, a ? 1 : b ? 0.6 : 0.85),
			metadata: timing(1.4, a ? 0.78 : b ? 0.32 : 0.4),
		} satisfies Record<Group, Timing>,
	}
}
export type Config = ReturnType<typeof preset>

export function generator(seed: number) {
	return () => {
		seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
		return seed / 4294967296
	}
}
export const clamp = (v: number) => (v >= 1 - 1e-7 ? 1 : Math.max(0, v))
export const progress = (time: number, group: Timing) =>
	clamp((time - group.start) / group.duration)

// The first part of the sweep lights the short section above KP.
// After that, invert the eased travel to find each text crossing.
export function schedule(config: Config, crossings: number[]) {
	const { divider, metadata } = config.groups
	const sweep = divider.duration * 0.79
	const starts = crossings.map(
		(distance, i) =>
			metadata.start +
			(config.variation === "A"
				? 0.13 * i * config.stagger
				: sweep * (1 - (1 - clamp(distance)) ** (1 / 1.25))),
	)
	const duration = Math.max(
		...Object.values(config.groups).map((g) => g.start + g.duration),
		...starts.map((t) => t + metadata.duration),
	)
	return { starts, duration }
}
