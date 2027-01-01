import { useState } from "react";
import { useI18n } from "../../../hooks/useI18n";
import styles from "./Expertise.module.scss";
import HeadingAnimation from "../../UI/HeadingAnimation/HeadingAnimation";
import ExpertiseItem from "./expertise-item";

const Expertise = () => {
  const { locale, t } = useI18n();
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  return (
    <section
      className={styles["section"]}
      id="expertise"
      aria-label={t.expertiseEyebrow}
      data-aurora-state
      data-aurora-presence="0.2"
      data-aurora-color="#7ba7d6"
    >
      <div className={styles["lead"]}>
        <span className="section-label">
          02 - {locale === "nb" ? "Ekspertise" : "Expertise"}
        </span>
        <HeadingAnimation level={2} key={locale}>
          {t.expertiseTitleLineOne}
          <br />
          <span>{t.expertiseTitleLineTwo}</span>
        </HeadingAnimation>
      </div>

      <ol
        className={styles["disciplines"]}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) {
            setActiveIndex(null);
          }
        }}
      >
        {t.expertiseModes.map((mode, index) => (
          <ExpertiseItem
            key={mode.title}
            index={index}
            title={mode.title}
            description={mode.description}
            isActive={activeIndex === index}
            onActivate={() =>
              setActiveIndex(activeIndex === index ? null : index)
            }
          />
        ))}
      </ol>
    </section>
  );
};

export default Expertise;
