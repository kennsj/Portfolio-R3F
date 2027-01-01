import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import ScrollSmoother from "gsap/ScrollSmoother";
import { SCROLL_NAV_OFFSET_PX } from "../../../utils/gsapScroll";
import styles from "./projects.module.css";
import { usePageTransition } from "../../../hooks/usePageTransition";
import { useI18n } from "../../../hooks/useI18n";
import { workTransition } from "../../Experiences/workTransitionStore";
import {
  featuredProjects,
  orderedProjectData,
  type ProjectSummary,
} from "./project-data";
import { FormationImage } from "./formation-image/formation-image";
import ProjectList from "./project-list";
import ProjectPreview from "./project-preview";

gsap.registerPlugin(ScrollTrigger);

const Projects = () => {
  const { locale } = useI18n();
  const { transitionTo } = usePageTransition();
  const sectionRef = useRef<HTMLElement>(null);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const previewPositionRef = useRef<HTMLDivElement>(null);
  const previewRevealRef = useRef<HTMLDivElement>(null);
  const previewMediaRef = useRef<HTMLDivElement>(null);
  const videoRefs = useRef<Array<HTMLImageElement | null>>([]);
  const inlinePreviewRefs = useRef<Array<HTMLImageElement | null>>([]);
  const currentIndexRef = useRef<number | null>(null);
  const previewOpenRef = useRef(false);
  const concealTimerRef = useRef<number | null>(null);
  const pointerRef = useRef({ x: 0, y: 0 });
  const settleTiltRef = useRef<gsap.core.Tween | null>(null);
  const projectTransitionRef = useRef(false);

  const getLocalPointer = useCallback((clientX: number, clientY: number) => {
    const section = sectionRef.current;
    if (!section) return { x: clientX, y: clientY };
    const rect = section.getBoundingClientRect();
    // Leave the project name and details unobstructed while following the pointer.
    const fraction = gsap.utils.clamp(0, 1, (clientX - rect.left) / rect.width);
    return {
      x: rect.width * (0.5 + fraction * 0.03),
      y: clientY - rect.top,
    };
  }, []);

  useEffect(() => {
    const preview = previewRef.current;
    return () => {
      if (concealTimerRef.current !== null)
        window.clearTimeout(concealTimerRef.current);
      settleTiltRef.current?.kill();
      if (preview)
        gsap.killTweensOf([preview, ...preview.querySelectorAll("*")]);
    };
  }, []);

  useEffect(() => {
    const section = sectionRef.current;
    if (
      !section ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;

    const timeline = gsap.timeline({
      scrollTrigger: {
        trigger: section,
        start: "top bottom",
        end: "bottom top",
        scrub: 0.7,
      },
    });

    timeline
      .to(workTransition, { calm: 1, duration: 0.25, ease: "none" })
      .to(workTransition, { calm: 0, duration: 0.25, ease: "none" }, 0.75);

    return () => {
      timeline.scrollTrigger?.kill();
      timeline.kill();
      workTransition.calm = 0;
    };
  }, []);

  useGSAP(
    () => {
      const section = sectionRef.current;
      if (
        !section ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches
      )
        return;

      section
        .querySelectorAll<HTMLElement>(`.${styles["project-rule"]}`)
        .forEach((rule) => {
          gsap.from(rule, {
            scaleX: 0,
            duration: 0.65,
            ease: "power3.out",
            scrollTrigger: {
              trigger: rule,
              start: "top 96%",
              once: true,
              fastScrollEnd: true,
            },
          });
        });
    },
    { scope: sectionRef },
  );

  const reveal = useCallback(
    (index: number, clientX?: number, clientY?: number) => {
      if (
        expandedIndex !== null ||
        projectTransitionRef.current ||
        window.matchMedia(
          "(prefers-reduced-motion: reduce), (max-width: 768px), (hover: none)",
        ).matches
      )
        return;
      if (concealTimerRef.current !== null) {
        window.clearTimeout(concealTimerRef.current);
        concealTimerRef.current = null;
      }

      setActiveIndex(index);
      const preview = previewRef.current;
      const previewPosition = previewPositionRef.current;
      const revealFrame = previewRevealRef.current;
      const media = previewMediaRef.current;
      if (!preview || !previewPosition || !revealFrame || !media) return;
      gsap.killTweensOf(revealFrame);
      gsap.killTweensOf(preview);
      gsap.killTweensOf(previewPosition);
      const previousIndex = currentIndexRef.current;
      const nextVideo = videoRefs.current[index];

      const focusedRow =
        clientY === undefined
          ? sectionRef.current
              ?.querySelectorAll("[data-project-list] li")
              [index]?.getBoundingClientRect()
          : undefined;
      pointerRef.current = {
        x: clientX ?? window.innerWidth * 0.5,
        y:
          clientY ??
          (focusedRow
            ? focusedRow.top + focusedRow.height / 2
            : window.innerHeight * 0.5),
      };
      const { x, y } = getLocalPointer(
        pointerRef.current.x,
        pointerRef.current.y,
      );
      settleTiltRef.current?.kill();
      gsap.set(preview, { autoAlpha: 1 });
      gsap.set(previewPosition, { x, y, rotation: 0 });

      if (previewOpenRef.current && previousIndex === index) {
        gsap.killTweensOf(revealFrame);
        gsap.set(revealFrame, { scaleY: 1 });
        return;
      }

      if (
        previewOpenRef.current &&
        previousIndex !== null &&
        previousIndex !== index
      ) {
        const previousVideo = videoRefs.current[previousIndex];
        videoRefs.current.forEach((image, imageIndex) => {
          if (!image) return;
          gsap.killTweensOf(image);
          if (imageIndex !== previousIndex) gsap.set(image, { autoAlpha: 0 });
        });
        const travel = index > previousIndex ? 100 : -100;
        gsap.set(revealFrame, { scaleY: 1 });
        gsap.set(nextVideo, { autoAlpha: 1, yPercent: -travel });
        gsap
          .timeline({ defaults: { duration: 0.42, ease: "shiftReveal" } })
          .to(previousVideo, { yPercent: travel }, 0)
          .to(nextVideo, { yPercent: 0 }, 0)
          .set(previousVideo, { autoAlpha: 0, yPercent: 0 });
        currentIndexRef.current = index;
        return;
      }

      videoRefs.current.forEach((video, videoIndex) => {
        if (!video) return;
        gsap.killTweensOf(video);
        gsap.set(video, {
          autoAlpha: videoIndex === index ? 1 : 0,
          yPercent: 0,
        });
      });
      currentIndexRef.current = index;
      previewOpenRef.current = true;
      gsap.killTweensOf([revealFrame, media]);
      gsap.set(media, { yPercent: 0, scale: 1.08 });
      gsap
        .timeline()
        .fromTo(
          revealFrame,
          { scaleY: 0, transformOrigin: "bottom" },
          { scaleY: 1, duration: 0.52, ease: "shiftReveal" },
        )
        .to(media, { scale: 1, duration: 0.85, ease: "power2.out" }, 0);
    },
    [expandedIndex, getLocalPointer],
  );

  const follow = useCallback(
    (event: Pick<PointerEvent, "clientX" | "clientY">) => {
      const horizontalDelta = event.clientX - pointerRef.current.x;
      pointerRef.current = { x: event.clientX, y: event.clientY };
      const preview = previewRef.current;
      const previewPosition = previewPositionRef.current;
      if (!preview || !previewPosition || activeIndex === null) return;
      const localPointer = getLocalPointer(event.clientX, event.clientY);

      gsap.to(previewPosition, {
        x: localPointer.x,
        y: localPointer.y,
        duration: 0.52,
        ease: "power3.out",
        overwrite: "auto",
      });

      gsap.to(previewPosition, {
        rotation: gsap.utils.clamp(-3, 3, horizontalDelta * -0.12),
        duration: 0.24,
        ease: "power2.out",
        overwrite: "auto",
      });

      settleTiltRef.current?.kill();
      settleTiltRef.current = gsap.to(previewPosition, {
        rotation: 0,
        duration: 0.55,
        delay: 0.12,
        ease: "power3.out",
        overwrite: "auto",
      });
    },
    [activeIndex, getLocalPointer],
  );

  useEffect(() => {
    if (activeIndex === null) return;
    const onPointerMove = (event: PointerEvent) => follow(event);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    return () => window.removeEventListener("pointermove", onPointerMove);
  }, [activeIndex, follow]);

  const conceal = useCallback(() => {
    if (projectTransitionRef.current || !previewOpenRef.current) return;
    if (concealTimerRef.current !== null)
      window.clearTimeout(concealTimerRef.current);
    concealTimerRef.current = window.setTimeout(() => {
      const preview = previewRef.current;
      const revealFrame = previewRevealRef.current;
      const previewPosition = previewPositionRef.current;
      if (!preview || !revealFrame || !previewPosition) return;
      settleTiltRef.current?.kill();
      gsap.to(previewPosition, {
        rotation: 0,
        duration: 0.35,
        ease: "power2.out",
      });
      gsap.to(revealFrame, {
        scaleY: 0,
        transformOrigin: "top",
        duration: 0.38,
        ease: "shiftReveal",
        onComplete: () => {
          gsap.set(preview, { autoAlpha: 0 });
          previewOpenRef.current = false;
          currentIndexRef.current = null;
          setActiveIndex(null);
        },
      });
    }, 90);
  }, []);

  useLayoutEffect(() => {
    if (expandedIndex === null) return;
    // Closing an earlier row can lift the newly selected title above the viewport.
    const toggle = sectionRef.current?.querySelector('[aria-expanded="true"]');
    if (!toggle) return;
    const offset = toggle.getBoundingClientRect().top - SCROLL_NAV_OFFSET_PX;
    if (offset >= 0) return;
    const smoother = ScrollSmoother.get();
    if (smoother) smoother.scrollTop(smoother.scrollTop() + offset);
    else window.scrollBy(0, offset);
  }, [expandedIndex]);

  const togglePreview = (index: number) => {
    if (concealTimerRef.current !== null) {
      window.clearTimeout(concealTimerRef.current);
      concealTimerRef.current = null;
    }
    settleTiltRef.current?.kill();
    if (previewRef.current) {
      const preview = previewRef.current;
      gsap.killTweensOf([preview, ...preview.querySelectorAll("*")]);
      gsap.set(preview, { autoAlpha: 0 });
    }
    currentIndexRef.current = null;
    previewOpenRef.current = false;
    setActiveIndex(null);
    setExpandedIndex(expandedIndex === index ? null : index);
  };

  const transitionFromPreview = useCallback(
    (index: number, href: string) => {
      const previewPosition = previewPositionRef.current;
      const mobileLayout = window.matchMedia(
        "(max-width: 768px), (hover: none)",
      ).matches;
      if (projectTransitionRef.current) return;
      const useInlinePreview = expandedIndex === index;
      const sourceMedia = useInlinePreview
        ? inlinePreviewRefs.current[index]
        : videoRefs.current[index];
      const sourceFrame = useInlinePreview ? sourceMedia : previewPosition;
      const sourceRect = sourceFrame?.getBoundingClientRect();

      if (
        !sourceMedia?.naturalWidth ||
        !sourceRect?.width ||
        !sourceRect.height ||
        sourceRect.bottom <= 0 ||
        sourceRect.top >= window.innerHeight ||
        (!useInlinePreview &&
          (!previewOpenRef.current || currentIndexRef.current !== index)) ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ) {
        transitionTo(href);
        return;
      }

      projectTransitionRef.current = true;
      document.documentElement.dataset.projectContinuityArrival = "true";
      settleTiltRef.current?.kill();
      const overlay = document.createElement("div");
      const transitionImage = document.createElement("img");
      const rootFontSize = Number.parseFloat(
        window.getComputedStyle(document.documentElement).fontSize,
      );
      const clampValue = (
        minimum: number,
        preferred: number,
        maximum: number,
      ) => Math.min(maximum, Math.max(minimum, preferred));
      const viewportGutter = clampValue(
        1.25 * rootFontSize,
        window.innerWidth * 0.04,
        3.5 * rootFontSize,
      );
      const targetWidth = mobileLayout
        ? window.innerWidth - viewportGutter * 2
        : window.innerWidth * 0.9;
      const targetHeight = targetWidth / 1.6;
      const targetLeft = mobileLayout
        ? viewportGutter
        : (window.innerWidth - targetWidth) / 2;
      const heroPaddingTop = clampValue(
        (mobileLayout ? 10 : 20) * rootFontSize,
        window.innerHeight * (mobileLayout ? 0.24 : 0.4),
        (mobileLayout ? 16 : 32) * rootFontSize,
      );
      const heroTitleHeight =
        clampValue(
          (mobileLayout ? 2.8 : 3.25) * rootFontSize,
          window.innerWidth * (mobileLayout ? 0.125 : 0.065),
          (mobileLayout ? 5 : 7) * rootFontSize,
        ) * 0.9;
      const heroMediaMarginTop = clampValue(
        2.5 * rootFontSize,
        window.innerWidth * 0.05,
        4.5 * rootFontSize,
      );
      const targetTop = heroPaddingTop + heroTitleHeight + heroMediaMarginTop;

      overlay.className = styles["project-transition-overlay"];
      transitionImage.src = sourceMedia.currentSrc || sourceMedia.src;
      transitionImage.alt = "";
      overlay.appendChild(transitionImage);
      document.body.appendChild(overlay);

      gsap.set(overlay, {
        left: sourceRect.left,
        top: sourceRect.top,
        width: sourceRect.width,
        height: sourceRect.height,
        rotation: useInlinePreview
          ? 0
          : gsap.getProperty(previewPosition, "rotation"),
      });
      gsap.set(useInlinePreview ? sourceMedia : previewRef.current, {
        autoAlpha: 0,
      });

      let destinationReady = false;
      let enterStarted = false;
      let destinationChecks = 0;
      let destination: HTMLElement | null = null;
      let handoffFrame: number | null = null;
      const alignOverlayToDestination = () => {
        if (!destination) return;
        const destinationRect = destination.getBoundingClientRect();
        gsap.set(overlay, {
          left: destinationRect.left,
          top: destinationRect.top,
          width: destinationRect.width,
          height: destinationRect.height,
          rotation: 0,
        });
      };
      const completeHandoff = () => {
        if (!destinationReady || !enterStarted) return;
        window.removeEventListener("page-transition-enter", onPageEnter);
        // ScrollSmoother and ScrollTrigger settle immediately after the enter
        // event. Keep the continuity layer alive until that layout has settled,
        // then measure once more so its final frame exactly matches the hero.
        handoffFrame = window.requestAnimationFrame(() => {
          handoffFrame = window.requestAnimationFrame(() => {
            alignOverlayToDestination();
            overlay.remove();
            handoffFrame = null;
          });
        });
      };
      const onPageEnter = () => {
        enterStarted = true;
        completeHandoff();
      };
      const findDestination = () => {
        destination = document.querySelector<HTMLElement>(
          "[data-project-hero-media]",
        );
        destinationChecks += 1;
        if (!destination && destinationChecks < 120) {
          window.requestAnimationFrame(findDestination);
          return;
        }
        if (destination) {
          alignOverlayToDestination();
        }
        destinationReady = true;
        completeHandoff();
      };

      window.addEventListener("page-transition-enter", onPageEnter, {
        once: true,
      });

      gsap.to(overlay, {
        left: targetLeft,
        top: targetTop,
        width: targetWidth,
        height: targetHeight,
        rotation: 0,
        duration: 1.2,
        ease: "shiftReveal",
      });
      window.setTimeout(
        () =>
          transitionTo(href, {
            skipEnterAnimation: true,
            exitDuration: 0.42,
          }),
        100,
      );
      window.setTimeout(findDestination, 850);
      window.setTimeout(() => {
        window.removeEventListener("page-transition-enter", onPageEnter);
        if (handoffFrame !== null) window.cancelAnimationFrame(handoffFrame);
        if (document.body.contains(overlay)) {
          gsap.to(overlay, {
            autoAlpha: 0,
            duration: 0.35,
            onComplete: () => overlay.remove(),
          });
        }
      }, 5000);
    },
    [expandedIndex, transitionTo],
  );

  const selectProject = (index: number, project: ProjectSummary) => {
    if (project.comingSoon) return;
    transitionFromPreview(index, `/project/${project.slug}`);
  };

  return (
    <section
      ref={sectionRef}
      className={styles["section"]}
      id="work"
      data-aurora-state
      data-aurora-presence="0.055"
      data-aurora-color="#d7a2bb"
    >
      <div className={styles["showcase"]} data-showcase>
        <header className={styles["project-intro"]}>
          <h2 className="section-label">
            01 - {locale === "nb" ? "Prosjekter" : "Projects"}
          </h2>
          <p>
            {locale === "nb"
              ? "Utvalgte prosjekter innen visuell retning, digital design og kreativ frontendutvikling."
              : "Selected work across visual direction, interface design and creative frontend development."}
          </p>
        </header>
        {featuredProjects.map((project, index) => (
          <article className={styles["feature"]} key={project.imageBase}>
            <h3 className={styles["caption"]}>
              <span className={styles["number"]} aria-hidden="true">
                {String(index + 1).padStart(2, "0")}
              </span>
              {project.name}
            </h3>
            <span className={styles["discipline"]}>
              {locale === "nb"
                ? "Visuell retning / Kode"
                : "Visual direction / Code"}
            </span>
            <span className={styles["status"]}>
              {locale === "nb" ? "Kommer snart" : "Coming soon"}
            </span>
            <span className={styles["frame"]}>
              <FormationImage project={project} index={index} alt={project.alt[locale]} />
            </span>
          </article>
        ))}
      </div>
      <ProjectList
        projects={orderedProjectData}
        locale={locale}
        activeIndex={activeIndex}
        expandedIndex={expandedIndex}
        onToggle={togglePreview}
        onConceal={conceal}
        onReveal={reveal}
        onSelect={selectProject}
        setInlinePreviewRef={(index, node) => {
          inlinePreviewRefs.current[index] = node;
        }}
      />
      <ProjectPreview
        projects={orderedProjectData}
        previewRef={previewRef}
        positionRef={previewPositionRef}
        revealRef={previewRevealRef}
        mediaRef={previewMediaRef}
        setImageRef={(index, node) => {
          videoRefs.current[index] = node;
        }}
      />
    </section>
  );
};

export default Projects;
