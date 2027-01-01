export const variations = ["A — Atmospheric", "B — Signal", "C — Hybrid"]
export const groups = {
	sky: "Atmosphere", logo: "Monogram", heading: "H1 formation",
	role: "Role", nav: "Navigation", language: "Language", contact: "Contact",
	photo: "Photograph", indicator: "KP light", divider: "Divider",
	labels: "Project labels", metadata: "Metadata",
}
export type Group = keyof typeof groups
export type Timing = { start: number; duration: number }
const timing = (start: number, duration: number) => ({ start, duration })

export function preset(index: number) {
	const a = index === 0, b = index === 1
	return {
		version: 1, variation: ["A","B","C"][index], seed: 6714,
		diffusion: a ? 1.45 : b ? 0.15 : 1,
		randomness: a ? 1.35 : b ? 0 : 1, stagger: a ? 1.25 : 1,
		edge: a ? 0 : b ? 0.85 : 0.48,
		imageIntensity: a ? 1 : b ? 0 : 0.8,
		groups: {
			sky: timing(0,1.4), logo: timing(.1,a ? .88 : b ? .45 : .65),
			heading: timing(.2,2.2), role: timing(.55,a ? 1.1 : b ? .64 : .85),
			nav: timing(.75,a ? .95 : b ? .6 : .75), language: timing(.9,b ? .4 : .55),
			contact: timing(.95,b ? .5 : .65), photo: timing(1.05,a ? 1.4 : b ? .84 : 1.15),
			indicator: timing(1.15,b ? .28 : .4), divider: timing(1.2,a ? 1.05 : b ? .78 : .95),
			labels: timing(1.35,a ? 1 : b ? .6 : .85), metadata: timing(1.4,a ? .78 : b ? .32 : .4),
		} satisfies Record<Group, Timing>,
	}
}
export type Config = ReturnType<typeof preset>

export function generator(seed: number) {
	return () => {
		seed = (Math.imul(seed,1664525) + 1013904223) >>> 0
		return seed / 4294967296
	}
}
export const clamp = (v:number) => Math.max(0, Math.min(1,v))
export const progress = (time:number, group:Timing) => clamp((time-group.start)/group.duration)

// The first part of the sweep lights the short section above KP.
// After that, invert the eased travel to find each text crossing.
export function schedule(config:Config, crossings:number[]) {
	const {divider,metadata} = config.groups
	const sweep = divider.duration * .79
	const starts = crossings.map((distance,i) => metadata.start + (
		config.variation === "A" ? .13 * i * config.stagger :
		sweep * (1 - (1 - clamp(distance)) ** (1 / 1.25))
	))
	const duration = Math.max(...Object.values(config.groups).map(g=>g.start+g.duration),...starts.map(t=>t+metadata.duration))
	return {starts,duration}
}
