import { useEffect, useRef } from "react"
import gsap from "gsap"
import SplitText from "gsap/SplitText"
import { ScrollTrigger } from "gsap/ScrollTrigger"
import { useI18n } from "../../../hooks/useI18n"
import styles from "./home-about.module.css"

gsap.registerPlugin(SplitText, ScrollTrigger)

const copy = {
	en: {
		statement:
			"I design websites and write the code behind them. I particularly enjoy working on the details of how a site looks, moves and feels.",
		supporting:
			"I work with businesses and creative teams that want design and development to feel like one continuous process. The result is thoughtful, responsive work that stays true to the original idea all the way to launch.",
	},
	nb: {
		statement:
			"Jeg designer og utvikler nettsider. Jeg liker spesielt godt å jobbe med detaljene som avgjør hvordan en nettside ser ut og føles å bruke.",
		supporting:
			"Jeg samarbeider med bedrifter og kreative team som ønsker at design og utvikling skal være én sammenhengende prosess. Resultatet er gjennomarbeidede, responsive løsninger som beholder den opprinnelige ideen helt frem til lansering.",
	},
} as const

const HomeAbout = () => {
	const { locale } = useI18n()
	const sectionRef = useRef<HTMLElement>(null)
	const contentRef = useRef<HTMLDivElement>(null)
	const statementRef = useRef<HTMLHeadingElement>(null)
	const supportingRef = useRef<HTMLDivElement>(null)
	const metadataRef = useRef<HTMLDListElement>(null)
	const content =
		locale === "nb"
			? {
					...copy[locale],
					supporting:
						"Jeg har bakgrunn fra grafisk design, interaksjonsdesign og frontendutvikling. Tidligere har jeg designet og utviklet nettsider for kinoer og kulturhus rundt om i Norge. Nå jobber jeg med egne prosjekter og er åpen for både frilansoppdrag og en fast stilling.",
				}
			: {
					...copy[locale],
					supporting:
						"I have designed and developed websites for cinemas and cultural venues across Norway. I now work on independent projects and am open to freelance assignments and a permanent role.",
				}
	const metadata = [
		{
			label: locale === "nb" ? "Bakgrunn" : "Background",
			value:
				locale === "nb"
					? "Grafisk +\ninteraksjonsdesign"
					: "Graphic +\nInteraction design",
		},
		{
			label: locale === "nb" ? "Erfaring" : "Experience",
			value: "Dialog EXE",
		},
		{
			label: locale === "nb" ? "Praksis" : "Internship",
			value: "Unfold AS\nTrigger Oslo",
		},
	]

	useEffect(() => {
		const section = sectionRef.current
		const content = contentRef.current
		const statement = statementRef.current
		const supporting = supportingRef.current
		const metadata = metadataRef.current
		if (!section || !content || !statement || !supporting || !metadata) return

		const media = gsap.matchMedia()
		media.add(
			"(prefers-reduced-motion: no-preference) and (min-height: 571px)",
			() => {
				const split = SplitText.create(statement, { type: "words" })
				const timeline = gsap.timeline({
					scrollTrigger: {
						id: "about-reveal",
						refreshPriority: 1,
						trigger: section,
						start: "top top",
						end: () => `+=${section.offsetHeight - content.offsetHeight}`,
						pinSpacing: false,
						pin: content,
						scrub: 0.28,
						invalidateOnRefresh: true,
					},
				})

				timeline
					.from(split.words, {
						opacity: 0.18,
						filter: "blur(9px)",
						duration: 0.34,
						stagger: { amount: 0.38 },
						ease: "power1.out",
					})
					.from(
						[supporting, metadata],
						{
							autoAlpha: 0,
							clipPath: "inset(0 0 100% 0)",
							duration: 0.25,
							stagger: 0.04,
							ease: "power2.out",
						},
						0.51,
					)
					// Keep the last fifth of the pin fully readable in both directions.
					.to({}, { duration: 0.2 })

				return () => {
					timeline.scrollTrigger?.kill(true)
					timeline.kill()
					split.revert()
				}
			},
		)

		return () => media.revert()
	}, [locale])

	return (
		<section
			ref={sectionRef}
			className={styles["home-about"]}
			id='about'
			data-aurora-state
			data-aurora-presence='0.32'
			data-aurora-color='#86cfa3'
		>
			<div ref={contentRef} className={styles["home-about-pin"]}>
				<div className={styles["home-about-inner"]}>
					<h2
						key={`statement-${locale}`}
						ref={statementRef}
						className={styles["statement"]}
					>
						{content.statement}
					</h2>

					<div
						key={`supporting-${locale}`}
						ref={supportingRef}
						className={styles["supporting"]}
					>
						<p>{content.supporting}</p>
					</div>
					<dl
						key={`metadata-${locale}`}
						ref={metadataRef}
						className={styles["metadata"]}
					>
						{metadata.map((item) => (
							<div key={item.label}>
								<dt>{item.label}</dt>
								<dd>{item.value}</dd>
							</div>
						))}
					</dl>
				</div>
			</div>
		</section>
	)
}

export default HomeAbout
