import type { RefObject } from "react";
import type { ProjectSummary } from "./project-data";
import styles from "./projects.module.css";

type ProjectPreviewProps = {
  projects: readonly ProjectSummary[];
  previewRef: RefObject<HTMLDivElement | null>;
  positionRef: RefObject<HTMLDivElement | null>;
  revealRef: RefObject<HTMLDivElement | null>;
  mediaRef: RefObject<HTMLDivElement | null>;
  setImageRef: (index: number, node: HTMLImageElement | null) => void;
};

const ProjectPreview = ({
  projects,
  previewRef,
  positionRef,
  revealRef,
  mediaRef,
  setImageRef,
}: ProjectPreviewProps) => (
  <div ref={previewRef} className={styles["hover-preview"]} aria-hidden="true">
    <div ref={positionRef} className={styles["preview-position"]}>
      <div ref={revealRef} className={styles["preview-reveal"]}>
        <div ref={mediaRef} className={styles["preview-media"]}>
          {projects.map((project, index) => (
            <img
              key={project.video}
              ref={(node) => setImageRef(index, node)}
              src={project.video}
              alt=""
              width={project.width}
              height={project.height}
              loading="lazy"
            />
          ))}
        </div>
      </div>
    </div>
  </div>
);

export default ProjectPreview;
