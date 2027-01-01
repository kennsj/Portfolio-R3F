import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import ScrollToPlugin from "gsap/ScrollToPlugin";
import ScrollSmoother from "gsap/ScrollSmoother";

gsap.registerPlugin(ScrollToPlugin, ScrollSmoother);

/** Fixed nav height — keeps section headings clear of the bar */
export const SCROLL_NAV_OFFSET_PX = 76;

function scrollWindowToElement(el: HTMLElement, onComplete?: () => void) {
  const smoother = ScrollSmoother.get();
  const pin =
    el.id === "about" ? ScrollTrigger.getById("about-reveal") : undefined;
  // Enter About during its readable hold, including when arriving from a case study.
  const y = pin
    ? pin.start + (pin.end - pin.start) * 0.91
    : Math.max(
        0,
        el.getBoundingClientRect().top +
          (smoother?.scrollTop() ?? window.scrollY) -
          SCROLL_NAV_OFFSET_PX,
      );
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    window.scrollTo(0, y);
    onComplete?.();
    return;
  }

  gsap.to(smoother ?? window, {
    duration: 0.82,
    ease: "power3.out",
    overwrite: "auto",
    ...(smoother ? { scrollTop: y } : { scrollTo: { y, autoKill: false } }),
    onComplete,
  });
}

export function gsapScrollToHashId(id: string, onComplete?: () => void) {
  const clean = id.replace(/^#/, "");
  if (!clean) return;
  const el = document.getElementById(clean);
  if (!el) return;
  scrollWindowToElement(el, onComplete);
}

/**
 * Retries until the target exists (e.g. lazy `Projects` mounting for `#work`).
 */
export function gsapScrollToHashIdWhenReady(
  id: string,
  onDone?: () => void,
  maxAttempts = 72,
) {
  const clean = id.replace(/^#/, "");
  if (!clean) {
    onDone?.();
    return;
  }

  let attempts = 0;
  const tick = () => {
    const el = document.getElementById(clean);
    if (el) {
      scrollWindowToElement(el, onDone);
      return;
    }
    if (++attempts >= maxAttempts) {
      onDone?.();
      return;
    }
    requestAnimationFrame(tick);
  };

  requestAnimationFrame(tick);
}

export function gsapScrollToTop() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    window.scrollTo(0, 0);
    return;
  }
  const smoother = ScrollSmoother.get();
  if (smoother) {
    gsap.to(smoother, {
      duration: 0.72,
      ease: "power3.out",
      scrollTop: 0,
    });
    return;
  }

  gsap.to(window, {
    duration: 0.72,
    ease: "power3.out",
    scrollTo: { y: 0, autoKill: true },
  });
}
