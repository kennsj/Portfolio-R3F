import gsap from "gsap"
import { useLayoutEffect, useRef, useState, type RefObject } from "react"
import { choreography } from "../../app/components/Layout/Header/hero-choreography/choreography"
import type { Config } from "../../app/components/Layout/Header/hero-choreography/configuration"

export function usePlayback(
	root: RefObject<HTMLElement>,
	config: Config,
	reduced: boolean,
	locale: string,
) {
	const timeline = useRef<HTMLInputElement>(null)
	const output = useRef<HTMLOutputElement>(null)
	const [playing, setPlaying] = useState(!reduced)
	const [speed, setSpeed] = useState(1)
	const [loop, setLoop] = useState(false)
	const position = useRef(0)
	const draw = useRef<(time: number) => void>(() => {})
	const end = useRef(0)
	const previous = useRef(config.variation)
	useLayoutEffect(() => {
		if (previous.current !== config.variation) {
			position.current = 0
			setPlaying(!reduced)
			previous.current = config.variation
		}
		if (reduced) setPlaying(false)
		const stage = root.current!
		const range = timeline.current!
		let scene: ReturnType<typeof choreography>
		let disposed = false
		function rebuild() {
			if (disposed) return
			scene?.dispose()
			scene = choreography(stage, config, reduced)
			end.current = scene.duration
			range.max = String(scene.duration)
			draw.current = (value) => {
				const t = Math.min(value, scene.duration)
				position.current = t
				scene.draw(t)
				range.value = String(t)
				range.style.setProperty("--played", (100 * t) / scene.duration + "%")
				output.current!.value =
					t.toFixed(2) + " / " + scene.duration.toFixed(2) + " s"
			}
			draw.current(reduced ? scene.duration : position.current)
		}
		rebuild()
		const observer = new ResizeObserver((entries) => {
			if (
				entries.some(
					(entry) => sizes.get(entry.target) !== entry.contentRect.width,
				)
			) {
				for (const entry of entries)
					sizes.set(entry.target, entry.contentRect.width)
				rebuild()
			}
		})
		const sizes = new Map<Element, number>()
		for (const node of stage.querySelectorAll(
			"h1, [data-metadata-item], [data-feature-media]",
		)) {
			sizes.set(node, node.getBoundingClientRect().width)
			observer.observe(node)
		}
		if (!document.fonts.check('700 1em "Hanken Grotesk"'))
			document.fonts.ready.then(rebuild)
		return () => {
			disposed = true
			observer.disconnect()
			scene.dispose()
		}
	}, [config, reduced, locale, root])
	useLayoutEffect(() => {
		if (!playing || reduced) return
		let hold = 0
		const tick = (_: number, delta: number) => {
			if (document.hidden) return
			if (position.current < end.current)
				draw.current(position.current + delta * 0.001 * speed)
			if (position.current >= end.current) {
				if (!loop) setPlaying(false)
				else if ((hold += delta) >= 650) {
					hold = 0
					draw.current(0)
				}
			}
		}
		gsap.ticker.add(tick)
		return () => {
			gsap.ticker.remove(tick)
		}
	}, [playing, reduced, speed, loop])
	function replay() {
		if (reduced) return
		draw.current(0)
		setPlaying(true)
	}
	function toggle() {
		if (!playing && position.current >= end.current) replay()
		else setPlaying(!playing)
	}
	function seek(t: number) {
		setPlaying(false)
		draw.current(t)
	}
	return {
		timeline,
		output,
		playing,
		speed,
		setSpeed,
		loop,
		setLoop,
		seek,
		toggle,
		replay,
	}
}
