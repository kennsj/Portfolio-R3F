import { useEffect, useState } from "react";
import type { AppLocale } from "../../../hooks/useI18n";
import { usePageTransition } from "../../../hooks/usePageTransition";
import styles from "./Header.module.scss";

function LocalTime() {
  const [localTime, setLocalTime] = useState("--:--:--");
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

  return <time>{localTime}</time>;
}

type HeroMetadataProps = {
  locale: AppLocale;
  kp: number;
  kpLabel: string;
  kpDescription: string;
  metadataRef: React.RefObject<HTMLDivElement | null>;
};

const HeroMetadata = ({
  locale,
  kp,
  kpLabel,
  kpDescription,
  metadataRef,
}: HeroMetadataProps) => {
  const location =
    locale === "nb"
      ? "Bodø, Norge — 67° N 14° E"
      : "Bodø, Norway — 67° N 14° E";
  const { transitionTo } = usePageTransition();
  return (
    <div ref={metadataRef} className={styles["metadata-rail"]}>
      <span className={styles["metadata-line"]} aria-hidden="true" />

      <div className={styles["metadata-item"]} data-metadata-item>
        {location}
      </div>

      <div
        className={`${styles["metadata-item"]} ${styles["clock"]}`}
        data-metadata-item
        aria-live="off"
      >
        <LocalTime />
      </div>

      <div
        className={`${styles["metadata-item"]} ${styles["kp-metric"]}`}
        data-metadata-item
      >
        <a
          href="#signal"
          className={styles["kp-trigger"]}
          aria-describedby="hero-kp-explainer"
          onClick={(event) => {
            if (
              event.ctrlKey ||
              event.metaKey ||
              event.altKey ||
              event.shiftKey
            )
              return;
            event.preventDefault();
            transitionTo("/#signal");
          }}
        >
          <i aria-hidden="true" /> KP {kp.toFixed(1)}{" "}
          <span aria-hidden="true">↗</span>
        </a>
        <span
          id="hero-kp-explainer"
          role="tooltip"
          className={styles["kp-tooltip"]}
        >
          <strong>{kpLabel}</strong>
          {kpDescription}
        </span>
      </div>
    </div>
  );
};

export default HeroMetadata;
