import { useCallback, useEffect, useRef } from "react"
import { useGSAP } from "@gsap/react"
import gsap from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"
import styles from "./projects.module.css"
import { usePageTransition } from "../../../hooks/usePageTransition"
import { useI18n } from "../../../hooks/useI18n"
import { workTransition } from "../../Experiences/workTransitionStore"
import { experiment } from "../../../hooks/project-transition"
import ProjectList from "./project-list"
gsap.registerPlugin(ScrollTrigger)

const Projects = () => {
	const { locale } = useI18n()
	const { transitionTo } = usePageTransition()
	const sectionRef = useRef<HTMLElement>(null)
	const projectTransitionRef = useRef(false)

	useEffect(() => {
		const section = sectionRef.current
		if (
			!section ||
			window.matchMedia("(prefers-reduced-motion: reduce)").matches
		)
			return

		const timeline = gsap.timeline({
			scrollTrigger: {
				trigger: section,
				start: "top bottom",
				end: "bottom top",
				scrub: 0.7,
			},
		})

		timeline
			.to(workTransition, { calm: 1, duration: 0.25, ease: "none" })
			.to(workTransition, { calm: 0, duration: 0.25, ease: "none" }, 0.75)

		return () => {
			timeline.scrollTrigger?.kill()
			timeline.kill()
			workTransition.calm = 0
		}
	}, [])

	useGSAP(
		() => {
			const section = sectionRef.current
			if (
				!section ||
				window.matchMedia("(prefers-reduced-motion: reduce)").matches
			)
				return

			section
				.querySelectorAll<HTMLElement>(`.${styles["project-rule"]}`)
				.forEach((rule) => {
					gsap.from(rule, {
						scaleX: 0,
						duration: 0.65,
						ease: "power3.out",
						scrollTrigger: {
							trigger: rule,
							start: "top 96%",
							once: true,
							fastScrollEnd: true,
						},
					})
				})
		},
		{ scope: sectionRef },
	)

	const transitionFromPreview = useCallback(
		(index: number, href: string) => {
			const mobileLayout = window.matchMedia(
				"(max-width: 768px), (hover: none)",
			).matches
			if (experiment) {
				transitionTo(href)
				return
			}
			if (projectTransitionRef.current) return
			const sourceFrame = sectionRef.current?.querySelectorAll<HTMLElement>(
				"[data-project-frame]",
			)[index]
			const sourceMedia = sourceFrame?.querySelector("img")
			const sourceRect = sourceFrame?.getBoundingClientRect()

			if (
				!sourceMedia?.naturalWidth ||
				!sourceRect?.width ||
				!sourceRect.height ||
				sourceRect.bottom <= 0 ||
				sourceRect.top >= window.innerHeight ||
				window.matchMedia("(prefers-reduced-motion: reduce)").matches
			) {
				transitionTo(href)
				return
			}

			projectTransitionRef.current = true
			document.documentElement.dataset.projectContinuityArrival = "true"
			const overlay = document.createElement("div")
			const transitionImage = document.createElement("img")
			const rootFontSize = Number.parseFloat(
				window.getComputedStyle(document.documentElement).fontSize,
			)
			const clampValue = (
				minimum: number,
				preferred: number,
				maximum: number,
			) => Math.min(maximum, Math.max(minimum, preferred))
			const viewportGutter = clampValue(
				1.25 * rootFontSize,
				window.innerWidth * 0.04,
				3.5 * rootFontSize,
			)
			const targetWidth = mobileLayout
				? window.innerWidth - viewportGutter * 2
				: window.innerWidth * 0.9
			const targetHeight = targetWidth / 1.6
			const targetLeft = mobileLayout
				? viewportGutter
				: (window.innerWidth - targetWidth) / 2
			const heroPaddingTop = clampValue(
				(mobileLayout ? 10 : 20) * rootFontSize,
				window.innerHeight * (mobileLayout ? 0.24 : 0.4),
				(mobileLayout ? 16 : 32) * rootFontSize,
			)
			const heroTitleHeight =
				clampValue(
					(mobileLayout ? 2.8 : 3.25) * rootFontSize,
					window.innerWidth * (mobileLayout ? 0.125 : 0.065),
					(mobileLayout ? 5 : 7) * rootFontSize,
				) * 0.9
			const heroMediaMarginTop = clampValue(
				2.5 * rootFontSize,
				window.innerWidth * 0.05,
				4.5 * rootFontSize,
			)
			const targetTop = heroPaddingTop + heroTitleHeight + heroMediaMarginTop

			overlay.className = styles["project-transition-overlay"]
			transitionImage.src = sourceMedia.currentSrc || sourceMedia.src
			transitionImage.alt = ""
			overlay.appendChild(transitionImage)
			document.body.appendChild(overlay)

			gsap.set(overlay, {
				left: sourceRect.left,
				top: sourceRect.top,
				width: sourceRect.width,
				height: sourceRect.height,
			})
			gsap.set(sourceFrame, { autoAlpha: 0 })

			let destinationReady = false
			let enterStarted = false
			let destinationChecks = 0
			let destination: HTMLElement | null = null
			let handoffFrame: number | null = null
			const alignOverlayToDestination = () => {
				if (!destination) return
				const destinationRect = destination.getBoundingClientRect()
				gsap.set(overlay, {
					left: destinationRect.left,
					top: destinationRect.top,
					width: destinationRect.width,
					height: destinationRect.height,
					rotation: 0,
				})
			}
			const completeHandoff = () => {
				if (!destinationReady || !enterStarted) return
				window.removeEventListener("page-transition-enter", onPageEnter)
				// ScrollSmoother and ScrollTrigger settle immediately after the enter
				// event. Keep the continuity layer alive until that layout has settled,
				// then measure once more so its final frame exactly matches the hero.
				handoffFrame = window.requestAnimationFrame(() => {
					handoffFrame = window.requestAnimationFrame(() => {
						alignOverlayToDestination()
						overlay.remove()
						handoffFrame = null
					})
				})
			}
			const onPageEnter = () => {
				enterStarted = true
				completeHandoff()
			}
			const findDestination = () => {
				destination = document.querySelector<HTMLElement>(
					"[data-project-hero-media]",
				)
				destinationChecks += 1
				if (!destination && destinationChecks < 120) {
					window.requestAnimationFrame(findDestination)
					return
				}
				if (destination) {
					alignOverlayToDestination()
				}
				destinationReady = true
				completeHandoff()
			}

			window.addEventListener("page-transition-enter", onPageEnter, {
				once: true,
			})

			gsap.to(overlay, {
				left: targetLeft,
				top: targetTop,
				width: targetWidth,
				height: targetHeight,
				rotation: 0,
				duration: 1.2,
				ease: "shiftReveal",
			})
			window.setTimeout(
				() =>
					transitionTo(href, {
						skipEnterAnimation: true,
						exitDuration: 0.42,
					}),
				100,
			)
			window.setTimeout(findDestination, 850)
			window.setTimeout(() => {
				window.removeEventListener("page-transition-enter", onPageEnter)
				if (handoffFrame !== null) window.cancelAnimationFrame(handoffFrame)
				if (document.body.contains(overlay)) {
					gsap.to(overlay, {
						autoAlpha: 0,
						duration: 0.35,
						onComplete: () => overlay.remove(),
					})
				}
			}, 5000)
		},
		[transitionTo],
	)

	return (
		<section
			ref={sectionRef}
			className={styles["section"]}
			id="work"
			data-aurora-state
			data-aurora-presence="0.055"
			data-aurora-color="#d7a2bb"
		>
			<ProjectList locale={locale} onSelect={transitionFromPreview} />
		</section>
	)
}

export default Projects
