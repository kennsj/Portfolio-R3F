import gsap from "gsap"
import ScrollSmoother from "gsap/ScrollSmoother"
import { ScrollTrigger } from "gsap/ScrollTrigger"
import {
	projectTransitionsEnabled,
	workTransition,
} from "../components/Experiences/workTransitionStore"
import { stripLocalePrefix } from "../utils/locale-path"
import { deterministicCharacterOrder } from "./use-character-reveal"
import { orderedProjectData } from "../components/Layout/Project/project-data"
import styles from "../components/Layout/Project/projects.module.css"

export const experiment = projectTransitionsEnabled
const travel = workTransition.travel
type Origin = {
	slug: string
	scroll: number
	drift?: { x: number; y: number }
}

let origin: Origin | undefined
let route = ""
let homeKey: string | undefined
let interrupted = false
let leavingHome = false
let restoreFrame = 0
let pending:
	| { path: string; reverse: boolean; enter: () => void; dispose: () => void }
	| undefined
export const projectArrival = () => !!pending && !pending.reverse

export function restoringProject(path: string) {
	return (
		experiment &&
		(pending?.path === path || (interrupted && stripLocalePrefix(path) === "/"))
	)
}

function restoreScroll(y: number) {
	const smoother = ScrollSmoother.get()
	if (smoother) {
		gsap.killTweensOf(smoother, "scrollTop")
		smoother.scrollTop(y)
	}
	window.scrollTo(0, y)
}

function elements(slug: string, home: boolean) {
	const title = document.querySelector<HTMLElement>(
		home ? `[data-project-name="${slug}"]` : "#main-content h1",
	)
	const row = title?.closest("li")
	const frame = home
		? row?.querySelector<HTMLElement>("[data-project-frame]")
		: document.querySelector<HTMLElement>("[data-project-hero-media]")
	return { title, row, frame, image: frame?.querySelector("img") }
}

function composition(project: boolean) {
	return {
		depth: project ? 1 : 0,
		x: project ? 0.026 : 0,
		y: project ? -0.018 : 0,
	}
}

export function cancelProjectTransition() {
	if (!pending) return
	pending.dispose()
	pending = undefined
	travel.active = false
	gsap.to(travel, {
		...composition(route.startsWith("/project/")),
		duration: 0.45,
		ease: "power2.out",
		overwrite: true,
	})
}

export function projectRouteRendered(path: string, key?: string) {
	leavingHome = false
	route = stripLocalePrefix(path)
	if (route === "/") homeKey = key
	if (pending?.path === path) {
		if (
			!document.querySelector(
				pending.reverse ? "[data-project-list]" : "[data-project-hero-media]",
			)
		) {
			cancelProjectTransition()
			return
		}
		pending.enter()
		return
	}

	if (!pending) {
		const target = composition(route.startsWith("/project/"))
		if (gsap.isTweening(travel))
			gsap.to(travel, { ...target, duration: 0.45, overwrite: true })
		else Object.assign(travel, target)
	}
}

// The root beforeLoad also runs for history navigation, while the outgoing DOM is still measurable.
export function prepareProjectTransition(
	path: string,
	hash: string,
	signal: AbortSignal,
	key?: string,
) {
	cancelProjectTransition()
	const target = stripLocalePrefix(path)
	// Back can cancel the exit before React ever unmounts the list.
	cancelAnimationFrame(restoreFrame)
	interrupted = leavingHome && target === "/" && key === homeKey
	leavingHome = false
	if (interrupted && origin) {
		const scroll = origin.scroll
		restoreFrame = requestAnimationFrame(() => {
			restoreFrame = requestAnimationFrame(() => {
				restoreScroll(scroll)
				interrupted = false
			})
		})
		return
	}
	const reverse = target === "/" && route.startsWith("/project/")
	const slug = (reverse ? route : target).split("/")[2]
	if (
		!orderedProjectData.some(
			(project) => project.slug === slug && !project.comingSoon,
		) ||
		(!reverse && (route !== "/" || !target.startsWith("/project/"))) ||
		(reverse &&
			(origin?.slug !== slug || (key !== homeKey && hash && hash !== "work")))
	)
		return
	const main = document.getElementById("main-content")
	if (!main) return
	const source = elements(slug, !reverse)
	if (!source.title) return
	const rect = source.frame?.getBoundingClientRect()
	const work = document.getElementById("work")?.getBoundingClientRect()
	if (!reverse && work && source.row) {
		leavingHome = true
		origin = {
			slug,
			scroll: ScrollSmoother.get()?.scrollTop() ?? window.scrollY,
		}
	}
	const motion = matchMedia("(prefers-reduced-motion: reduce)")
	const moving = !motion.matches
	const titleRect = source.title.getBoundingClientRect()
	const titleStyle = getComputedStyle(source.title)
	const sourceSize = parseFloat(titleStyle.fontSize)
	const title = document.createElement("span")
	const media = document.createElement("div")
	const visible = (box: DOMRect) =>
		box.width > 0 && box.bottom > 0 && box.top < innerHeight
	const sharedImage =
		moving && source.image?.naturalWidth && rect && visible(rect)
	const sharedTitle = moving && visible(titleRect)
	const context = gsap.context(() => {})
	const timeline = gsap.timeline()
	let frame = 0
	let release!: () => void
	const ready = new Promise<void>((resolve) => {
		release = resolve
	})
	const dispose = () => {
		signal.removeEventListener("abort", cancelProjectTransition)
		motion.removeEventListener("change", cancelProjectTransition)
		window.removeEventListener("wheel", cancelProjectTransition)
		window.removeEventListener("touchmove", cancelProjectTransition)
		cancelAnimationFrame(frame)
		timeline.kill()
		context.revert()
		title.remove()
		media.remove()
		release()
	}
	const revealDestination = () => {
		const destination = elements(slug, reverse)
		const end = destination.frame?.getBoundingClientRect()
		const heading = destination.title
		const finish = () => {
			timeline.progress(1)
			dispose()
			pending = undefined
			travel.active = false
		}
		if (!moving) {
			Object.assign(travel, composition(!reverse))
			finish()
			return
		}
		const ease = "power2.inOut"
		context.add(() => {
			const arrival = gsap.timeline({ onComplete: finish })
			if (sharedImage && end?.width && destination.image) {
				gsap.set(destination.frame, { visibility: "hidden" })
				arrival.to(
					media,
					{
						x: end.left - rect.left,
						y: end.top - rect.top,
						width: end.width,
						height: end.height,
						rotation: 0,
						duration: 0.76,
						ease,
					},
					0,
				)
				arrival.to(
					media.firstChild,
					{
						filter: getComputedStyle(destination.image).filter,
						duration: 0.76,
						ease,
					},
					0,
				)
			}
			if (sharedTitle && heading) {
				const box = heading.getBoundingClientRect()
				const style = getComputedStyle(heading)
				gsap.set(heading, { visibility: "hidden" })
				arrival.to(
					title,
					{
						x: box.left - titleRect.left,
						y: box.top + box.height / 2 - titleRect.top - titleRect.height / 2,
						scale: parseFloat(style.fontSize) / sourceSize,
						fontWeight: style.fontWeight,
						color: style.color,
						duration: 0.74,
						ease,
					},
					0,
				)
			}
			if (!reverse) {
				const copy = main.querySelectorAll("header p")
				arrival.from(
					copy,
					{
						opacity: 0,
						y: 8,
						duration: 0.44,
						stagger: 0.065,
						ease: "power2.out",
					},
					0.4,
				)
			}
			arrival.to(main, { opacity: 1, duration: 0.4, ease: "power2.out" }, 0.39)
		})
	}
	const enter = () => {
		cancelAnimationFrame(frame)
		// Allow TanStack scroll restoration and pinned home sections to settle first.
		frame = requestAnimationFrame(() => {
			ScrollTrigger.refresh()
			restoreScroll(reverse ? (origin?.scroll ?? 0) : 0)
			frame = requestAnimationFrame(revealDestination)
		})
	}
	pending = { path, reverse, enter, dispose }
	signal.addEventListener("abort", cancelProjectTransition, { once: true })
	motion.addEventListener("change", cancelProjectTransition, { once: true })
	travel.active = true
	gsap.killTweensOf(travel)
	if (!moving) {
		release()
		return ready
	}
	window.addEventListener("wheel", cancelProjectTransition, { passive: true })
	window.addEventListener("touchmove", cancelProjectTransition, {
		passive: true,
	})
	if (sharedImage && source.image) {
		media.className = styles["project-transition-overlay"]
		media.setAttribute("aria-hidden", "true")
		const image = new Image()
		image.src = source.image.currentSrc || source.image.src
		image.style.filter = getComputedStyle(source.image).filter
		media.append(image)
		document.body.append(media)
		gsap.set(media, {
			left: rect.left,
			top: rect.top,
			width: rect.width,
			height: rect.height,
			rotation: source.frame ? gsap.getProperty(source.frame, "rotation") : 0,
		})
	}
	if (sharedTitle) {
		title.className = styles["transition-title"]
		title.textContent = source.title.textContent
		title.setAttribute("aria-hidden", "true")
		document.body.append(title)
		gsap.set(title, {
			left: titleRect.left,
			top: titleRect.top,
			fontFamily: titleStyle.fontFamily,
			fontWeight: titleStyle.fontWeight,
			fontSize: titleStyle.fontSize,
			lineHeight: titleStyle.lineHeight,
			letterSpacing: titleStyle.letterSpacing,
			color: titleStyle.color,
		})
	}
	// Offset sampling opposite the screen-space motion. Retrace that same point on return.
	const focus = sharedImage ? rect : titleRect
	if (!reverse && origin)
		origin.drift = {
			x: (0.5 - (focus.left + focus.width / 2) / innerWidth) * 0.07,
			y: ((focus.top + focus.height / 2) / innerHeight - 0.5) * 0.07,
		}
	const { depth, x, y } = composition(!reverse)
	timeline
		.to(travel, {
			...origin?.drift,
			duration: reverse ? 0.73 : 0.32,
			ease: "sine.inOut",
		})
		.to(travel, { x, y, duration: reverse ? 0.32 : 0.73, ease: "sine.inOut" })
		.to(travel, { depth, duration: 1.05, ease: "sine.inOut" }, 0)
	context.add(() => {
		if (sharedTitle) gsap.set(source.title, { visibility: "hidden" })
		if (sharedImage)
			gsap.set([source.frame, source.image], { visibility: "hidden" })
		const surrounding = Array.from(
			main.querySelectorAll<HTMLElement>(
				reverse
					? "header p"
					: "[data-project-list] h3, [data-project-details] > :is(span,a)",
			),
		).filter((node) => !node.contains(source.title))
		const ordered = deterministicCharacterOrder(surrounding.length).map(
			(index) => surrounding[index],
		)
		if (ordered.length)
			gsap.to(ordered, {
				opacity: 0,
				y: -5,
				stagger: { amount: 0.075 },
				duration: 0.18,
				ease: "power2.in",
			})
		gsap.to(main, {
			opacity: 0,
			duration: 0.24,
			ease: "sine.inOut",
			onComplete: release,
		})
	})
	return ready
}

if (import.meta.hot)
	import.meta.hot.dispose(() => {
		cancelAnimationFrame(restoreFrame)
		cancelProjectTransition()
		gsap.killTweensOf(travel)
	})
