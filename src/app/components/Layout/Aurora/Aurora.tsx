import type { CSSProperties } from "react";
import styles from "./Aurora.module.scss";
import { useKpIndex, getKpColor, getKpLabel } from "../../../hooks/useKpIndex";
import { useAuroraSectionState } from "../../../hooks/useAuroraSectionState";
import { useManualKp } from "../../../hooks/KpContext";
import { useI18n } from "../../../hooks/useI18n";
import HeadingAnimation from "../../UI/HeadingAnimation/HeadingAnimation";

const Aurora = () => {
  const { data, isLoading } = useKpIndex();
  const { manualKp, setManualKp } = useManualKp();
  const { locale, t } = useI18n();

  const liveKp = data?.entries.length ? data.latest : undefined;
  const reading = manualKp ?? liveKp;
  const displayKp = reading ?? 0;
  const signalColor = getKpColor(displayKp);
  useAuroraSectionState(signalColor);
  const signalStyle = {
    "--range-progress": `${(displayKp / 9) * 100}%`,
    "--kp-color": signalColor,
  } as CSSProperties;
  const { label, visible } = getKpLabel(displayKp, locale);
  return (
    <div
      className={styles["aurora-wrapper"]}
      style={signalStyle}
      data-aurora-ready="true"
    >
      <div className={styles["intro"]}>
        <span className="section-label">03 - {t.auroraEyebrow}</span>
        <div>
          <HeadingAnimation level={2} key={locale}>
            <span>{t.auroraTitleLineOne}</span>
            <em>{t.auroraTitleLineTwo}</em>
          </HeadingAnimation>
          <p>{t.auroraExplanation}</p>
        </div>
      </div>
      <div className={styles["instrument"]}>
        <div className={styles["signal"]}>
          <div className={styles["location"]}>
            {t.auroraLocationCity}
            <span>{t.auroraLocationRegion} - 67° N 14° E</span>
          </div>
          <div className={styles["kp"]}>
            <span>{t.auroraKpIndex}</span>
            <strong aria-busy={isLoading && manualKp === null}>
              {reading === undefined ? "—" : displayKp.toFixed(1)}
            </strong>
            {reading !== undefined && (
              <small>
                <i aria-hidden="true" />
                {label}
                {visible ? ` / ${t.auroraVisibleTonight}` : ""}
              </small>
            )}
          </div>
        </div>
        <div className={styles["index"]}>
          <div className={styles["scale"]}>
            <span>00 / {t.auroraCalm}</span>
            <span>09 / {t.auroraActive}</span>
          </div>
          <input
            type="range"
            min={0}
            max={9}
            step={0.1}
            value={displayKp}
            onChange={(e) => {
              const next = Number(e.target.value);
              setManualKp(Number.isFinite(next) ? next : 0);
            }}
            aria-label={t.auroraSliderLabel}
            aria-valuetext={
              reading === undefined
                ? "—"
                : `KP ${displayKp.toFixed(1)}, ${label}`
            }
          />
          <div className={styles["index-meta"]}>
            <p>{t.auroraDisclaimer}</p>
            {manualKp !== null && (
              <button
                onClick={() => setManualKp(null)}
                aria-label={t.auroraResetAria}
              >
                {t.auroraReset}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Aurora;
