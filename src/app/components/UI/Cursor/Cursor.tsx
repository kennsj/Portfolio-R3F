import { useEffect, useRef } from "react"
import gsap from "gsap"
import KMark from "../k-mark/k-mark"
import styles from "./Cursor.module.scss"

const Cursor = () => {
	const lensRef = useRef<HTMLDivElement>(null)
	useEffect(() => {
		const lens = lensRef.current
		const mark = lens?.querySelector("span")
		if (!lens || !mark) return
		const media = gsap.matchMedia()
		media.add(
			"(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
			() => {
				const follow = { duration: 0.28, ease: "power3.out" }
				const xTo = gsap.quickTo(lens, "x", { ...follow })
				const yTo = gsap.quickTo(lens, "y", follow)
				const drift = gsap.quickTo(mark, "x", {
					duration: 0.16,
					ease: "power2.out",
				})
				const settle = gsap
					.delayedCall(0.08, () => {
						drift(0)
					})
					.pause()
				let gallery: HTMLElement | null = null
				let selecting = false
				const setMode = (mode: string) => {
					if (lens.dataset.mode === mode) return
					lens.dataset.mode = mode
					document.documentElement.classList.toggle(
						styles["text"],
						mode === "text",
					)
					settle.pause()
					drift(0)
				}
				const galleryMode = (element: HTMLElement, x: number) => {
					const { left, width } = element.getBoundingClientRect()
					return x < left + width / 2 ? "left" : "right"
				}
				const hide = () => {
					gallery = null
					selecting = false
					delete lens.dataset.pressed
					document.documentElement.classList.remove(
						styles["tracking"],
						styles["text"],
					)
					lens.dataset.visible = "false"
					delete lens.dataset.mode
					settle.pause()
					drift(0)
				}
				const updateTarget = (event: PointerEvent) => {
					if (
						event.pointerType !== "mouse" ||
						!(event.target instanceof Element)
					)
						return hide()
					if (selecting) return
					const element = event.target
					const target = event.target.closest<HTMLElement>(
						"[data-cursor], a[href], button, summary, input, textarea, [contenteditable]",
					)
					const mode = target?.dataset.cursor
					gallery = mode === "gallery" ? target : null
					if (gallery) setMode(galleryMode(gallery, event.clientX))
					else if (mode === "project" || mode === "left" || mode === "right")
						setMode(mode)
					else if (
						target?.matches(
							"textarea, input:is(:not([type]), [type=text], [type=email], [type=search], [type=tel], [type=url], [type=password])",
						) ||
						target?.isContentEditable ||
						(!target &&
							Array.from(element.childNodes).some(
								(node) =>
									node.nodeType === Node.TEXT_NODE && node.textContent?.trim(),
							) &&
							getComputedStyle(element).userSelect !== "none")
					)
						setMode("text")
					else setMode(target ? "active" : "dot")
				}
				const press = (event: PointerEvent) => {
					if (event.pointerType !== "mouse" || event.button !== 0) return
					selecting = lens.dataset.mode === "text"
					if (!selecting) lens.dataset.pressed = "true"
				}
				const release = (event: PointerEvent) => {
					delete lens.dataset.pressed
					selecting = false
					updateTarget(event)
				}
				const onMove = (event: PointerEvent) => {
					if (event.pointerType !== "mouse") return hide()
					if (lens.dataset.visible !== "true") {
						updateTarget(event)
						gsap.set(lens, { x: event.clientX, y: event.clientY })
						document.documentElement.classList.add(styles["tracking"])
						lens.dataset.visible = "true"
					}
					xTo(event.clientX)
					yTo(event.clientY)
					if (gallery) setMode(galleryMode(gallery, event.clientX))
					if (
						lens.dataset.mode === "project" ||
						lens.dataset.mode === "left" ||
						lens.dataset.mode === "right"
					) {
						drift(gsap.utils.clamp(-1.5, 1.5, event.movementX * 0.12))
						settle.restart(true)
					}
				}
				window.addEventListener("pointermove", onMove, { passive: true })
				document.addEventListener("pointerover", updateTarget)
				window.addEventListener("pointerdown", press, true)
				window.addEventListener("pointerup", release, true)
				window.addEventListener("pointercancel", hide)
				document.addEventListener("mouseleave", hide)
				window.addEventListener("blur", hide)
				return () => {
					window.removeEventListener("pointermove", onMove)
					document.removeEventListener("pointerover", updateTarget)
					window.removeEventListener("pointerdown", press, true)
					window.removeEventListener("pointerup", release, true)
					window.removeEventListener("pointercancel", hide)
					document.removeEventListener("mouseleave", hide)
					window.removeEventListener("blur", hide)
					hide()
					settle.kill()
					gsap.killTweensOf([lens, mark])
				}
			},
		)
		return () => media.revert()
	}, [])
	return (
		<div ref={lensRef} className={styles["lens"]} aria-hidden='true'>
			<div className={styles["shape"]}>
				<span>
					<KMark direction='right' size={22} color='var(--tertiary-color)' />
				</span>
			</div>
		</div>
	)
}
export default Cursor
