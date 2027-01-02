import gsap from "gsap"
import "../../app/utils/motion"
import { formations } from "../../app/components/Layout/Header/hero-choreography/formation"
import {
	preset,
	generator,
} from "../../app/components/Layout/Header/hero-choreography/configuration"
import { defaults, smooth, type Settings } from "../motion"
import { createLight, type Box } from "./light"

export function createTransition(
	root: HTMLElement,
	variant: number,
	settings: Settings,
	tint: boolean,
) {
	const home = root.querySelector<HTMLElement>("[data-home]")!
	const project = root.querySelector<HTMLElement>("[data-project]")!
	const title = home.querySelector<HTMLElement>("[data-title]")!
	const heading = project.querySelector("h1")!
	const source = home.querySelector("img")!
	const photo = project.querySelector("img")!
	const passing = variant === 1,
		shared = variant === 2
	const head = { p: 0 }
	let tween: gsap.core.Tween | undefined
	let light: ReturnType<typeof createLight> | undefined
	let origin = [0.66, 0.55]
	let destination = false
	const ease = gsap.parseEase("shiftReveal")
	const config = preset(0)
	config.imageIntensity = 0.65 * settings.displacement
	const hero = formations(root, config, () => paint())
	const random = generator(config.seed)
	function letters(parent: HTMLElement) {
		let phase = 0
		return Array.from(
			parent.querySelectorAll<HTMLElement>("[data-letter]"),
			(node, i) => {
				if (!i || random() < 0.4) phase = random()
				return { node, delay: phase * 0.8 + random() * 0.2, crossing: 0 }
			},
		)
	}
	const outgoing = letters(home)
	const incoming = letters(project)
	const glyphs = letters(heading)
	const role = project.querySelector<HTMLElement>("[data-role]")!
	let start: Box, end: Box, first: Box, last: Box
	let bounds: DOMRect
	function measure(node: HTMLElement) {
		const r = node.getBoundingClientRect()
		return {
			x: (r.left - bounds.left) / bounds.width,
			y: (r.top - bounds.top) / bounds.height,
			width: r.width / bounds.width,
			height: r.height / bounds.height,
		}
	}
	function prepare() {
		light?.dispose()
		light = undefined
		bounds = root.getBoundingClientRect()
		start = measure(source)
		end = measure(photo)
		first = measure(title)
		last = measure(heading)
		if (!shared && photo.naturalWidth) {
			try {
				light = createLight(root, photo, end, origin, passing, tint, settings)
				if (passing)
					for (const letter of [...incoming, ...outgoing]) {
						const b = measure(letter.node)
						letter.crossing = light.crossing(
							b.x + b.width / 2,
							b.y + b.height / 2,
						)
					}
			} catch {
				light = undefined
			}
		}
	}
	function settle(open: boolean) {
		head.p = open ? 1 : 0
		light?.dispose()
		light = undefined
		hero.name(1)
		hero.image(1)
		for (const { node } of [...outgoing, ...incoming])
			node.removeAttribute("style")
		for (const node of [title, heading, source, role, photo])
			node.removeAttribute("style")
		home.style.opacity = open ? "0" : "1"
		project.style.opacity = open ? "1" : "0"
	}
	function paint() {
		const p = head.p
		if (p <= 0 || p >= 1) return
		home.style.opacity = project.style.opacity = "1"
		for (const { node, delay, crossing } of outgoing) {
			const time = passing && light ? crossing : 0.09 + delay * 0.23
			node.style.opacity = String(
				1 - smooth(p, time - 0.09, time + (passing ? 0.035 : 0.1)),
			)
		}
		if (passing) {
			for (const { node, crossing } of incoming)
				node.style.opacity = String(
					light
						? smooth(p, crossing + 0.025, crossing + 0.14)
						: smooth(p, 0.3, 0.85),
				)
			photo.style.opacity = light ? "0" : String(smooth(p, 0.15, 0.85))
			source.style.opacity = String(1 - smooth(p, light ? 0.86 : 0.2, 1))
			light?.paint(p, end)
			return
		}
		role.style.opacity = String(smooth(p, 0.47, 0.94))
		if (shared) {
			title.style.opacity = "0"
			const move = 1 - smooth(p, 0.04, 0.91)
			const x = (first.x - last.x) * bounds.width * move
			const y = (first.y - last.y) * bounds.height * move
			// Keep the glyph run aligned even when the fallback font has discrete weights.
			const scaleX = 1 + (first.width / last.width - 1) * move
			const scaleY = 1 + (first.height / last.height - 1) * move
			heading.style.transform = `translate3d(${x}px,${y}px,0) scale(${scaleX},${scaleY})`
			for (const { node, delay } of glyphs) {
				const t = 0.12 + 0.32 * delay
				const loss =
					smooth(p, t, t + 0.22) * (1 - smooth(p, t + 0.22, t + 0.53))
				node.style.opacity = String(1 - loss * (0.38 + 0.39 * delay))
				node.style.transform = `translateY(${-loss * 0.09}em)`
				node.style.textShadow = loss
					? `0 0 ${loss * 0.24}em ${tint ? "#90cfe1" : "var(--tertiary-color)"}`
					: ""
			}
			source.style.opacity = String(1 - smooth(p, 0, 0.56))
			hero.image(smooth(p, 0.13, 0.99))
			return
		}
		const t = ease(smooth(p, 0.05, 0.98))
		const box = {
			x: start.x * (1 - t),
			y: start.y + (end.y - start.y) * t,
			width: start.width + (1 - start.width) * t,
			height: start.height + (end.height - start.height) * t,
		}
		source.style.transform = `translate3d(${(box.x - start.x) * bounds.width}px,${(box.y - start.y) * bounds.height}px,0) scale(${box.width / start.width})`
		photo.style.opacity = "0"
		light?.paint(p, box)
		hero.name(smooth(p, 0.23, 1))
	}
	const resize = new ResizeObserver(() => {
		if (
			bounds &&
			tween?.isActive() &&
			Math.abs(bounds.width - root.getBoundingClientRect().width) > 0.5
		) {
			tween.kill()
			settle(destination)
		}
	})
	resize.observe(root)
	return {
		play(reverse: boolean, restart: boolean, point?: number[]) {
			destination = !reverse
			tween?.kill()
			if (settings.reduced || !photo.naturalWidth) {
				settle(destination)
				return
			}
			if (restart) settle(reverse)
			if (head.p === 0 || head.p === 1) {
				if (point && !reverse) {
					const r = root.getBoundingClientRect()
					origin = [
						(point[0] - r.left) / r.width,
						(point[1] - r.top) / r.height,
					]
				}
				prepare()
			}
			const target = Number(destination)
			tween = gsap.to(head, {
				p: target,
				duration:
					Math.abs(target - head.p) *
					gsap.utils.clamp(0.85, 1.1, settings.duration / defaults.duration) *
					(settings.slow ? 4 : 1),
				ease: "none",
				onUpdate: paint,
				onComplete: () => settle(destination),
			})
		},
		dispose() {
			tween?.kill()
			resize.disconnect()
			settle(false)
			hero.dispose()
			home.removeAttribute("style")
			project.removeAttribute("style")
		},
	}
}
