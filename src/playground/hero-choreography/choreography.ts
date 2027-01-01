import header from "../../app/components/Layout/Header/Header.module.scss"
import nav from "../../app/components/Layout/Nav/Nav.module.scss"
import {
	clamp,
	generator,
	progress,
	schedule,
	type Config,
	type Group,
} from "./configuration"
import { formations } from "./formation"

type Target = HTMLElement | SVGElement
const ease = (x: number) => x * x * (3 - 2 * x)

export function choreography(
	root: HTMLElement,
	config: Config,
	reduced: boolean,
) {
	const one = (selector: string) => root.querySelector<HTMLElement>(selector)!
	const all = (selector: string) =>
		Array.from(root.querySelectorAll<Target>(selector))
	const [location, clock, kp] = all("[data-metadata-item]")
	const dot = one("[data-metadata-item] i")
	const rail = one("." + header["metadata-line"])
	const bounds = rail.getBoundingClientRect()
	const width = Math.max(1, bounds.width)
	const marker = dot.getBoundingClientRect()
	const origin = clamp((marker.left + marker.width / 2 - bounds.left) / width)
	const mobile = matchMedia("(max-width: 600px)").matches
	const crossings = [
		0,
		...[clock, location].map((node, i) => {
			// Measure the text, since the desktop location cell fills an entire column.
			const range = document.createRange()
			range.selectNodeContents(node)
			const box = range.getBoundingClientRect()
			return mobile
				? [0.5, 0.92][i]
				: 1 - (box.left + box.width / 2 - bounds.left) / (width * origin)
		}),
	]
	const { duration, starts } = schedule(config, crossings)
	const { groups, variation } = config
	const signal = variation === "B",
		atmospheric = variation === "A"
	const random = generator(config.seed + 1)
	const tasks: ((t: number) => void)[] = []
	const saved = new Map<Target, string | null>()
	function remember(node: Target) {
		if (!saved.has(node)) saved.set(node, node.getAttribute("style"))
	}
	function track(
		key: Group,
		fn: (p: number) => void,
		start = groups[key].start,
		length = groups[key].duration,
	) {
		let last = -1
		tasks.push((t) => {
			const p = clamp((t - start) / length)
			if (p !== last) fn(p)
			last = p
		})
	}
	function emerge(node: Target, p: number, blur: number, directional: boolean) {
		node.style.opacity = p === 1 ? "" : String(ease(clamp(p * 1.12)))
		node.style.visibility = p === 0 ? "hidden" : "visible"
		const radius = config.diffusion * blur * (1 - p) ** 2
		node.style.filter = radius > 0.06 ? `blur(${radius}px)` : ""
		if (directional)
			node.style.clipPath =
				p === 1 ? "" : `inset(0 ${100 * (1 - p) ** 2.3}% 0 0)`
	}
	function cluster(
		key: Group,
		targets: Target[],
		fractions: number[],
		blur: number,
		directional = signal,
	) {
		const offsets = targets.map(
			(_, i) =>
				clamp(
					(fractions[i] +
						(i ? (random() - 0.5) * 0.13 * config.randomness : 0)) *
						config.stagger,
				) * 0.8,
		)
		const span = 1 - Math.max(0, ...offsets)
		targets.forEach((node, i) => {
			remember(node)
			const g = groups[key]
			track(
				key,
				(p) => emerge(node, p, blur, directional),
				g.start + offsets[i] * g.duration,
				g.duration * span,
			)
		})
	}
	cluster("logo", all("[data-letter]"), [0, 0.18], 1.9, false)
	cluster("role", all("#hero-role > span"), [0, 0.24, 0.4], 2.2)
	cluster(
		"nav",
		all("." + nav["top-links"] + " a"),
		signal ? [0, 0.23, 0.46] : [0, 0.39, 0.14],
		1.55,
	)
	cluster("nav", all("." + nav["menu-toggle"]), [0], 1.2)
	cluster("language", all("." + nav.language), [0], 1.4)
	cluster(
		"contact",
		all("." + nav["contact-action"] + " > span"),
		[0, 0.17, 0.29],
		1.8,
	)
	cluster(
		"labels",
		all("[data-feature-label], [data-feature-caption]"),
		[0, 0.34],
		2,
	)
	const sky = one("[data-sky]")
	for (const node of [sky, kp, dot, clock, location, rail]) remember(node)
	track("sky", (p) => {
		sky.style.opacity = p === 1 ? "" : String(1 - (1 - p) ** 3)
	})
	track("indicator", (p) => {
		dot.style.opacity = String(ease(p))
		dot.style.boxShadow =
			p === 1
				? ""
				: `0 0 7px rgb(145 230 178 / ${0.45 * Math.sin(Math.PI * p)})`
	})
	track("divider", (p) => {
		const left = origin * (1 - clamp((p - 0.21) / 0.79)) ** 1.25
		const right = (1 - origin) * (1 - clamp(p / 0.21)) ** 2
		rail.style.clipPath =
			atmospheric || p === 1 ? "" : `inset(0 ${right * 100}% 0 ${left * 100}%)`
		rail.style.opacity =
			p === 1 ? "" : String(atmospheric ? ease(p) : clamp(p * 6))
		rail.style.setProperty("--front", left * 100 + "%")
		rail.style.setProperty(
			"--light",
			String(config.edge * clamp(p * 6) * clamp((1 - p) * 5)),
		)
	})
	;[kp, clock, location].forEach((node, i) => {
		track(
			"metadata",
			(p) => {
				if (node === kp) {
					// Keep the original green dot independent of the live value.
					kp.style.setProperty("--ink", String(ease(p)))
				} else emerge(node, p, atmospheric ? 2.6 : 0.9, signal)
			},
			starts[i],
		)
	})
	let time = 0
	const layers = reduced
		? null
		: formations(root, config, () =>
				layers?.image(progress(time, groups.photo)),
			)
	if (layers) {
		track("heading", layers.name)
		track("photo", layers.image)
	}
	return {
		duration,
		draw(t: number) {
			time = reduced ? duration + 1 : t
			for (const task of tasks) task(time)
		},
		dispose() {
			layers?.dispose()
			saved.forEach((style, node) =>
				style === null
					? node.removeAttribute("style")
					: node.setAttribute("style", style),
			)
		},
	}
}
