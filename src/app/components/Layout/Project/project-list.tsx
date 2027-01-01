import type { AppLocale } from "../../../hooks/useI18n";
import AnimatedLink from "../../UI/AnimatedLink/AnimatedLink";
import ArrowIcon from "../../UI/ArrowIcon/ArrowIcon";
import { featuredProjects, type ProjectSummary } from "./project-data";
import styles from "./projects.module.css";

type ProjectListProps = {
  projects: readonly ProjectSummary[];
  locale: AppLocale;
  activeIndex: number | null;
  expandedIndex: number | null;
  onToggle: (index: number) => void;
  onConceal: () => void;
  onReveal: (index: number, clientX?: number, clientY?: number) => void;
  onSelect: (index: number, project: ProjectSummary) => void;
  setInlinePreviewRef: (index: number, node: HTMLImageElement | null) => void;
};

const ProjectList = ({
  projects,
  locale,
  activeIndex,
  expandedIndex,
  onToggle,
  onConceal,
  onReveal,
  onSelect,
  setInlinePreviewRef,
}: ProjectListProps) => {
  const start = featuredProjects.length + 1;
  const viewProject = locale === "nb" ? "Se prosjekt" : "View project";

  return (
    <ol
      start={start}
      className={styles["index"]}
      data-project-list
      onPointerLeave={onConceal}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) onConceal();
      }}
    >
      {projects.map((project, index) => {
        const expanded = expandedIndex === index;
        const previewId = `preview-${project.slug}`;
        return (
          <li
            key={project.slug}
            className={styles["project-item"]}
            data-active={activeIndex === index || undefined}
            onPointerEnter={(event) => {
              if (event.pointerType !== "touch") {
                onReveal(index, event.clientX, event.clientY);
              }
            }}
            onFocus={(event) => {
              if (event.target.matches(":focus-visible")) onReveal(index);
            }}
          >
            <span className={styles["project-rule"]} aria-hidden="true" />
            <div className={styles["row"]}>
              <h3 className={styles["project-title"]}>
                <button
                  type="button"
                  className={styles["toggle"]}
                  aria-expanded={expanded}
                  aria-controls={previewId}
                  onClick={() => onToggle(index)}
                >
                  <span className={styles["number"]} aria-hidden="true">
                    {String(start + index).padStart(2, "0")}
                  </span>
                  {project.name}
                  <span className={styles["plus"]} aria-hidden="true" />
                </button>
              </h3>
              <span className={styles["role"]}>{project.work[locale]}</span>
              {project.comingSoon ? (
                <span className={styles["status"]}>
                  {locale === "nb" ? "Kommer snart" : "Coming soon"}
                </span>
              ) : (
                <AnimatedLink
                  className={styles["action"]}
                  animateText={false}
                  href={`/project/${project.slug}`}
                  aria-label={`${viewProject} – ${project.name}`}
                  onClick={(event) => {
                    if (
                      event.metaKey ||
                      event.ctrlKey ||
                      event.altKey ||
                      event.shiftKey
                    )
                      return;
                    event.preventDefault();
                    onSelect(index, project);
                  }}
                >
                  {viewProject}
                  <ArrowIcon />
                </AnimatedLink>
              )}
            </div>
            <div
              id={previewId}
              hidden={!expanded}
              className={styles["inline-preview"]}
            >
              <p>{project.description[locale]}</p>
              <img
                ref={(node) => setInlinePreviewRef(index, node)}
                src={project.video}
                alt={`${project.name} – ${locale === "nb" ? "forhåndsvisning" : "preview"}`}
                width={project.width}
                height={project.height}
                decoding="async"
                loading="lazy"
              />
            </div>
          </li>
        );
      })}
    </ol>
  );
};

export default ProjectList;
