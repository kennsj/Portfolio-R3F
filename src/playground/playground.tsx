import { lazy, Suspense, useMemo, useState, type ReactNode } from "react"
import {
	featuredProjects,
	orderedProjectData,
} from "../app/components/Layout/Project/project-data"
import { HoverLink } from "./hover-link/hover-link"
import { FormationLink, formations } from "./formation-link/formation-link"
import { defaults, useReducedMotion } from "./motion"
import { Sky } from "./sky/sky"
import { Caption } from "./caption/caption"
import { LightLink } from "./light-link/light-link"
import { HoverImage } from "./hover-image/hover-image"
import { Entrances, entranceEffects } from "./entrances/entrances"
import { PageTransitions, variants } from "./page-transitions/page-transitions"
import styles from "./playground.module.css"
import { ArrowStudies } from "./arrow-studies/arrow-studies"

const HeroStudy = lazy(() => import("./hero-choreography/study"))

const parameters = [
	["duration", "Duration"],
	["intensity", "Intensity"],
	["diffusion", "Diffusion"],
	["displacement", "Displacement"],
	["noise", "Noise"],
	["spread", "Formation spread"],
] as const

const studies = [
	["diffusion", "Aurora diffusion"],
	["signal", "Travelling signal"],
	["local", "Localised illumination"],
] as const
const project = orderedProjectData.find((item) => !item.comingSoon)
const email = "hei@kennethjorgensen.no"
const formationLinks = [
	["work", "Prosjekter"],
	["about", "Om meg"],
	["contact", "Kontakt"],
] as const

const links = [
	["underline", "Aurora underline"],
	["ink", "Letter illumination"],
	["echo", "Afterglow"],
	["veil", "Polar veil"],
] as const
const contacts = [
	["rim", "Rim lighting"],
	["sky", "Aurora formation"],
	["sync", "Portrait & underline"],
] as const
const hovers = [
	["light", "Local illumination"],
	["bend", "Atmospheric refraction"],
	["trails", "Residual trails"],
	["combined", "Light & displacement"],
] as const

const navigation = [
	["work", "Work", "Prosjekter"],
	["about", "About", "Om meg"],
] as const

function Heading({
	index,
	title,
	children,
}: {
	index: string
	title: string
	children?: ReactNode
}) {
	return (
		<div className={styles["heading"]}>
			<h2>
				<span>{index}</span>
				{title}
			</h2>
			{children}
		</div>
	)
}

function Options({
	label,
	options,
	value,
	onChange,
}: {
	label: string
	options: string[]
	value: number
	onChange: (value: number) => void
}) {
	return (
		<div className={styles["options"]} role='group' aria-label={label}>
			{options.map((option, i) => (
				<button
					type='button'
					key={option}
					onClick={() => onChange(i)}
					aria-pressed={value === i}
				>
					{option}
				</button>
			))}
		</div>
	)
}

function ImageView({
	label,
	effects,
	selected,
	onChange,
}: {
	label: string
	effects: readonly (readonly [string, string])[]
	selected: number | undefined
	onChange: (index: number | undefined) => void
}) {
	return (
		<label className={styles["image-view"]}>
			View
			<select
				aria-label={label}
				value={selected ?? ""}
				onChange={(event) =>
					onChange(
						event.target.value === "" ? undefined : Number(event.target.value),
					)
				}
			>
				<option value=''>Compare all</option>
				<optgroup label='Full width · 1920 px'>
					{effects.map(([key, title], index) => (
						<option key={key} value={index}>
							{"ABCD"[index]} — {title}
						</option>
					))}
				</optgroup>
			</select>
		</label>
	)
}

export function Playground() {
	const [preview, setPreview] = useState(false)
	const [variation, setVariation] = useState(2)
	const [transition, setTransition] = useState(0)
	const [values, setValues] = useState(defaults)
	const [slow, setSlow] = useState(false)
	const reduced = useReducedMotion()
	const settings = useMemo(
		() => ({ ...values, slow, reduced }),
		[values, slow, reduced],
	)
	const [language, setLanguage] = useState(0)
	const prefix = language ? "" : "/en"
	const [entranceImage, setEntranceImage] = useState(0)
	const [hoverImage, setHoverImage] = useState(1)
	const [entranceView, setEntranceView] = useState<number>()
	const [hoverView, setHoverView] = useState<number>()
	const projects = featuredProjects.map((item) => item.name)
	return (
		<main className={styles["playground"]}>
			<header className={styles["masthead"]}>
				<Sky />
				<div className='section-label'>Interaction studies</div>
				<h1>Aurora playground</h1>
			</header>
			<div
				className={styles["controls"]}
				role='group'
				aria-label='Animation settings'
			>
				{parameters.map(([key, label]) => {
					const time = key === "duration"
					const min = time ? 0.4 : 0,
						max = time ? 5 : 2
					const value = values[key]
					return (
						<label key={key}>
							<span>{label}</span>
							<output>
								{time ? value.toFixed(1) + "s" : Math.round(value * 100) + "%"}
							</output>
							<input
								type='range'
								disabled={reduced}
								min={min}
								max={max}
								step={time ? 0.1 : 0.05}
								value={value}
								aria-label={label}
								aria-valuetext={
									time ? value + " seconds" : Math.round(value * 100) + "%"
								}
								style={{
									backgroundSize: `${(100 * (value - min)) / (max - min)}% 2px,100% 2px`,
								}}
								onChange={(e) =>
									setValues({ ...values, [key]: e.currentTarget.valueAsNumber })
								}
							/>
						</label>
					)
				})}
				<div className={styles["actions"]}>
					{reduced ? (
						<span>Reduced motion</span>
					) : (
						<button
							type='button'
							className={styles["slow"]}
							title='Play at quarter speed'
							aria-pressed={slow}
							onClick={() => setSlow(!slow)}
						>
							Slow motion
						</button>
					)}
					<button
						type='button'
						onClick={() => {
							setValues(defaults)
							setSlow(false)
						}}
					>
						Reset
					</button>
				</div>
			</div>
			<section>
				<Heading index='01' title='Link formation' />
				<div className={styles["grid"]}>
					{formations.map(([effect, title], i) => (
						<article key={effect}>
							<Caption index={i} title={title} />
							<div className={styles["formation"]} lang='nb'>
								{formationLinks.map(([hash, label]) => (
									<FormationLink
										key={hash}
										effect={effect}
										settings={settings}
										href={"/#" + hash}
									>
										{label}
									</FormationLink>
								))}
							</div>
						</article>
					))}
				</div>
			</section>
			<section>
				<Heading index='02' title='Text links'>
					<Options
						label='Sample language'
						options={["EN", "NO"]}
						value={language}
						onChange={setLanguage}
					/>
				</Heading>
				<div className={styles["grid"]}>
					{studies.map(([effect, title], i) => {
						const props = { effect, settings }
						return (
							<article key={effect}>
								<Caption index={i} title={title} />
								<div
									className={styles["examples"]}
									lang={language ? "nb" : "en"}
								>
									<div>
										{navigation.map(([hash, en, nb]) => (
											<HoverLink
												key={hash}
												{...props}
												href={(prefix || "/") + "#" + hash}
											>
												{language ? nb : en}
											</HoverLink>
										))}
									</div>
									{project && (
										<h4>
											<HoverLink
												{...props}
												href={prefix + "/project/" + project.slug}
											>
												{project.name}
											</HoverLink>
										</h4>
									)}
									<HoverLink {...props} href={"mailto:" + email}>
										{email}
									</HoverLink>
									<p>
										{language ? "Les mer " : "Learn more "}
										<HoverLink {...props} href={(prefix || "/") + "#about"}>
											{language ? "om meg" : "about me"}
										</HoverLink>
										.
									</p>
								</div>
							</article>
						)
					})}
				</div>
				<div className={styles["grid"]}>
					{links.map(([effect, title], i) => (
						<article key={effect}>
							<Caption index={i} title={title} />
							<div className={styles["sample"]} lang={language ? "nb" : "en"}>
								{navigation.map(([hash, en, nb]) => (
									<LightLink
										key={hash}
										effect={effect}
										settings={settings}
										href={(language ? "/" : "/en") + "#" + hash}
									>
										{language ? nb : en}
									</LightLink>
								))}
							</div>
						</article>
					))}
				</div>
			</section>
			<section>
				<Heading index='03' title='Contact CTA' />
				<div className={styles["grid"]}>
					{contacts.map(([effect, title], i) => (
						<article key={effect}>
							<Caption index={i} title={title} />
							<div className={styles["contact"]} lang={language ? "nb" : "en"}>
								<LightLink
									effect={effect}
									href='mailto:hei@kennethjorgensen.no'
									settings={settings}
								>
									{language ? "Ta kontakt" : "Get in touch"}
								</LightLink>
							</div>
						</article>
					))}
				</div>
			</section>
			<section>
				<Heading index='04' title='Image entrances'>
					<ImageView
						label='Entrance view'
						effects={entranceEffects}
						selected={entranceView}
						onChange={setEntranceView}
					/>
					<Options
						label='Entrance project'
						options={projects}
						value={entranceImage}
						onChange={setEntranceImage}
					/>
				</Heading>
				<Entrances
					key={entranceImage}
					selected={entranceView}
					project={featuredProjects[entranceImage]}
					settings={settings}
				/>
			</section>
			<section>
				<Heading index='05' title='Image hover'>
					<ImageView
						label='Hover view'
						effects={hovers}
						selected={hoverView}
						onChange={setHoverView}
					/>
					<Options
						label='Hover project'
						options={projects}
						value={hoverImage}
						onChange={setHoverImage}
					/>
				</Heading>
				<div className={styles["grid"]}>
					{hovers.map(([effect, title], i) =>
						hoverView !== undefined && hoverView !== i ? null : (
							<article key={effect}>
								<Caption index={i} title={title} />
								<HoverImage
									fullWidth={hoverView !== undefined}
									key={hoverImage}
									label={title}
									project={featuredProjects[hoverImage]}
									effect={effect}
									settings={settings}
								/>
							</article>
						),
					)}
				</div>
			</section>
			<section>
				<Heading index='06' title='Hero choreography'>
					<Options
						label='Hero variation'
						options={["A — Atmospheric", "B — Signal", "C — Hybrid"]}
						value={variation}
						onChange={setVariation}
					/>
				</Heading>
				<button className={styles["launch"]} onClick={() => setPreview(true)}>
					Open preview
				</button>
				{preview && (
					<Suspense fallback={<span role='status'>Loading preview…</span>}>
						<HeroStudy
							variation={variation}
							select={setVariation}
							close={() => setPreview(false)}
						/>
					</Suspense>
				)}
			</section>
			<section>
				<Heading index='07' title='Page transitions'>
					<label className={styles["image-view"]}>
						Variant
						<select
							aria-label='Transition variant'
							value={transition}
							onChange={(event) => setTransition(Number(event.target.value))}
						>
							{variants.map((name, index) => (
								<option key={name} value={index}>
									{name}
								</option>
							))}
						</select>
					</label>
				</Heading>
				<PageTransitions variant={transition} settings={settings} />
			</section>
			<section id='arrowheads'>
				<Heading index='08' title='Footer arrowheads' />
				<ArrowStudies email={email} slow={slow} reduced={reduced} />
			</section>
		</main>
	)
}
