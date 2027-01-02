import KMark from "../../UI/k-mark/k-mark"
import type { AppLocale } from "../../../hooks/useI18n"
import AnimatedLink from "../../UI/AnimatedLink/AnimatedLink"

import { orderedProjectData } from "./project-data"
import { FormationImage } from "./formation-image/formation-image"
import styles from "./projects.module.css"

type ProjectListProps = {
	locale: AppLocale
	onSelect: (index: number, href: string) => void
}

const ProjectList = ({ locale, onSelect }: ProjectListProps) => {
	const viewProject = locale === "nb" ? "Se prosjekt" : "View project"

	return (
		<ol className={styles["index"]} data-project-list>
			{orderedProjectData.map((project, index) => {
				const projectLink = {
					href: `/project/${project.slug}`,
					"aria-label": `${viewProject} – ${project.name}`,
					onClick: (event: React.MouseEvent<HTMLAnchorElement>) => {
						if (
							event.metaKey ||
							event.ctrlKey ||
							event.altKey ||
							event.shiftKey
						)
							return
						event.preventDefault()
						onSelect(index, projectLink.href)
					},
				}

				return (
					<li key={project.slug} className={styles["project-item"]}>
						<div className={styles["details"]} data-project-details>
							<h3 className={styles["project-title"]}>
								<span className={styles["number"]} aria-hidden="true">
									{String(index + 1).padStart(2, "0")}
								</span>
								<span data-project-name={project.slug}>{project.name}</span>
							</h3>
							<span className={styles["role"]}>{project.work[locale]}</span>
							{project.comingSoon ? (
								<span className={styles["status"]}>
									{locale === "nb" ? "Kommer snart" : "Coming soon"}
								</span>
							) : (
								<AnimatedLink
									data-cursor="project"
									className={styles["action"]}
									{...projectLink}
								>
									{viewProject}
									<KMark navigation direction="right" />
								</AnimatedLink>
							)}
						</div>

						<div className={styles["frame"]} data-project-frame>
							<FormationImage
								project={project}
								index={index}
								alt={project.alt[locale]}
							/>
						</div>
						{index < orderedProjectData.length - 1 && (
							<span className={styles["project-rule"]} aria-hidden="true" />
						)}
					</li>
				)
			})}
		</ol>
	)
}

export default ProjectList
