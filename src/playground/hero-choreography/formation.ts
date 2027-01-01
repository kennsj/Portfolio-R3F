import { createAuroraTextReveal } from "../../app/components/Layout/Header/aurora-text-reveal"
import { createRefraction } from "../../app/components/Layout/Project/formation-image/refraction"
import { generator, type Config } from "./configuration"

export function formations(
	root: HTMLElement,
	config: Config,
	refresh: () => void,
) {
	const heading = root.querySelector("h1")!
	const media = root.querySelector<HTMLElement>("[data-feature-media]")!
	const img = media.querySelector("img")!
	let reveal: ReturnType<typeof createAuroraTextReveal>
	let photo: ReturnType<typeof createRefraction>
	let ready = false,
		failed = false,
		stopped = false,
		unsupported = false
	const visible = media.offsetWidth > 0
	if (visible && config.variation !== "B") {
		img.decode().then(
			() => {
				if (stopped) return
				ready = true
				refresh()
			},
			() => {
				if (!stopped) {
					failed = true
					refresh()
				}
			},
		)
	}

	function clearName() {
		reveal?.timeline.kill()
		reveal?.cleanup()
		reveal = undefined
	}
	function clearPhoto() {
		photo?.canvas.remove()
		photo = undefined
	}
	return {
		name(p: number) {
			if (p <= 0 || p >= 1) {
				clearName()
				heading.style.opacity = p ? "" : "0"
				return
			}
			if (!reveal && !unsupported) {
				reveal = createAuroraTextReveal(heading, {
					manual: true,
					random: generator(config.seed),
				})
				unsupported = !reveal
			}
			heading.style.opacity = reveal ? "" : String(p)
			reveal?.timeline.progress(p, false)
		},
		image(p: number) {
			if (!visible) return
			if (config.variation === "B") {
				media.style.clipPath =
					p === 1 ? "" : `inset(0 ${100 * (1 - p) ** 3}% 0 0)`
				return
			}
			if (p <= 0 || p >= 1 || !ready || failed) {
				clearPhoto()
				img.style.opacity = p === 1 ? "" : failed ? String(p) : "0"
				return
			}
			try {
				if (!photo) {
					photo = createRefraction(
						img,
						0,
						img.naturalHeight / img.naturalWidth,
						config.imageIntensity,
					)
					media.append(photo.canvas)
				}
				photo.paint(p)
				img.style.opacity = "0"
			} catch {
				failed = true
				clearPhoto()
				img.style.opacity = String(p)
			}
		},
		dispose() {
			stopped = true
			clearName()
			clearPhoto()
			heading.style.removeProperty("opacity")
			img.style.removeProperty("opacity")
			media.style.removeProperty("clip-path")
		},
	}
}
