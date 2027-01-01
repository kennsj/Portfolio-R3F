import gsap from "gsap";
import { diagnostics as stats } from "./diagnostics";

const panel = document.createElement("aside");
panel.setAttribute("aria-label", "Performance diagnostics");
panel.style.cssText = `
  position:fixed;right:12px;bottom:12px;z-index:2147483647;padding:12px;
  width:min(335px,95vw);max-height:95vh;overflow:auto;
  font:12px/1.55 ui-monospace,monospace;background:#070c0bf5;color:#c7fada;
  border:1px solid #688578;border-radius:6px;pointer-events:auto;
`;
panel.innerHTML = `
  <strong>Performance · P to hide</strong>
  <pre style="margin:8px 0;font:inherit"></pre>
  <div>Enable effects on reload</div>
  <label><input type="checkbox" name="webgl"> Aurora</label>
  <label><input type="checkbox" name="h1"> H1</label>
  <label><input type="checkbox" name="images"> Images</label>
  <button type="button" style="display:block;margin-top:8px;padding:4px 8px;color:white;background:#264636">Apply & reload</button>
`;
const readings = panel.querySelector("pre")!;
const controls = panel.querySelectorAll("input");
type Flag = keyof typeof stats.disabled;
for (const input of controls)
  input.checked = !stats.disabled[input.name as Flag];

function persist(key: string, value: string) {
  try {
    sessionStorage.setItem(key, value);
    return true;
  } catch {
    panel.querySelector("button")!.textContent = "Session storage unavailable";
    return false;
  }
}
panel.querySelector("button")!.onclick = () => {
  const disabled = Object.fromEntries(
    Array.from(controls, (input) => [input.name, !input.checked]),
  );
  if (persist("portfolio:disabled", JSON.stringify(disabled)))
    location.reload();
};

const samples: number[] = [];
const heroSamples: number[] = [];
const imageSamples: number[] = [];
function percentile(values: number[]) {
  const sorted = values.slice().sort((a, b) => a - b);
  return sorted[Math.ceil(sorted.length * 0.95) - 1]?.toFixed(1) ?? "—";
}
let last = 0,
  refreshed = 0,
  frames = 0,
  long = 0;
function sample() {
  const now = performance.now();
  if (last) {
    const ms = now - last;
    if (ms > 50) long++;
    samples.push(ms);
    if (stats.heroStart && !stats.heroEnd) heroSamples.push(ms);
    if (stats.activeImages) imageSamples.push(ms);
    if (samples.length > 120) samples.shift();
  }
  last = now;
  if (now - refreshed < 500 || !samples.length) return;
  const avg = samples.reduce((sum, value) => sum + value, 0) / samples.length;
  const rate = Math.round((1000 * (stats.frames - frames)) / (now - refreshed));
  frames = stats.frames;
  refreshed = now;
  const h1 = !stats.heroStart
    ? stats.disabled.h1
      ? "off"
      : "idle"
    : stats.heroEnd
      ? Math.round(stats.heroEnd - stats.heroStart) + " ms"
      : "forming";
  const gl = document.querySelector<HTMLCanvasElement>("#canvas canvas");
  readings.textContent = [
    "UI " + Math.round(1000 / avg) + " fps  ·  " + avg.toFixed(1) + " ms avg",
    "p95 " + percentile(samples) + " ms  ·  >50 ms " + long,
    "GSAP ticker + " + (gl ? "R3F " + rate + " fps" : "no R3F"),
    "Browser DPR " +
      devicePixelRatio.toFixed(2) +
      (gl ? "  ·  GL " + (gl.width / innerWidth).toFixed(2) : ""),
    gl
      ? stats.width +
        "×" +
        stats.height +
        "  ·  " +
        stats.calls +
        " calls / " +
        stats.textures +
        " textures"
      : "",
    "H1 " + h1 + "  ·  reveals " + stats.activeImages,
    "p95 ms · H1 " +
      percentile(heroSamples) +
      " · images " +
      percentile(imageSamples),
    "Last image decode " + Math.round(stats.decodeMs) + " ms",
    "Start from navigation (ms)",
    "H1 " +
      (Math.round(stats.heroStart) || "—") +
      "  ·  GL draw " +
      (Math.round(stats.firstDraw) || "—"),
  ]
    .filter(Boolean)
    .join("\n");
}

function sync() {
  gsap.ticker.remove(sample);
  if (!panel.isConnected || document.hidden) return;
  samples.length = last = long = 0;
  heroSamples.length = imageSamples.length = 0;
  refreshed = performance.now();
  frames = stats.frames;
  gsap.ticker.add(sample);
}
function toggle() {
  if (panel.isConnected) panel.remove();
  else document.body.append(panel);
  sync();
  persist("portfolio:panel", panel.isConnected ? "1" : "0");
}
function keydown(event: KeyboardEvent) {
  if (
    event.repeat ||
    event.ctrlKey ||
    event.metaKey ||
    event.altKey ||
    event.key.toLowerCase() !== "p"
  )
    return;
  if (
    event.target instanceof Element &&
    event.target.closest("input, textarea, select, [contenteditable]")
  )
    return;
  toggle();
}
window.addEventListener("keydown", keydown);
document.addEventListener("visibilitychange", sync);
try {
  if (sessionStorage.getItem("portfolio:panel") === "1") toggle();
} catch {
  /* Private storage may be unavailable. */
}
import.meta.hot?.dispose(() => {
  panel.remove();
  gsap.ticker.remove(sample);
  window.removeEventListener("keydown", keydown);
  document.removeEventListener("visibilitychange", sync);
});
