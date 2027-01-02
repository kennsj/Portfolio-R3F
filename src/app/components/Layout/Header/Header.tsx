import { useRef, type CSSProperties } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useHeroIntro } from "../../../hooks/HeroIntroContext";
import { useI18n } from "../../../hooks/useI18n";
import { getKpLabel, useKpIndex } from "../../../hooks/useKpIndex";
import { useManualKp } from "../../../hooks/KpContext";
import { choreography } from "./hero-choreography/choreography";
import { preset } from "./hero-choreography/configuration";
import HeroContent from "./hero-content";
import HeroMetadata from "./hero-metadata";
import styles from "./Header.module.scss";

gsap.registerPlugin(ScrollTrigger);

const intro = preset(2);
intro.groups.divider.duration = 0.5135135135135135;
intro.groups.metadata.start = 1.3083378378378379;

type HeaderProps = {
  signalNavIntroAfterHero?: boolean;
  externalMotion?: boolean;
};

type HeroStyle = CSSProperties & {
  "--aurora-stroke-opacity": number;
  "--aurora-stroke-glow": string;
};

const Header = ({
  signalNavIntroAfterHero = false,
  externalMotion = false,
}: HeaderProps) => {
  const { homeHeroIntroReady, markHomeHeroIntroComplete } = useHeroIntro();
  const { locale } = useI18n();
  const { data } = useKpIndex();
  const { manualKp } = useManualKp();
  const kp = manualKp ?? data?.latest ?? 0;
  const { label: kpLabel } = getKpLabel(kp, locale);
  const kpDescription =
    locale === "nb"
      ? "Kp-indeksen måler global geomagnetisk aktivitet fra 0 til 9. Høyere verdi betyr sterkere nordlysaktivitet."
      : "The Kp index measures global geomagnetic activity from 0 to 9. A higher value means stronger aurora activity.";
  const normalizedKp = Math.min(1, Math.max(0, kp / 9));
  const heroStyle: HeroStyle = {
    "--aurora-stroke-opacity": 0.2 + normalizedKp * 0.35,
    "--aurora-stroke-glow": `${0.5 + normalizedKp * 1.6}px`,
  };
  const headerRef = useRef<HTMLElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const metadataRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const header = headerRef.current;
      if (!header || !signalNavIntroAfterHero || homeHeroIntroReady) return;
      const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
      if (motion.matches) {
        markHomeHeroIntroComplete();
        return;
      }

      let scene = choreography(document.body, intro, false);
      const clock = { time: 0 };
      const draw = () => scene.draw(clock.time);
      draw();
      const tween = gsap.to(clock, {
        time: scene.duration,
        duration: scene.duration,
        ease: "none",
        onUpdate: draw,
        onComplete: markHomeHeroIntroComplete,
      });
      const finish = () => tween.progress(1);
      const resize = () => {
        scene.dispose();
        scene = choreography(document.body, intro, false);
        draw();
      };
      motion.addEventListener("change", finish);
      window.addEventListener("resize", resize);
      return () => {
        motion.removeEventListener("change", finish);
        window.removeEventListener("resize", resize);
        tween.kill();
        scene.dispose();
      };
    },
    {
      scope: headerRef,
      revertOnUpdate: true,
      dependencies: [signalNavIntroAfterHero, homeHeroIntroReady],
    },
  );

  useGSAP(
    () => {
      const header = headerRef.current;
      const heading = headingRef.current;
      if (
        externalMotion ||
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
      className={styles["hero"]}
      style={heroStyle}
    >
      <HeroContent splitRole locale={locale} headingRef={headingRef} />
      <HeroMetadata
        locale={locale}
        kp={kp}
        kpLabel={kpLabel}
        kpDescription={kpDescription}
        metadataRef={metadataRef}
      />
    </header>
  );
};

export default Header;
