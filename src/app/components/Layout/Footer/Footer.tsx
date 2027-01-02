import KMark from "../../UI/k-mark/k-mark"
import { useEffect, useRef, type MouseEvent } from "react"
import { ScrollTrigger } from "gsap/ScrollTrigger"
import ScrollSmoother from "gsap/ScrollSmoother"
import { gsapScrollToTop } from "../../../utils/gsapScroll"
import { usePageTransition } from "@/app/hooks/usePageTransition"
import { useI18n } from "@/app/hooks/useI18n"
import gsap from "gsap"
import { setFooterProgress } from "../../Experiences/lightStore"
import AnimatedLink from "../../UI/AnimatedLink/AnimatedLink"
import styles from "./footer.module.css"

const Footer = () => {
	const { transitionTo } = usePageTransition()
	const { locale, setLocale, t } = useI18n()

	const footer = useRef<HTMLElement>(null)

	useEffect(() => {
		const root = footer.current
		if (!root) return
		const media = gsap.matchMedia()
		media.add(
			"(prefers-reduced-motion: no-preference)",
			() => {
				const sky = ScrollTrigger.create({
					trigger: root,
					start: "top bottom",
					end: "top top",
					onUpdate: (self) => setFooterProgress(self.progress),
					onRefresh: (self) => setFooterProgress(self.progress),
				})
				setFooterProgress(sky.progress)
				for (const group of root.querySelectorAll("[data-reveal]")) {
					gsap.from(group.children, {
						opacity: 0,
						y: 12,
						duration: 0.65,
						stagger: 0.075,
						ease: "power2.out",
						clearProps: "opacity,transform",
						scrollTrigger: {
							trigger: group,
							start: "clamp(top 94%)",
							once: true,
						},
					})
				}
				return () => setFooterProgress(0)
			},
			root,
		)
		return () => media.revert()
	}, [])

	const keepFooterInView = useRef(false)
	const switchLanguage = (language: typeof locale) => {
		if (locale === language) return
		keepFooterInView.current = true
		setLocale(language)
	}

	useEffect(() => {
		if (!keepFooterInView.current) return
		const frame = window.requestAnimationFrame(() => {
			keepFooterInView.current = false
			// The translations wrap at different heights. Keep the language controls in reach.
			ScrollTrigger.refresh()
			const smoother = ScrollSmoother.get()
			const bottom = ScrollTrigger.maxScroll(window)
			if (smoother) smoother.scrollTop(bottom)
			else window.scrollTo(0, bottom)
		})
		return () => window.cancelAnimationFrame(frame)
	}, [locale])

	const invitation =
		locale === "nb"
			? [
					"Har du et prosjekt på gang",
					" eller en ledig stilling?",
					" Ta gjerne kontakt.",
				]
			: [
					"Have a project in mind",
					" or a position to fill?",
					" I'd love to hear from you.",
				]

	const goTo = (href: string) => (event: MouseEvent<HTMLAnchorElement>) => {
		event.preventDefault()
		transitionTo(href)
	}

	return (
		<footer
			ref={footer}
			id='contact'
			className={styles["footer"]}
			data-aurora-state
			data-aurora-presence='0.62'
			data-aurora-color='#9ddfb9'
		>
			<div className={styles["inner"]}>
				<div className={styles["primary"]}>
					<h2 data-reveal>
						{invitation.map((line) => (
							<span key={line}>{line}</span>
						))}
					</h2>
					<AnimatedLink
						className={styles["email"]}
						href='mailto:hei@kennethjorgensen.no'
					>
						hei@kennethjorgensen.no <KMark navigation direction='up-right' />
					</AnimatedLink>
				</div>

				<div className={styles["secondary"]} data-reveal>
					<img
						className={styles["logo"]}
						alt=''
						src='/kj-logo.svg'
						width='156'
						height='188'
					/>
					<nav aria-label={t.footerNavigationLabel}>
						<AnimatedLink href='/' onClick={goTo("/")}>
							{t.footerHome}
						</AnimatedLink>
						<AnimatedLink href='/#about' onClick={goTo("/#about")}>
							{t.footerAbout}
						</AnimatedLink>
						<AnimatedLink href='/#work' onClick={goTo("/#work")}>
							{t.footerWork}
						</AnimatedLink>
						<AnimatedLink href='/#contact' onClick={goTo("/#contact")}>
							{t.footerContact}
						</AnimatedLink>
					</nav>

					<p className={styles["location"]}>
						Bodø, {locale === "nb" ? "Norge" : "Norway"}
						<br />
						67° N 14° E
					</p>
					<div className={styles["social"]}>
						<AnimatedLink
							href='https://www.linkedin.com/in/kennethstrandjorgensen/'
							target='_blank'
							rel='noreferrer'
						>
							LinkedIn
						</AnimatedLink>
						<AnimatedLink
							href='https://github.com/kennsj'
							target='_blank'
							rel='noreferrer'
						>
							GitHub
						</AnimatedLink>
					</div>
				</div>
				<div data-reveal className={styles["utility"]}>
					<p>© {new Date().getFullYear()} Kenneth Jørgensen</p>
					<div
						className={styles["languages"]}
						role='group'
						aria-label={t.languageSwitchLabel}
					>
						<button
							type='button'
							className={locale === "nb" ? styles["active"] : ""}
							onClick={() => switchLanguage("nb")}
							lang='nb'
							aria-pressed={locale === "nb"}
						>
							NO
						</button>
						<span>/</span>
						<button
							type='button'
							className={locale === "en" ? styles["active"] : ""}
							onClick={() => switchLanguage("en")}
							lang='en'
							aria-pressed={locale === "en"}
						>
							EN
						</button>
					</div>
					<AnimatedLink
						className={styles["top"]}
						href='#top'
						onClick={(event) => {
							event.preventDefault()
							gsapScrollToTop()
						}}
					>
						{t.footerBackToTop} <KMark navigation direction='up' />
					</AnimatedLink>
				</div>
			</div>
		</footer>
	)
}

export default Footer
