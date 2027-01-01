import { Suspense } from "react";
import Header from "./components/Layout/Header/Header";
import Aurora from "./components/Layout/Aurora/Aurora";
import Expertise from "./components/Layout/Expertise/Expertise";
import Projects from "./components/Layout/Project/Projects";
import { useI18n } from "./hooks/useI18n";
import styles from "./styles/Homepage.module.scss";
import HomeAbout from "./components/Layout/HomeAbout/HomeAbout";

export default function HomePage() {
  const { t } = useI18n();

  return (
    <>
      <div
        data-aurora-state
        data-aurora-presence="1"
        data-aurora-color="#9df5bf"
      >
        <Header signalNavIntroAfterHero />
      </div>

      <HomeAbout />

      <Suspense>
        <Projects />
      </Suspense>
      <Suspense>
        <Expertise />
      </Suspense>
      <section
        id="signal"
        className={styles["aurora"]}
        data-aurora-state
        data-aurora-presence="1"
        aria-label={t.auroraTitleLineOne}
      >
        <Aurora />
      </section>
    </>
  );
}
