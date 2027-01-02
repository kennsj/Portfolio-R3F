import { noiseField, surface } from "../../app/components/formation"
import { smooth, type Settings } from "../motion"

export type Box = { x: number; y: number; width: number; height: number }

export function createLight(
	root: HTMLElement,
	photo: HTMLImageElement,
	target: Box,
	origin: number[],
	passing: boolean,
	tint: boolean,
	settings: Settings,
) {
	const width = 280,
		height = Math.round((width * root.clientHeight) / root.clientWidth)
	const light = surface(width, height)
	const frame = light.createImageData(width, height)
	const { noise, diffusion, spread, displacement, intensity } = settings
	const folds = noiseField(width, height, 7 * noise, 3 * noise, 87, 3)
	const threads = noiseField(width, height, 41 * noise, 3 * noise, 9, 2)
	const [ox, oy] = origin
	const reach = Math.hypot(Math.max(ox, 1 - ox), 0.36 * Math.max(oy, 1 - oy))
	const arrival = new Float32Array(width * height)
	const color = getComputedStyle(root)
		.getPropertyValue("--tertiary-color")
		.trim()
	light.fillStyle = tint ? "#90cfe1" : color
	light.fillRect(0, 0, 1, 1)
	const rgb = light.getImageData(0, 0, 1, 1).data
	for (let i = 0; i < arrival.length; i++) {
		const x = (i % width) / width,
			y = Math.floor(i / width) / height
		const travel = Math.hypot(x - ox, 0.36 * (y - oy))
		arrival[i] =
			0.1 +
			0.76 *
				smooth(travel * (1 + folds[i] * 0.58 + threads[i] * 0.16), 0, reach)
		frame.data.set(rgb, i * 4)
	}
	const mask = passing ? surface(width, height) : null
	const alpha = mask?.createImageData(width, height)
	const pixels = Math.min(1440, Math.round(root.clientWidth * devicePixelRatio))
	const image = passing
		? surface(pixels, Math.round((pixels * height) / width))
		: null
	if (image) root.append(image.canvas)
	light.canvas.style.mixBlendMode = "screen"
	root.append(light.canvas)

	function crossing(x: number, y: number) {
		return arrival[
			Math.floor(Math.min(0.999, Math.max(0, y)) * height) * width +
				Math.floor(Math.min(0.999, Math.max(0, x)) * width)
		]
	}
	function paint(p: number, box: Box) {
		const pulse = Math.sin(Math.PI * p)
		const softness = 0.035 + 0.035 * diffusion
		const envelope = passing
			? smooth(p, 0, 0.16) * (1 - smooth(p, 0.81, 1))
			: pulse ** 1.6
		const drift = Math.cos(5 * p),
			ripple = Math.sin(6 * p)
		const bleed = 0.11 * spread * smooth(p, 0.19, 0.68)
		for (let i = 0; i < arrival.length; i++) {
			const x = (i % width) / width,
				y = Math.floor(i / width) / height
			const flow = folds[i] * drift + threads[i] * ripple
			const density = 0.68 + threads[i] * 1.1 + flow * 0.55
			let glow: number
			if (alpha) {
				const d = p - arrival[i] + flow * 0.065 * pulse
				alpha.data[i * 4 + 3] = 255 * smooth(d, -softness, softness)
				const tail =
					smooth(d, -softness, 0) * (1 - smooth(d, 0, 0.18 + 0.08 * spread))
				glow = 0.62 * (1 - smooth(Math.abs(d), 0, softness)) + 0.42 * tail
			} else {
				const edge = Math.min(
					x - box.x,
					box.x + box.width - x,
					((y - box.y) * height) / width,
					((box.y + box.height - y) * height) / width,
				)
				const d = edge + flow * 0.068 - bleed
				glow =
					(1 - smooth(Math.abs(d), 0, softness * 1.65)) * 0.62 +
					0.22 * (1 - smooth(Math.abs(edge), 0, 0.23))
			}
			frame.data[i * 4 + 3] = 255 * intensity * density * glow * envelope
		}
		light.putImageData(frame, 0, 0)
		if (!image || !mask || !alpha) return
		mask.putImageData(alpha, 0, 0)
		const w = image.canvas.width,
			h = image.canvas.height
		image.clearRect(0, 0, w, h)
		// Refract only rows crossing the front, leaving the resolved photograph sharp.
		const top = target.y * h
		image.drawImage(photo, 0, top, w, h - top)
		for (let row = Math.ceil(target.y * height); row < height; row++) {
			const start = Math.round((row * h) / height),
				end = Math.round(((row + 1) * h) / height)
			const sourceY = (start - top) / (h - top)
			for (let col = 0; col < width; col += 5) {
				const i = row * width + col
				const strength = 1 - smooth(Math.abs(p - arrival[i]), 0, softness * 1.5)
				if (!strength) continue
				const left = Math.round((col * w) / width),
					right = Math.round(((col + 5) * w) / width)
				const shift = displacement * folds[i] * 0.035 * strength
				image.drawImage(
					photo,
					(left / w + shift) * photo.naturalWidth,
					sourceY * photo.naturalHeight,
					((right - left) / w) * photo.naturalWidth,
					((end - start) / (h - top)) * photo.naturalHeight,
					left,
					start,
					right - left,
					end - start,
				)
			}
		}
		image.globalCompositeOperation = "destination-in"
		image.drawImage(mask.canvas, 0, 0, w, h)
		image.globalCompositeOperation = "source-over"
	}
	return {
		paint,
		crossing,
		dispose() {
			light.canvas.remove()
			image?.canvas.remove()
		},
	}
}
