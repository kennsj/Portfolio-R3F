import { useEffect, useRef } from "react"
import styles from "./sky.module.css"

// A still study of the curtain profile. Draw once, with no render loop.
export function Sky() {
	const canvas = useRef<HTMLCanvasElement>(null)
	useEffect(() => {
		const ctx = canvas.current?.getContext("2d")
		if (!ctx) return
		ctx.clearRect(0, 0, 1800, 360)
		const { sin, cos, exp } = Math
		ctx.globalCompositeOperation = "screen"
		const palette = getComputedStyle(canvas.current!)
		const mint = palette.getPropertyValue("--tertiary-color").trim()
		const moss = palette.getPropertyValue("--aurora-mint").trim()
		for (let layer = 0; layer < 2; layer++) {
			for (let i = 0; i < 3600; i++) {
				const t = i / 3600
				const phase = layer * 2.2
				const x = 1800 * t + 24 * sin(22 * t + phase) + 9 * sin(41 * t)
				const y =
					204 +
					70 * sin(15 * t + phase) +
					27 * sin(27 * t + phase) +
					9 * sin(47 * t) -
					layer * 44
				const length = 220 + 45 * sin(16 * t) + 23 * cos(89 * t)
				const glow = ctx.createLinearGradient(x, y + 50, x - 40, y - length)
				glow.addColorStop(0, moss + "00")
				glow.addColorStop(0.12, mint + "44")
				glow.addColorStop(0.18, mint)
				glow.addColorStop(0.32, mint + "99")
				glow.addColorStop(0.58, moss + "55")
				glow.addColorStop(1, moss + "00")
				ctx.globalAlpha =
					(0.18 - layer * 0.132) *
					(0.67 +
						0.15 * sin(60 * t) +
						0.12 * sin(i * 0.12 + 3 * cos(i * 0.035)) +
						0.06 * cos(i * 2)) *
					exp(-(((t - 0.69) / 0.24) ** 2))
				ctx.strokeStyle = glow
				ctx.lineWidth = 3
				ctx.beginPath()
				ctx.moveTo(x + 6, y + 50)
				ctx.quadraticCurveTo(
					x - 13,
					y - 120,
					x - 68 + 26 * sin(6 * t),
					y - length,
				)
				ctx.stroke()
			}
		}
	}, [])
	return (
		<canvas
			className={styles["sky"]}
			aria-hidden='true'
			width='1800'
			height='360'
			ref={canvas}
		/>
	)
}
