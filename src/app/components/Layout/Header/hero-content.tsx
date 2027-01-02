import AnimatedLink, { LinkText } from "../../UI/AnimatedLink/AnimatedLink"
import type { AppLocale } from "../../../hooks/useI18n"
import KMark from "../../UI/k-mark/k-mark"
import styles from "./Header.module.scss"

const featuredProject = {
	name: "Arnøy Brygge",
	href: "https://arnoy-brygge.vercel.app/",
	image: "/images/work/arnoy-brygge.png",
	thumbnail: "/images/work/arnoy-brygge-960.webp",
}

type HeroContentProps = {
	splitRole?: boolean
	locale: AppLocale
	headingRef: React.RefObject<HTMLHeadingElement | null>
}

const HeroContent = ({ locale, headingRef, splitRole }: HeroContentProps) => (
	<div className={styles["hero-main"]}>
		<div className={styles["name-lockup"]}>
			<p id='hero-role' className={styles["role"]} data-hero-support>
				{splitRole ? (
					<>
						<span>Designer</span> <span>&amp;</span>{" "}
						<span>
							{locale === "nb" ? "frontendutvikler" : "front-end developer"}
						</span>
					</>
				) : locale === "nb" ? (
					<>Designer &amp; frontendutvikler</>
				) : (
					<>Designer &amp; front-end developer</>
				)}
			</p>

			<h1 ref={headingRef} aria-describedby='hero-role'>
				<span className={styles["first-name"]}>Kenneth</span>
				<span className={styles["last-name"]}>Jørgensen</span>
			</h1>
		</div>
		<AnimatedLink className={styles["feature"]} href={featuredProject.href}>
			<span className={styles["feature-label"]} data-feature-label>
				{locale === "nb" ? "Siste prosjekt" : "Latest project"}
			</span>
			<span
				className={styles["feature-media"]}
				data-feature-media
				data-cursor='project'
			>
				<img
					src={featuredProject.image}
					srcSet={featuredProject.thumbnail + " 960w"}
					sizes='260px'
					alt=''
					loading='lazy'
				/>
			</span>
			<span className={styles["caption"]} data-feature-caption>
				<LinkText>{featuredProject.name}</LinkText>
				<KMark navigation direction='up-right' size='0.85em' />
			</span>
		</AnimatedLink>
	</div>
)

export default HeroContent
