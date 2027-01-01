import {
	useRef,
	useEffect,
	type AnchorHTMLAttributes,
	type FocusEvent,
	type PointerEvent,
} from "react"
import gsap from "gsap"
import { useI18n } from "../../../hooks/useI18n"
import { localizePath } from "../../../utils/locale-path"

type ActiveAnimation = {
	timeline: gsap.core.Timeline
	cleanup: () => void
}

type AnimatedLinkProps = AnchorHTMLAttributes<HTMLAnchorElement> & {
	animateText?: boolean
}

const REVEAL_DURATION = 0.9
const REVEAL_BLUR = 3

const AnimatedLink = ({
	animateText = true,
	onPointerEnter,
	onPointerLeave,
	onFocus,
	onBlur,
	children,
	href,
	...props
}: AnimatedLinkProps) => {
	const { locale } = useI18n()
	const linkRef = useRef<HTMLAnchorElement>(null)
	const activeAnimationRef = useRef<ActiveAnimation | null>(null)
	const localizedHref = href?.startsWith("/")
		? localizePath(href, locale)
		: href

	useEffect(() => () => activeAnimationRef.current?.cleanup(), [])

	const animate = () => {
		if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
		if (activeAnimationRef.current) {
			activeAnimationRef.current.timeline.timeScale(1).play()
			return
		}

		const link = linkRef.current
		if (!link) return
		let cleaned = false
		const timeline = gsap.timeline({ paused: true })

		const cleanup = () => {
			if (cleaned) return
			cleaned = true
			timeline.kill()
			gsap.set(link, { autoAlpha: 1, filter: "blur(0px)" })
			activeAnimationRef.current = null
		}

		activeAnimationRef.current = { timeline, cleanup }
		timeline.fromTo(
			link,
			{
				autoAlpha: 0.64,
				filter: `blur(${REVEAL_BLUR}px)`,
			},
			{
				autoAlpha: 1,
				filter: "blur(0px)",
				duration: REVEAL_DURATION,
				ease: "power2.out",
				immediateRender: false,
			},
		)
		timeline.eventCallback("onReverseComplete", cleanup).play()
	}

	const reverse = () => {
		const activeAnimation = activeAnimationRef.current
		if (!activeAnimation) return
		if (activeAnimation.timeline.progress() < 1) {
			activeAnimation.timeline.timeScale(2.4).reverse()
			return
		}
		activeAnimation.cleanup()
	}

	return (
		<a
			{...props}
			href={localizedHref}
			ref={linkRef}
			onPointerEnter={(event: PointerEvent<HTMLAnchorElement>) => {
				onPointerEnter?.(event)
				if (animateText && event.pointerType !== "touch") animate()
			}}
			onPointerLeave={(event: PointerEvent<HTMLAnchorElement>) => {
				onPointerLeave?.(event)
				if (animateText) reverse()
			}}
			onFocus={(event: FocusEvent<HTMLAnchorElement>) => {
				onFocus?.(event)
				if (animateText) animate()
			}}
			onBlur={(event: FocusEvent<HTMLAnchorElement>) => {
				onBlur?.(event)
				if (animateText) reverse()
			}}
		>
			{children}
		</a>
	)
}

export default AnimatedLink
