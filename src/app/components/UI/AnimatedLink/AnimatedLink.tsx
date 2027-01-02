import {
	Children,
	useRef,
	useEffect,
	type AnchorHTMLAttributes,
	type PointerEvent,
} from "react"
import gsap from "gsap"
import { useI18n } from "../../../hooks/useI18n"
import { localizePath } from "../../../utils/locale-path"
import styles from "./animated-link.module.css"
import { organicDissipation } from "./organic-dissipation"

type AnimatedLinkProps = AnchorHTMLAttributes<HTMLAnchorElement> & {
	animateText?: boolean
}

export function LinkText({ children }: { children: string }) {
	return (
		<span className={styles["label"]} data-link-text>
			{Array.from(children, (letter, i) =>
				letter.trim() ? <span key={i}>{letter}</span> : letter,
			)}
		</span>
	)
}

const AnimatedLink = ({
	animateText = true,
	onPointerEnter,
	onPointerLeave,
	onPointerCancel,
	children,
	href,
	...props
}: AnimatedLinkProps) => {
	const { locale } = useI18n()
	const anchor = useRef<HTMLAnchorElement>(null)
	const active = useRef<gsap.core.Animation | null>(null)
	const localizedHref = href?.startsWith("/")
		? localizePath(href, locale)
		: href

	useEffect(() => {
		if (!animateText) return
		const link = anchor.current
		const preference = window.matchMedia("(prefers-reduced-motion: reduce)")
		function reset() {
			if (!active.current) return
			active.current.kill()
			active.current = null
			link
				?.querySelectorAll("[data-link-text] > span")
				.forEach((letter) => letter.removeAttribute("style"))
		}
		preference.addEventListener("change", reset)
		return () => {
			preference.removeEventListener("change", reset)
			reset()
		}
	}, [locale, animateText])

	function enter(event: PointerEvent<HTMLAnchorElement>) {
		onPointerEnter?.(event)
		if (
			!animateText ||
			event.pointerType === "touch" ||
			window.matchMedia("(prefers-reduced-motion: reduce)").matches
		)
			return
		const link = event.currentTarget
		const letters = Array.from(
			link.querySelectorAll<HTMLElement>("[data-link-text] > span"),
		)
		if (!letters.length) return
		active.current?.kill()
		const accent = getComputedStyle(link)
			.getPropertyValue("--tertiary-color")
			.trim()
		active.current = organicDissipation(letters, accent).play()
	}

	function restore(link: HTMLAnchorElement) {
		if (!active.current) return
		active.current.kill()
		const letters = link.querySelectorAll<HTMLElement>(
			"[data-link-text] > span",
		)
		if (!letters.length) return
		active.current = gsap.to(letters, {
			color: getComputedStyle(letters[0].parentElement!).color,
			opacity: 1,
			filter: "blur(0px)",
			duration: 0.2,
			ease: "sine.out",
			clearProps: "color,opacity,filter",
			onComplete: () => {
				active.current = null
			},
		})
	}

	return (
		<a
			aria-label={
				animateText && typeof children === "string" ? children : undefined
			}
			{...props}
			ref={anchor}
			href={localizedHref}
			onPointerEnter={enter}
			onPointerLeave={(event) => {
				onPointerLeave?.(event)
				restore(event.currentTarget)
			}}
			onPointerCancel={(event) => {
				onPointerCancel?.(event)
				restore(event.currentTarget)
			}}
		>
			{animateText
				? Children.map(children, (child) =>
						typeof child === "string" && child.trim() ? (
							<LinkText key={child}>{child}</LinkText>
						) : (
							child
						),
					)
				: children}
		</a>
	)
}

export default AnimatedLink
