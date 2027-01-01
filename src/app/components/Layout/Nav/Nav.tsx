import { useEffect, useRef, useState, type MouseEvent } from "react"
import { useGSAP } from "@gsap/react"
import gsap from "gsap"
import { useLocation } from "@tanstack/react-router"
import { stripLocalePrefix } from "../../../utils/locale-path"
import { usePageTransition } from "../../../hooks/usePageTransition"
import { useHeroIntro } from "../../../hooks/HeroIntroContext"
import { useI18n } from "../../../hooks/useI18n"
import styles from "./Nav.module.scss"
import AnimatedLink from "../../UI/AnimatedLink/AnimatedLink"

const Nav = ({ logo }: { logo?: React.ReactNode }) => {
	const { pathname } = useLocation()
	const isHome = stripLocalePrefix(pathname) === "/"
	const panelRef = useRef<HTMLDivElement>(null)
	const menuButtonRef = useRef<HTMLButtonElement>(null)
	const previousFocusRef = useRef<HTMLElement | null>(null)
	const [open, setOpen] = useState(false)
	const [pastHero, setPastHero] = useState(false)
	const [navHidden, setNavHidden] = useState(false)
	const [activeSection, setActiveSection] = useState<string | null>(null)
	const { locale, t, toggleLocale } = useI18n()
	const { transitionTo } = usePageTransition()
	const { homeHeroIntroReady } = useHeroIntro()

	useEffect(() => {
		const desktop = window.matchMedia("(min-width: 960px)")
		const closeOnDesktop = () => {
			if (desktop.matches) setOpen(false)
		}
		desktop.addEventListener("change", closeOnDesktop)
		let previousScrollY = window.scrollY
		const updateHeaderState = () => {
			const scrollY = Math.max(0, window.scrollY)
			const compact = !isHome || scrollY > 64
			setPastHero(compact)
			if (open || !compact || scrollY < 80) {
				setNavHidden(false)
			} else if (Math.abs(scrollY - previousScrollY) < 6) {
				return
			} else {
				setNavHidden(scrollY > previousScrollY)
			}
			previousScrollY = scrollY
		}

		updateHeaderState()
		window.addEventListener("scroll", updateHeaderState, { passive: true })
		window.addEventListener("resize", updateHeaderState)
		return () => {
			desktop.removeEventListener("change", closeOnDesktop)
			window.removeEventListener("scroll", updateHeaderState)
			window.removeEventListener("resize", updateHeaderState)
		}
	}, [open, isHome])

	useEffect(() => {
		if (!isHome) {
			setActiveSection("page")
			return
		}

		const sectionIds = ["about", "work", "expertise", "signal", "contact"]
		const sections = sectionIds
			.map((id) => document.getElementById(id))
			.filter((section): section is HTMLElement => section !== null)
		const visibleSections = new Map<string, IntersectionObserverEntry>()
		const observer = new IntersectionObserver(
			(entries) => {
				entries.forEach((entry) => {
					if (entry.isIntersecting) {
						visibleSections.set(entry.target.id, entry)
					} else {
						visibleSections.delete(entry.target.id)
					}
				})

				const active = [...visibleSections.values()].sort(
					(a, b) => b.intersectionRatio - a.intersectionRatio,
				)[0]
				setActiveSection(active?.target.id ?? null)
			},
			{
				rootMargin: "-45% 0px -45% 0px",
				threshold: [0, 0.01, 0.5, 1],
			},
		)

		sections.forEach((section) => observer.observe(section))
		return () => observer.disconnect()
	}, [isHome, locale])

	useEffect(() => {
		const panel = panelRef.current
		if (!panel) return
		panel.inert = !open
		if (!open) {
			previousFocusRef.current?.focus({ preventScroll: true })
			previousFocusRef.current = null
			return
		}

		const focusable = Array.from(
			panel.querySelectorAll<HTMLElement>("a, button"),
		)
		focusable[0]?.focus({ preventScroll: true })
		const onKey = (event: KeyboardEvent) => {
			if (event.key === "Escape") {
				setOpen(false)
				menuButtonRef.current?.focus()
				return
			}
			if (event.key !== "Tab" || focusable.length === 0) return
			const first = focusable[0]
			const last = focusable[focusable.length - 1]
			if (event.shiftKey && document.activeElement === first) {
				event.preventDefault()
				last.focus()
			} else if (!event.shiftKey && document.activeElement === last) {
				event.preventDefault()
				first.focus()
			}
		}
		document.addEventListener("keydown", onKey)
		document.body.style.overflow = "hidden"
		return () => {
			document.removeEventListener("keydown", onKey)
			document.body.style.overflow = ""
		}
	}, [open])

	useGSAP(
		() => {
			const panel = panelRef.current
			if (!panel) return
			const links = panel.querySelectorAll<HTMLElement>(
				`.${styles["menu-links"]} a`,
			)
			gsap.killTweensOf([panel, ...links])
			const reduced = window.matchMedia(
				"(prefers-reduced-motion: reduce)",
			).matches
			gsap.set(panel, {
				pointerEvents: open ? "auto" : "none",
				...(open ? { visibility: "visible" } : {}),
			})
			gsap.to(panel, {
				autoAlpha: open ? 1 : 0,
				clipPath: open ? "inset(0 0 0% 0)" : "inset(0 0 100% 0)",
				duration: reduced ? 0 : open ? 0.52 : 0.32,
				ease: "power3.out",
			})
			if (open && !reduced) {
				gsap.fromTo(
					links,
					{ yPercent: 32, opacity: 0 },
					{
						yPercent: 0,
						opacity: 1,
						duration: 0.46,
						stagger: 0.045,
						ease: "power3.out",
					},
				)
			}
		},
		{ dependencies: [open], scope: panelRef },
	)

	const go = (event: MouseEvent<HTMLAnchorElement>, href: string) => {
		event.preventDefault()
		setOpen(false)
		transitionTo(href)
	}

	const toggleMenu = () => {
		if (!open) previousFocusRef.current = menuButtonRef.current
		setOpen((value) => !value)
	}

	return (
		<>
			<nav
				data-site-nav
				className={`${styles["nav"]} ${pastHero ? styles["compact"] : ""} ${navHidden && !open ? styles["nav-hidden"] : ""} ${!homeHeroIntroReady ? styles["nav-intro-pending"] : ""}`}
				aria-label={locale === "nb" ? "Hovednavigasjon" : "Main navigation"}
			>
				<AnimatedLink
					href='/'
					onClick={(event) => go(event, "/")}
					data-intro-logo
					animateText={false}
					className={styles["identity"]}
				>
					{logo ?? (
						<img
							src='/kj-logo.svg'
							alt='Kenneth Jørgensen'
							width='156'
							height='188'
						/>
					)}
				</AnimatedLink>
				<div className={styles["top-links"]} aria-hidden={open}>
					<AnimatedLink
						data-intro-link
						animateText={false}
						href='/#work'
						onClick={(event) => go(event, "/#work")}
						className={activeSection === "work" ? styles["active"] : undefined}
					>
						{locale === "nb" ? "Prosjekter" : "Work"}
					</AnimatedLink>
					<AnimatedLink
						data-intro-link
						animateText={false}
						href='/#about'
						onClick={(event) => go(event, "/#about")}
						className={activeSection === "about" ? styles["active"] : undefined}
					>
						{t.navAbout}
					</AnimatedLink>
					<AnimatedLink
						data-intro-link
						animateText={false}
						href='/#expertise'
						onClick={(event) => go(event, "/#expertise")}
						className={
							activeSection === "expertise" ? styles["active"] : undefined
						}
					>
						{locale === "nb" ? "Ekspertise" : "Expertise"}
					</AnimatedLink>
				</div>
				<div className={styles["actions"]}>
					<button
						data-intro-link
						type='button'
						className={styles["language"]}
						onClick={toggleLocale}
						aria-label={
							t.languageSwitchLabel + (locale === "nb" ? " English" : " Norsk")
						}
					>
						<span className={locale === "nb" ? styles["selected"] : undefined}>
							NO
						</span>{" "}
						/{" "}
						<span className={locale === "en" ? styles["selected"] : undefined}>
							EN
						</span>
					</button>
					<AnimatedLink
						data-intro-link
						href='mailto:hei@kennethjorgensen.no'
						className={styles["contact-action"]}
						animateText={false}
					>
						<span className={styles["contact-identity"]} aria-hidden='true'>
							<img src='/images/haio.webp' alt='' width='284' height='284' />
						</span>
						<span className={styles["contact-label"]}>
							{locale === "nb" ? "Ta kontakt" : "Get in touch"}
						</span>
						<span aria-hidden='true'>↗</span>
					</AnimatedLink>
					<button
						data-intro-link
						type='button'
						ref={menuButtonRef}
						className={styles["menu-toggle"]}
						onClick={toggleMenu}
						aria-expanded={open}
						aria-controls='site-menu'
						aria-label={open ? t.menuClose : t.menuOpen}
					>
						<i aria-hidden='true' />
					</button>
				</div>
			</nav>

			<div
				ref={panelRef}
				id='site-menu'
				className={styles["menu-panel"]}
				aria-hidden={!open}
				role='dialog'
				aria-modal='true'
				aria-label={t.menuOpen}
				onPointerDown={(event) => {
					if (event.target === event.currentTarget) setOpen(false)
				}}
			>
				<div className={styles["menu-inner"]}>
					<div className={styles["menu-links"]}>
						<AnimatedLink
							animateText={false}
							href='/#about'
							onClick={(event) => go(event, "/#about")}
							className={
								activeSection === "about" ? styles["active"] : undefined
							}
						>
							<span>00 /</span>
							{locale === "nb" ? "Om" : "About"}
						</AnimatedLink>
						<AnimatedLink
							animateText={false}
							href='/#work'
							onClick={(event) => go(event, "/#work")}
							className={
								activeSection === "work" ? styles["active"] : undefined
							}
						>
							<span>01 /</span>
							{locale === "nb" ? "Prosjekter" : "Work"}
						</AnimatedLink>
						<AnimatedLink
							animateText={false}
							href='/#expertise'
							onClick={(event) => go(event, "/#expertise")}
							className={
								activeSection === "expertise" ? styles["active"] : undefined
							}
						>
							<span>02 /</span>
							{locale === "nb" ? "Ekspertise" : "Expertise"}
						</AnimatedLink>
						<AnimatedLink
							animateText={false}
							href='/#signal'
							onClick={(event) => go(event, "/#signal")}
							className={
								activeSection === "signal" ? styles["active"] : undefined
							}
						>
							<span>03 /</span>
							{locale === "nb" ? "Levende signal" : "Live signal"}
						</AnimatedLink>
						<AnimatedLink
							animateText={false}
							href='/#contact'
							onClick={(event) => go(event, "/#contact")}
							className={
								activeSection === "contact" ? styles["active"] : undefined
							}
						>
							<span>04 /</span>
							{t.navContact}
						</AnimatedLink>
					</div>
				</div>
			</div>
		</>
	)
}

export default Nav
