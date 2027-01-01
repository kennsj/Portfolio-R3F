import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useHeroIntro } from "../../../hooks/HeroIntroContext";
import { useI18n } from "../../../hooks/useI18n";
import { getKpLabel, useKpIndex } from "../../../hooks/useKpIndex";
import { useManualKp } from "../../../hooks/KpContext";
import {
  auroraTextRevealConfig,
  createAuroraTextReveal,
} from "./aurora-text-reveal";
import HeroContent from "./hero-content";
import HeroMetadata from "./hero-metadata";
import styles from "./Header.module.scss";

gsap.registerPlugin(ScrollTrigger);

type HeaderProps = {
  signalNavIntroAfterHero?: boolean;
};

type HeroStyle = CSSProperties & {
  "--aurora-stroke-opacity": number;
  "--aurora-stroke-glow": string;
};

const Header = ({ signalNavIntroAfterHero = false }: HeaderProps) => {
  const { homeHeroSceneReady, homeHeroIntroReady, markHomeHeroIntroComplete } =
    useHeroIntro();
  const { locale } = useI18n();
  const { data } = useKpIndex();
  const { manualKp } = useManualKp();
  const kp = manualKp ?? data?.latest ?? 0;
  const { label: kpLabel } = getKpLabel(kp, locale);
  const kpDescription =
    locale === "nb"
      ? "KP-indeksen måler global geomagnetisk aktivitet fra 0 til 9. Høyere verdi betyr sterkere nordlysaktivitet."
      : "The KP index measures global geomagnetic activity from 0 to 9. A higher value means stronger aurora activity.";
  const normalizedKp = Math.min(1, Math.max(0, kp / 9));
  const heroStyle: HeroStyle = {
    "--aurora-stroke-opacity": 0.2 + normalizedKp * 0.35,
    "--aurora-stroke-glow": `${0.5 + normalizedKp * 1.6}px`,
  };
  const [localTime, setLocalTime] = useState("--:--:--");
  const [heroIntroStarted, setHeroIntroStarted] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const metadataRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const clock = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/Oslo",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      timeZoneName: "short",
    });
    const updateLocalTime = () => {
      const parts = clock.formatToParts(new Date());
      const time = parts
        .filter(({ type }) => type !== "timeZoneName")
        .map(({ value }) => value)
        .join("")
        .trim();
      const zone = parts.find(({ type }) => type === "timeZoneName")?.value;
      setLocalTime(
        `${time} ${zone === "GMT+2" || zone === "CEST" ? "CEST" : "CET"}`,
      );
    };
    updateLocalTime();
    const timer = window.setInterval(updateLocalTime, 1_000);

    return () => window.clearInterval(timer);
  }, []);

  useGSAP(
    () => {
      const header = headerRef.current;
      if (!header || !signalNavIntroAfterHero || !homeHeroSceneReady) return;

      if (homeHeroIntroReady) {
        gsap.set(header, { autoAlpha: 1, visibility: "visible" });
        gsap.set(header.querySelectorAll<HTMLElement>("[data-hero-support]"), {
          autoAlpha: 1,
          filter: "none",
        });
        gsap.set(header.querySelectorAll<HTMLElement>("[data-metadata-item]"), {
          autoAlpha: 1,
          y: 0,
        });
        gsap.set(
          header.querySelector<HTMLElement>(`.${styles["metadata-line"]}`),
          {
            scaleX: 1,
            transformOrigin: "left center",
          },
        );
        if (headingRef.current) {
          gsap.set(headingRef.current, { autoAlpha: 1, filter: "none" });
        }
        setHeroIntroStarted(true);
        return;
      }

      let cancelled = false;
      let timeline: gsap.core.Timeline | null = null;
      let metadataTimeline: gsap.core.Timeline | null = null;
      let metadataObserver: ResizeObserver | null = null;
      let navTargets: NodeListOf<Element> | undefined;
      let cleanupReveal: (() => void) | undefined;
      const motionPreference = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      );
      const finishIntro = () => {
        if (motionPreference.matches) timeline?.progress(1);
      };
      motionPreference.addEventListener("change", finishIntro);

      document.fonts.ready.then(() => {
        if (cancelled || !header.isConnected) return;

        const canvas = document.querySelector<HTMLElement>("#canvas");
        const curtain = document.querySelector<HTMLElement>(
          ".home-intro-curtain",
        );
        const supporting = header.querySelectorAll<HTMLElement>(
          "[data-hero-support]",
        );
        const heading = headingRef.current;
        const reducedMotion = motionPreference.matches;
        const metadata = metadataRef.current;
        const metadataLine = metadata?.querySelector<HTMLElement>(
          `.${styles["metadata-line"]}`,
        );
        const metadataItems = metadata
          ? Array.from(
              metadata.querySelectorAll<HTMLElement>("[data-metadata-item]"),
            )
          : [];

        const buildMetadataTimeline = (progress = 0) => {
          if (!metadata || !metadataLine || metadataItems.length === 0) return;

          metadataTimeline?.kill();
          const railRect = metadata.getBoundingClientRect();
          const lineDuration = 0.77;
          metadataTimeline = gsap.timeline();
          metadataTimeline.fromTo(
            metadataLine,
            { scaleX: 0 },
            {
              scaleX: 1,
              duration: lineDuration,
              transformOrigin: "left center",
              ease: "power2.out",
            },
          );

          metadataItems.forEach((item) => {
            const itemRect = item.getBoundingClientRect();
            const itemCenter = itemRect.left + itemRect.width / 2;
            const itemProgress = gsap.utils.clamp(
              0,
              1,
              (itemCenter - railRect.left) / Math.max(railRect.width, 1),
            );
            metadataTimeline?.fromTo(
              item,
              { autoAlpha: 0 },
              {
                autoAlpha: 1,
                y: 0,
                duration: 0.26,
                ease: "power2.out",
              },
              lineDuration * (1 - Math.cbrt(1 - itemProgress)),
            );
          });

          metadataTimeline.progress(progress);
        };

        timeline = gsap.timeline();

        if (reducedMotion && metadata && metadataLine) {
          gsap.set(metadataLine, { scaleX: 1, transformOrigin: "left center" });
          gsap.set(metadataItems, { autoAlpha: 1, y: 0 });
        } else if (metadata && metadataLine) {
          gsap.set(metadataLine, { scaleX: 0, transformOrigin: "left center" });
          gsap.set(metadataItems, { autoAlpha: 0, y: 6 });
          metadataObserver = new ResizeObserver(() => {
            if (!metadataTimeline) return;
            buildMetadataTimeline(metadataTimeline.progress());
          });
          metadataObserver.observe(metadata);
        }

        if (!reducedMotion) {
          gsap.set(supporting, { autoAlpha: 0, filter: "blur(4px)" });
        }

        if (canvas) {
          timeline.fromTo(
            canvas,
            {
              autoAlpha: 0,
              filter: reducedMotion ? "brightness(1)" : "brightness(0.12)",
              scale: reducedMotion ? 1 : 1.03,
            },
            {
              autoAlpha: 1,
              filter: "brightness(1)",
              scale: 1,
              duration: reducedMotion ? 0 : 1.4,
              ease: "power3.out",
            },
            0,
          );
        }

        if (curtain) {
          timeline.to(
            curtain,
            {
              autoAlpha: 0,
              duration: reducedMotion ? 0 : 1.1,
              ease: "power2.out",
            },
            reducedMotion ? 0 : 0.15,
          );
        }

        timeline.set(
          header,
          { autoAlpha: 1, visibility: "visible" },
          reducedMotion ? 0 : 0.2,
        );
        const headingRevealEnd = reducedMotion
          ? 0
          : auroraTextRevealConfig.duration;
        const metadataStart = headingRevealEnd * 0.45;
        const supportingStart = headingRevealEnd * 0.35;

        const supportingEnd = reducedMotion
          ? supportingStart
          : supportingStart + 0.7 + Math.max(0, supporting.length - 1) * 0.06;

        if (!reducedMotion) {
          const reveal = heading && createAuroraTextReveal(heading);
          if (reveal) {
            cleanupReveal = reveal.cleanup;
            timeline.add(reveal.timeline, 0);
          }

          timeline.fromTo(
            supporting,
            { autoAlpha: 0, filter: "blur(4px)" },
            {
              autoAlpha: 1,
              filter: "blur(0px)",
              duration: 0.7,
              stagger: 0.06,
              ease: "power2.out",
            },
            supportingStart,
          );
          const nav = document.querySelector("[data-site-nav]");
          const enter = (targets: NodeListOf<Element>, start: number) => {
            if (!targets.length) return;
            timeline?.fromTo(
              targets,
              { autoAlpha: 0, y: 6 },
              {
                autoAlpha: 1,
                y: 0,
                duration: 0.52,
                stagger: 0.055,
                ease: "power2.out",
              },
              headingRevealEnd * start,
            );
          };
          if (nav) {
            navTargets = nav.querySelectorAll(
              "[data-intro-logo], [data-intro-link]",
            );
            enter(nav.querySelectorAll("[data-intro-logo]"), 0.35);
            enter(nav.querySelectorAll("[data-intro-link]"), 0.55);
          }
          enter(header.querySelectorAll("[data-feature-label]"), 0.59);
          const media = header.querySelector("[data-feature-media]");
          if (media)
            timeline.fromTo(
              media,
              { clipPath: "inset(100% 0 0 0)" },
              {
                clipPath: "inset(0% 0 0 0)",
                duration: headingRevealEnd * 0.35,
                ease: "power3.out",
                clearProps: "clipPath",
              },
              headingRevealEnd * 0.65,
            );
          enter(header.querySelectorAll("[data-feature-caption]"), 0.76);
          timeline.call(() => buildMetadataTimeline(), [], metadataStart);
        }

        // Keep the hero in its intro state until the support copy has fully
        // revealed. Releasing earlier at metadataStart causes the ready-state
        // rerender to force-show the copy before its fade timeline runs.
        const heroIntroRelease = reducedMotion
          ? 0
          : Math.max(headingRevealEnd, supportingEnd, metadataStart + 1.03);
        timeline.call(markHomeHeroIntroComplete, [], heroIntroRelease);
        timeline.call(
          () => setHeroIntroStarted(true),
          [],
          reducedMotion ? supportingEnd : supportingStart,
        );
      });

      return () => {
        cancelled = true;
        motionPreference.removeEventListener("change", finishIntro);
        timeline?.kill();
        metadataTimeline?.kill();
        metadataObserver?.disconnect();
        if (navTargets?.length)
          gsap.set(navTargets, { clearProps: "opacity,visibility,transform" });
        cleanupReveal?.();
      };
    },
    {
      scope: headerRef,
      revertOnUpdate: true,
      dependencies: [
        signalNavIntroAfterHero,
        homeHeroSceneReady,
        homeHeroIntroReady,
      ],
    },
  );

  useGSAP(
    () => {
      const header = headerRef.current;
      const heading = headingRef.current;
      if (
        !header ||
        !heading ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ) {
        return;
      }

      gsap.to(header.querySelector(`.${styles["name-lockup"]}`), {
        yPercent: -9,
        autoAlpha: 0,
        ease: "none",
        scrollTrigger: {
          trigger: header,
          start: "top top",
          end: "85% top",
          scrub: 0.3,
        },
      });
    },
    { scope: headerRef },
  );

  return (
    <header
      ref={headerRef}
      id="home-hero"
      className={`${styles["hero"]} ${
        signalNavIntroAfterHero && !heroIntroStarted
          ? styles["hero-pending"]
          : ""
      }`}
      style={
        signalNavIntroAfterHero && !heroIntroStarted
          ? { ...heroStyle, opacity: 0, visibility: "hidden" }
          : heroStyle
      }
    >
      <HeroContent locale={locale} headingRef={headingRef} />
      <HeroMetadata
        locale={locale}
        localTime={localTime}
        kp={kp}
        kpLabel={kpLabel}
        kpDescription={kpDescription}
        metadataRef={metadataRef}
      />
    </header>
  );
};

export default Header;
