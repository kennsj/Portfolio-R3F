import { blur, noiseField, radialMask, surface } from "../../formation";
import { diagnostics } from "../../../../performance/diagnostics";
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
  index: number,
  count: number,
  line: number,
  random: () => number,
) {
  // Jitter within broad regions so both lines always have light and dark areas.
  const vary = () => (random() * 2 - 1) * config.randomness;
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
  timeline.to(
    formation,
    {
      rx: radius,
      ry: height,
      cy: center + vary() * 0.38,
      duration: growth,
    },
    start,
  );
  timeline.to(
    formation,
    {
      opacity: intensity,
      duration: growth * 0.5,
    },
    start,
  );
  if (phase < 0.5) {
    timeline.to(
      formation,
      {
        opacity: intensity - config.fluctuationStrength,
        duration: growth * 0.18,
        yoyo: true,
        repeat: 1,
      },
      start + growth * 0.5,
    );
  }
  return formation;
}

// Keep the sharp ink in the DOM. Only the two diffuse layers need pixels.
// Sampling in em keeps the optical radii constant across Retina densities.
function createLight(heading: HTMLElement, lines: HTMLElement[], em: number) {
  const unit = 40;
  const scale = unit / em;
  const rect = heading.getBoundingClientRect();
  const width = Math.ceil(rect.width * scale * 1.16);
  const height = Math.ceil(rect.height * scale * 1.95);
  const output = surface(width, height);
  const source = surface(width, height, true);
  const { canvas } = output;
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText =
    "position:absolute;pointer-events:none;left:-8%;top:-65%;width:116%;height:195%;z-index:-1";
  const boxes = lines.map((line, i) => {
    const box = line.getBoundingClientRect();
    const style = getComputedStyle(line);
    const x = (box.left - rect.left + rect.width * 0.08) * scale;
    const y = (box.top - rect.top + rect.height * 0.65) * scale;
    const text = line.textContent!.toUpperCase();
    source.font = style.fontWeight + " " + unit + "px " + style.fontFamily;
    const metrics = source.measureText(text);
    const ascent = metrics.fontBoundingBoxAscent ?? unit * 0.95;
    const descent = metrics.fontBoundingBoxDescent ?? unit * 0.25;
    const baseline = y + (box.height * scale + ascent - descent) / 2;
    if (i === 0) source.fillText(text, x, baseline);
    else {
      source.lineWidth = parseFloat(style.webkitTextStrokeWidth) * scale;
      source.strokeText(text, x, baseline);
    }
    return { x, y, w: box.width * scale, h: box.height * scale };
  });
  const glyphs = source.getImageData(0, 0, width, height).data;
  const frame = output.createImageData(width, height);
  const alpha = new Uint8ClampedArray(width * height);
  const temp = alpha.slice(),
    rays = alpha.slice(),
    mist = alpha.slice();
  const distort = !matchMedia("(max-width: 760px)").matches;
  const field = (seed: number) =>
    !distort
      ? null
      : noiseField(
          width,
          height,
          (config.noiseScale[0] * width) / unit,
          (config.noiseScale[1] * height) / unit,
          seed,
        );
  const flowX = field(1),
    flowY = field(2),
    density = field(3);
  const tint = config.tintStrength;
  const color = getComputedStyle(lines[0])
    .color.match(/[\d.]+/g)!
    .map(Number);
  for (let i = 0; i < alpha.length; i++) {
    frame.data[i * 4] = color[0] * (1 - tint);
    frame.data[i * 4 + 1] = color[1] * (1 + tint);
    frame.data[i * 4 + 2] = color[2] * (1 + tint * 0.5);
  }
  const mask = radialMask(width, height, lightStops);
  const length = Math.round(unit * config.trailLength);
  const curve = new Uint8ClampedArray(256);
  for (let i = 0; i < 256; i++)
    curve[i] = 255 * (i / 255) ** config.lightFalloff;
  const diffuse = (dest: Uint8ClampedArray, x: number, y: number) => {
    for (let pass = 0; pass < 3; pass++) {
      blur(pass ? dest : alpha, temp, width, height, Math.round(x), false);
      blur(temp, dest, height, width, Math.round(y), true);
    }
  };
  heading.append(canvas);

  return (
    groups: Formation[][],
    floor: number,
    intensity: number,
    trail: number,
    bend: number,
  ) => {
    mask.alpha.fill(0);
    for (let i = 0; i < groups.length; i++) {
      const { x, y, w, h } = boxes[i];
      for (const f of groups[i]) {
        if (!f.opacity) continue;
        mask.spot(x + f.cx * w, y + f.cy * h, f.rx * w, f.ry * h, f.opacity);
      }
    }
    for (let i = 0; i < alpha.length; i++) {
      alpha[i] =
        glyphs[i * 4 + 3] * (floor + ((1 - floor) * mask.alpha[i]) / 255);
    }
    diffuse(mist, unit * config.horizontalBlur, unit * config.verticalBlur);
    if (trail)
      diffuse(rays, unit * config.trailWidth, length * config.trailSoftness);
    for (let i = 0; i < alpha.length; i++) {
      let a = mist[i];
      if (trail) {
        const j = !distort
          ? i + width * length
          : i +
            Math.round(flowX[i] * bend * unit * config.displacement) +
            width *
              Math.round(
                length * (1 + flowY[i] * bend * config.trailVariation),
              );
        const strength = !distort
          ? 0.5
          : Math.min(1, Math.max(0, 0.5 + density[i] * config.trailContrast));
        if (j >= 0 && j < rays.length)
          a += (1 - a / 255) * rays[j] * trail * strength;
      }
      frame.data[i * 4 + 3] = intensity * curve[Math.round(a)];
    }
    output.putImageData(frame, 0, 0);
  };
}

export function createAuroraTextReveal(
  heading: HTMLHeadingElement,
  options: { random?: () => number; manual?: boolean } = {},
) {
  const lines = Array.from(
    heading.querySelectorAll<HTMLSpanElement>(":scope > span"),
  );
  if (
    lines.length !== 2 ||
    !window.SVGMaskElement ||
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
  let disposed = false;
  let observer: IntersectionObserver | undefined;
  const cleanup = () => {
    if (disposed) return;
    disposed = true;
    if (import.meta.env.DEV) diagnostics.heroEnd = performance.now();
    heading.querySelector("canvas")?.remove();
    heading.removeAttribute("data-forming");
    timeline.eventCallback("onUpdate", null);
    observer?.disconnect();
    lines.forEach((line) => {
      line.style.removeProperty("opacity");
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
    const groups: Formation[][] = [];
    const light = {
      floor: 0,
      focus: 0,
      contrast: config.focusContrast,
      intensity: config.lightIntensity,
      trail: config.trailOpacity,
      bend: 1,
    };
    timeline.to(light, { floor: 1, duration: 0.4 }, 0.56);
    timeline.to(light, { focus: 1, duration: 0.4 }, config.focusStart);
    timeline.to(light, { contrast: 1, duration: 0.46 }, 0.46);
    timeline.to(light, { intensity: 0, duration: 0.54 }, 0.46);
    timeline.to(light, { trail: 0, duration: 0.42 }, 0.45);
    timeline.to(light, { bend: 0, duration: 0.46 }, 0.52);
    heading.setAttribute("data-forming", "");
    if (import.meta.env.DEV) {
      diagnostics.heroStart = performance.now();
      diagnostics.heroEnd = 0;
    }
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
        addFormation(timeline, i, count, index, options.random ?? Math.random),
      );
      groups.push(formations);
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
        const spots = formations.map(({ cx }) =>
          svgElement(mask, "ellipse", { cx, fill: "url(#" + gradientId + ")" }),
        );
        maskUpdates.push(() => {
          fill.setAttribute("opacity", String(light.floor));
          spots.forEach((spot, i) => {
            const f = formations[i];
            spot.setAttribute("cy", String(f.cy));
            spot.setAttribute("rx", String(f.rx));
            spot.setAttribute("ry", String(f.ry));
            spot.setAttribute("opacity", String(f.opacity ** light.contrast));
          });
        });
        line.style.maskImage = `url(#${maskId})`;
      } else {
        maskUpdates.push(() => {
          const color = `rgba(255,255,255,${light.floor})`;
          const layers = formations.map((f) =>
            formationGradient({ ...f, opacity: f.opacity ** light.contrast }),
          );
          layers.push(`linear-gradient(${color},${color})`);
          line.style.maskImage = layers.join(",");
        });
      }
      // Include ink extending past the content box in the mask's coordinate space.
      line.style.maxWidth = "none";
    });
    const paintLight = createLight(
      heading,
      lines,
      parseFloat(getComputedStyle(heading).fontSize),
    );
    const paint = () => {
      if (disposed) return;
      if (light.focus > 0) maskUpdates.forEach((update) => update());
      for (const line of lines) line.style.opacity = String(light.focus);
      paintLight(groups, light.floor, light.intensity, light.trail, light.bend);
    };
    if (!options.manual && window.IntersectionObserver) {
      observer = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) cleanup();
      });
      observer.observe(heading);
    }
    for (const line of lines) line.style.opacity = "0";
    timeline.eventCallback("onUpdate", paint);
    if (options.manual) timeline.pause();
    else timeline.call(cleanup, [], 1);
    timeline.duration(config.duration);
    return { timeline, cleanup };
  } catch {
    timeline.kill();
    cleanup();
  }
}
