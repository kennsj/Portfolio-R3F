import type { AppLocale } from "../../../hooks/useI18n"

export type FeaturedProject = {
	slug: string
	name: string
	imageBase: string
	width: number
	height: number
	alt: Record<AppLocale, string>
}

export const featuredProjects: readonly FeaturedProject[] = [
	{
		name: "Arnøy Brygge",
		slug: "arnoy-brygge",
		imageBase: "/images/work/arnoy-brygge",
		width: 3840,
		height: 1960,
		alt: {
			nb: "Arnøy Brygge – forsiden med utsikt over brygga og fjellene på Nord-Arnøy",
			en: "Arnøy Brygge homepage overlooking the harbour and mountains of Nord-Arnøy",
		},
	},
	{
		name: "Nord&Ne",
		slug: "nordogne",
		imageBase: "/images/work/nordogne",
		width: 3837,
		height: 1952,
		alt: {
			nb: "Nettside om marint liv i Saltstraumen med bilder av gråsteinbit",
			en: "Marine life in Saltstraumen website featuring Atlantic wolffish photography",
		},
	},
]

export type ProjectSummary = FeaturedProject & {
	work: Record<AppLocale, string>
	comingSoon?: boolean
	description?: Record<AppLocale, string>
	color?: string
}

const projects = [
	{
		name: "Manshausen",
		work: { nb: "Design / Frontend", en: "Design / Front-end" },
		description: {
			nb: "Digitalt konsept og frontend for et arkitektonisk øyretreat.",
			en: "Digital concept and front-end for an architectural island retreat.",
		},
		imageBase: "/images/work/manshausen-preview",
		alt: { nb: "Forhåndsvisning av Manshausen", en: "Manshausen preview" },
		width: 1448,
		height: 1086,
		slug: "manshausen",
		color: "#78c69a",
	},
	{
		name: "Tørrfesken",
		work: { nb: "Visuell retning / Kode", en: "Visual direction / Code" },
		description: {
			nb: "Visuell retning og digital opplevelse utviklet fra konsept til kode.",
			en: "Visual direction and a digital experience developed from concept to code.",
		},
		imageBase: "/images/work/torrfesken-preview",
		alt: { nb: "Forhåndsvisning av Tørrfesken", en: "Tørrfesken preview" },
		width: 1536,
		height: 1024,
		slug: "torrfesken",
		color: "#e2cf9d",
		comingSoon: true,
	},
	{
		name: "Verchia",
		work: { nb: "Frontendutvikling", en: "Front-end development" },
		description: {
			nb: "Frontendimplementasjon med fokus på typografi, rytme og responsivitet.",
			en: "Front-end implementation focused on type, rhythm, and responsiveness.",
		},
		imageBase: "/images/work/verchia-preview",
		alt: { nb: "Forhåndsvisning av Verchia", en: "Verchia preview" },
		width: 1448,
		height: 1086,
		slug: "verchia",
		color: "#b6a6ee",
	},
] satisfies readonly ProjectSummary[]

export const orderedProjectData: readonly ProjectSummary[] = [
	...featuredProjects.map((project) => ({
		...project,
		comingSoon: true,
		work: { nb: "Visuell retning / Kode", en: "Visual direction / Code" },
	})),
	projects[1],
	projects[0],
	projects[2],
]
