import gsap from "gsap"
import {
	useEffect,
	useRef,
	useState,
	useSyncExternalStore,
	type PointerEvent,
} from "react"
import { auroraTextRevealConfig as hero } from "../app/components/Layout/Header/aurora-text-reveal"

export const defaults = {
	duration: hero.duration,
	intensity: 1,
	diffusion: 1,
	displacement: 1,
	noise: 1,
	spread: 1,
}

export type Settings = typeof defaults & { slow: boolean; reduced: boolean }

const preference = matchMedia("(prefers-reduced-motion: reduce)")
function subscribe(update: () => void) {
	preference.addEventListener("change", update)
	return () => preference.removeEventListener("change", update)
}

export function useReducedMotion() {
	return useSyncExternalStore(subscribe, () => preference.matches)
}

export function smooth(value: number, start = 0, end = 1) {
	const x = Math.min(1, Math.max(0, (value - start) / (end - start)))
	return x * x * (3 - 2 * x)
}

// A reversible playhead keeps partial formations intact on rapid re-entry.
export function useInteraction(
	settings: Settings,
	factor: number,
	forward = false,
) {
	const [pointed, setPointed] = useState(false)
	const [focused, setFocused] = useState(false)
	const active = pointed || focused
	const [progress, setProgress] = useState(0)
	const playhead = useRef({ value: 0 })
	const { duration, slow, reduced } = settings
	useEffect(() => {
		const head = playhead.current
		const value = active ? 1 : 0
		if (reduced) {
			head.value = value
			setProgress(value)
			return
		}
		// A travelling line rests at odd integers and clears at even ones.
		const target = forward
			? value + 2 * Math.ceil((head.value - value) / 2)
			: value
		const distance = Math.abs(target - head.value)
		if (!distance) return
		const tween = gsap.to(head, {
			value: target,
			duration:
				duration *
				factor *
				(slow ? 4 : 1) *
				Math.min(distance, 1) *
				(active ? 1 : 0.8),
			ease: "none",
			onUpdate: () => setProgress(head.value),
		})
		return () => {
			tween.kill()
		}
	}, [active, duration, factor, slow, reduced, forward])

	return {
		progress: forward ? progress % 2 : progress,
		events: {
			onPointerEnter: () => setPointed(true),
			onPointerLeave: () => setPointed(false),
			onPointerCancel: () => setPointed(false),
			onPointerUp: (event: PointerEvent) => {
				if (event.pointerType === "touch") setPointed(false)
			},
			onFocus: (event: React.FocusEvent) =>
				setFocused(event.currentTarget.matches(":focus-visible")),
			onBlur: () => setFocused(false),
		},
	}
}
