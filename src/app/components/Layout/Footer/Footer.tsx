import { useEffect, useRef, type MouseEvent } from "react"
import { ScrollTrigger } from "gsap/ScrollTrigger"
import ScrollSmoother from "gsap/ScrollSmoother"
import { gsapScrollToTop } from "../../../utils/gsapScroll"
import { usePageTransition } from "@/app/hooks/usePageTransition"
import { useI18n } from "@/app/hooks/useI18n"
import ArrowIcon from "../../UI/ArrowIcon/ArrowIcon"
import HeadingAnimation from "../../UI/HeadingAnimation/HeadingAnimation"
import AnimatedLink from "../../UI/AnimatedLink/AnimatedLink"
import styles from "./Footer.module.scss"

const Footer = () => {
	const { transitionTo } = usePageTransition()
	const { locale, setLocale, t } = useI18n()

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
			id='contact'
			className={styles["footer"]}
			data-aurora-state
			data-aurora-presence='0.62'
			data-aurora-color='#9ddfb9'
		>
			<div className={styles["inner"]}>
				<div className={styles["primary"]}>
					<div className='section-label'>
						<span>04 - {locale === "nb" ? "Kontakt" : "Contact"}</span>
					</div>
					<HeadingAnimation level={2} key={locale}>
						{invitation.map((line) => (
							<span key={line}>{line}</span>
						))}
					</HeadingAnimation>
					<AnimatedLink
						className={styles["email"]}
						href='mailto:hei@kennethjorgensen.no'
						animateText={false}
					>
						hei@kennethjorgensen.no <ArrowIcon />
					</AnimatedLink>
				</div>

				<div className={styles["secondary"]}>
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

					<div className={styles["meta"]}>
						<div>
							<span>{locale === "nb" ? "Sted" : "Location"}</span>
							<p>Bodø / 67° N 14° E</p>
						</div>
						<div>
							<span>{locale === "nb" ? "Sosialt" : "Social"}</span>
							<AnimatedLink
								href='https://www.linkedin.com/in/kennethstrandjorgensen/'
								target='_blank'
								rel='noreferrer'
								className={styles["social-link"]}
							>
								LinkedIn
							</AnimatedLink>
							<AnimatedLink
								href='https://github.com/kennsj'
								target='_blank'
								rel='noreferrer'
								className={styles["social-link"]}
							>
								GitHub
							</AnimatedLink>
						</div>
					</div>
				</div>

				<div className={styles["utility"]}>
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
						{t.footerBackToTop} <ArrowIcon direction='up' />
					</AnimatedLink>
				</div>
			</div>
		</footer>
	)
}

export default Footer
