import gsap from "gsap";

export const auroraTextRevealConfig = {
  duration: 2.2,
  origins: 19,
  // Filter distances are in em. Only the light trails are displaced.
  horizontalBlur: 0.04,
  verticalBlur: 0.05,
  displacement: 0.26,
  noiseScale: [2.35, 1.06], // Noise cycles per em.
  lightIntensity: 0.66,
  lightFalloff: 0.84,
  trailLength: 0.25,
  trailWidth: 0.018,
  trailSoftness: 0.64,
  trailVariation: 1.35,
  trailOpacity: 0.45,
  trailContrast: 2.6,
  tintStrength: 0.16,
  // Mask radii are relative to each line's width and height.
  spread: 0.165,
  formationHeight: 0.58,
  focusContrast: 3.5,
  focusStart: 0.25, // Fraction of the reveal.
  randomness: 0.34,
  fluctuationStrength: 0.14,
};

const config = auroraTextRevealConfig;
const lightStops = [
  [0, 1],
  [0.3, 0.87],
  [0.72, 0.2],
  [1, 0],
];
let nextId = 0;

function svgElement<K extends keyof SVGElementTagNameMap>(
  parent: Element,
  tag: K,
  attributes: Record<string, string | number> = {},
) {
  const element = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [key, value] of Object.entries(attributes)) {
    element.setAttribute(key, String(value));
  }
  parent.append(element);
  return element;
}

type Formation = {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  opacity: number;
};

function formationGradient({ cx, cy, rx, ry, opacity }: Formation) {
  const stops = lightStops.map(
    ([offset, alpha]) =>
      `rgba(255,255,255,${opacity * alpha}) ${offset * 100}%`,
  );
  return `radial-gradient(${rx * 100}% ${ry * 100}% at ${cx * 100}% ${cy * 100}%, ${stops.join(",")})`;
}

function addFormation(
  timeline: gsap.core.Timeline,
  mask: SVGMaskElement | null,
  gradient: string,
  index: number,
  count: number,
  line: number,
) {
  // Jitter within broad regions so both lines always have light and dark areas.
  const vary = () => (Math.random() * 2 - 1) * config.randomness;
  // A golden-ratio step keeps neighbouring regions out of sequence.
  const phase = (index * 0.618 + line * 0.22) % 1;
  const start = 0.075 + phase ** 1.6 * 0.3 + vary() * 0.07;
  const growth = 0.43 + vary() * 0.38;
  const intensity = Math.min(1, 0.81 + vary() * 0.55 + line * 0.08);
  const radius = config.spread * (1 + vary());
  const height = config.formationHeight * (1 + vary());
  const center = 0.5 + vary();
  const formation = {
    cx: (index + 0.5 + vary()) / count,
    cy: center,
    rx: radius * 0.32,
    ry: height * 0.4,
    opacity: 0,
  };
  const region = mask
    ? svgElement(mask, "ellipse", { ...formation, fill: `url(#${gradient})` })
    : formation;
  const properties = (values: Partial<Formation>) =>
    mask ? { attr: values } : values;

  timeline.to(
    region,
    {
      ...properties({ rx: radius, ry: height, cy: center + vary() * 0.38 }),
      duration: growth,
    },
    start,
  );
  timeline.to(
    region,
    {
      ...properties({ opacity: intensity }),
      duration: growth * 0.5,
    },
    start,
  );
  if (phase < 0.5) {
    timeline.to(
      region,
      {
        ...properties({ opacity: intensity - config.fluctuationStrength }),
        duration: growth * 0.18,
        yoyo: true,
        repeat: 1,
      },
      start + growth * 0.5,
    );
  }
  return formation;
}

function addLightTrails(
  timeline: gsap.core.Timeline,
  filter: SVGFilterElement,
  em: number,
) {
  const length = em * config.trailLength;
  svgElement(filter, "feGaussianBlur", {
    in: "SourceGraphic",
    stdDeviation: `${em * config.trailWidth} ${length * config.trailSoftness}`,
  });
  svgElement(filter, "feOffset", { dy: -length, result: "rays" });

  const bend = em * config.displacement;
  const reach = length * config.trailVariation;
  const scale = Math.max(bend, reach);
  const distort = !window.matchMedia("(max-width: 760px)").matches && scale > 0;
  if (distort) {
    svgElement(filter, "feTurbulence", {
      type: "fractalNoise",
      baseFrequency: config.noiseScale
        .map((frequency) => frequency / em)
        .join(" "),
      numOctaves: 1,
      result: "noise",
    });
    // Independent channels curve the light sideways and vary its reach.
    const x = bend / scale;
    const y = reach / scale;
    svgElement(filter, "feColorMatrix", {
      values: `${x} 0 0 0 ${(1 - x) / 2}
               0 ${y} 0 0 ${(1 - y) / 2}
               0 0 1 0 0
               0 0 0 0 1`,
      result: "flow",
    });
    const displacement = svgElement(filter, "feDisplacementMap", {
      in: "rays",
      in2: "flow",
      scale,
      xChannelSelector: "R",
      yChannelSelector: "G",
      result: "bent",
    });
    const variation = svgElement(filter, "feComponentTransfer", {
      in: "noise",
      result: "density",
    });
    svgElement(variation, "feFuncA", {
      type: "linear",
      slope: config.trailContrast,
      intercept: (1 - config.trailContrast) / 2,
    });
    svgElement(filter, "feComposite", {
      in: "bent",
      in2: "density",
      operator: "in",
    });
    timeline.to(displacement, { attr: { scale: 0 }, duration: 0.46 }, 0.52);
  }

  const rays = svgElement(filter, "feComponentTransfer", { result: "curtain" });
  const opacity = svgElement(rays, "feFuncA", {
    type: "linear",
    slope: config.trailOpacity * (distort ? 1 : 0.5),
  });
  timeline.to(opacity, { attr: { slope: 0 }, duration: 0.42 }, 0.45);
}

function addDiffusion(
  timeline: gsap.core.Timeline,
  defs: SVGDefsElement,
  id: string,
  em: number,
) {
  const filter = svgElement(defs, "filter", {
    id,
    x: "-8%",
    y: "-65%",
    width: "116%",
    height: "195%",
    "color-interpolation-filters": "sRGB",
  });

  // Two scales of light. Only the taller, fainter layer can bend.
  svgElement(filter, "feGaussianBlur", {
    in: "SourceGraphic",
    stdDeviation: `${em * config.horizontalBlur} ${em * config.verticalBlur}`,
    result: "mist",
  });
  addLightTrails(timeline, filter, em);
  const light = svgElement(filter, "feMerge");
  svgElement(light, "feMergeNode", { in: "curtain" });
  svgElement(light, "feMergeNode", { in: "mist" });
  const tint = svgElement(filter, "feComponentTransfer", { result: "light" });
  svgElement(tint, "feFuncR", {
    type: "linear",
    slope: 1 - config.tintStrength,
  });
  svgElement(tint, "feFuncG", {
    type: "linear",
    slope: 1 + config.tintStrength,
  });
  svgElement(tint, "feFuncB", {
    type: "linear",
    slope: 1 + config.tintStrength * 0.5,
  });
  const alpha = svgElement(tint, "feFuncA", {
    type: "gamma",
    amplitude: config.lightIntensity,
    exponent: config.lightFalloff,
  });
  timeline.to(alpha, { attr: { amplitude: 0 }, duration: 0.54 }, 0.46);

  // Mask opacity drives local focus. Bright cores resolve while their edges
  // are still diffuse. Identity at the end restores the original antialiasing.
  const ink = svgElement(filter, "feComponentTransfer", {
    in: "SourceGraphic",
    result: "ink",
  });
  const focus = svgElement(ink, "feFuncA", {
    type: "gamma",
    amplitude: 0,
    exponent: config.focusContrast,
    offset: 0,
  });
  timeline.to(
    focus,
    { attr: { amplitude: 1 }, duration: 0.4 },
    config.focusStart,
  );
  timeline.to(focus, { attr: { exponent: 1 }, duration: 0.46 }, 0.46);
  const merge = svgElement(filter, "feMerge");
  svgElement(merge, "feMergeNode", { in: "light" });
  svgElement(merge, "feMergeNode", { in: "ink" });
}

export function createAuroraTextReveal(heading: HTMLHeadingElement) {
  const lines = Array.from(
    heading.querySelectorAll<HTMLSpanElement>(":scope > span"),
  );
  if (
    lines.length !== 2 ||
    !window.SVGMaskElement ||
    !window.SVGFEGaussianBlurElement ||
    !CSS.supports("mask-image", "url(#mask)")
  )
    return;

  const id = `aurora-name-${nextId++}`;
  // iOS WebKit can keep the initial transparent SVG mask on an HTML element
  // when only its children change (WebKit 327381). Paint the same ellipses
  // directly into each line's CSS mask so the mask itself changes every frame.
  const useCssMask = CSS.supports("-webkit-touch-callout", "none");
  const maskUpdates: (() => void)[] = [];
  // All positions use fractions of the full reveal, scaled once on completion.
  const timeline = gsap.timeline({ defaults: { ease: "sine.inOut" } });
  const svg = svgElement(heading, "svg", {
    width: 0,
    height: 0,
    "aria-hidden": "true",
    focusable: "false",
  });
  const cleanup = () => {
    timeline.eventCallback("onUpdate", null);
    heading.style.removeProperty("filter");
    lines.forEach((line) => {
      line.style.removeProperty("mask-image");
      line.style.removeProperty("max-width");
    });
    svg.remove();
  };

  try {
    const defs = svgElement(svg, "defs");
    const gradientId = `${id}-light`;
    if (!useCssMask) {
      const gradient = svgElement(defs, "radialGradient", { id: gradientId });
      for (const [offset, opacity] of lightStops) {
        svgElement(gradient, "stop", {
          offset,
          "stop-color": "white",
          "stop-opacity": opacity,
        });
      }
    }
    addDiffusion(
      timeline,
      defs,
      id,
      parseFloat(getComputedStyle(heading).fontSize),
    );
    lines.forEach((line, index) => {
      const maskId = `${id}-line-${index}`;
      const mask = useCssMask
        ? null
        : svgElement(defs, "mask", {
            id: maskId,
            maskContentUnits: "objectBoundingBox",
            "mask-type": "luminance",
          });
      const count = Math.floor((config.origins + index) / 2);
      const formations = Array.from({ length: count }, (_, i) =>
        addFormation(timeline, mask, gradientId, i, count, index),
      );
      // A common floor closes the remaining gaps without a hard mask edge.
      if (mask) {
        const fill = svgElement(mask, "rect", {
          x: -0.1,
          y: -0.1,
          width: 1.2,
          height: 1.2,
          fill: "white",
          opacity: 0,
        });
        timeline.to(fill, { attr: { opacity: 1 }, duration: 0.4 }, 0.56);
        line.style.maskImage = `url(#${maskId})`;
      } else {
        const fill = { opacity: 0 };
        timeline.to(fill, { opacity: 1, duration: 0.4 }, 0.56);
        maskUpdates.push(() => {
          const color = `rgba(255,255,255,${fill.opacity})`;
          const layers = formations.map(formationGradient);
          layers.push(`linear-gradient(${color},${color})`);
          line.style.maskImage = layers.join(",");
        });
      }
      // Include ink extending past the content box in the mask's coordinate space.
      line.style.maxWidth = "none";
    });
    if (useCssMask) {
      const paintMasks = () => maskUpdates.forEach((update) => update());
      paintMasks();
      timeline.eventCallback("onUpdate", paintMasks);
    }
    heading.style.filter = `url(#${id})`;
    timeline.call(cleanup, [], 1);
    timeline.duration(config.duration);
    return { timeline, cleanup };
  } catch {
    timeline.kill();
    cleanup();
  }
}
