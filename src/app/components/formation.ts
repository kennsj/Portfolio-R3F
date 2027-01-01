// Small CPU surfaces for the soft light and refracted edges only. The ink and
// resolved photographs keep their native resolution.
export function surface(width: number, height: number, read = false) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: read });
  if (!context) throw new Error("Canvas 2D unavailable");
  return context;
}

// Stationary gradient noise, like feTurbulence/fractalNoise. Sample once per
// reveal. Frequencies are cycles across the full surface, in each direction.
export function noiseField(
  width: number,
  height: number,
  fx: number,
  fy: number,
  seed: number,
  octaves = 1,
) {
  const field = new Float32Array(width * height);
  for (let octave = 0; octave < octaves; octave++, fx *= 2, fy *= 2) {
    const stride = Math.ceil(fx) + 1;
    const size = stride * (Math.ceil(fy) + 1);
    const gx = new Float32Array(size);
    const gy = new Float32Array(size);
    for (let i = 0; i < size; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const angle = seed * ((2 * Math.PI) / 4294967296);
      gx[i] = Math.cos(angle);
      gy[i] = Math.sin(angle);
    }
    const gain = 0.5 ** (octave + 1);
    for (let y = 0; y < height; y++) {
      const v = (y * fy) / height;
      const dy = v % 1;
      const sy = dy * dy * (3 - 2 * dy);
      for (let x = 0; x < width; x++) {
        const u = (x * fx) / width;
        const dx = u % 1;
        const sx = dx * dx * (3 - 2 * dx);
        const i = Math.floor(v) * stride + Math.floor(u);
        const j = i + stride;
        const a = gx[i] * dx + gy[i] * dy;
        const b = gx[i + 1] * (dx - 1) + gy[i + 1] * dy;
        const c = gx[j] * dx + gy[j] * (dy - 1);
        const d = gx[j + 1] * (dx - 1) + gy[j + 1] * (dy - 1);
        field[y * width + x] +=
          gain * ((a + sx * (b - a)) * (1 - sy) + (c + sx * (d - c)) * sy);
      }
    }
  }
  return field;
}

// Sliding box blur. Repeated passes approximate a Gaussian at constant cost
// per pixel, even for tall vertical light trails.
export function blur(
  source: Uint8ClampedArray,
  output: Uint8ClampedArray,
  length: number,
  lines: number,
  radius: number,
  vertical: boolean,
) {
  const step = vertical ? lines : 1;
  const span = 2 * radius + 1;
  for (let line = 0; line < lines; line++) {
    let index = vertical ? line : line * length;
    let sum = source[index] * radius;
    for (let j = 0; j <= radius; j++) sum += source[index + j * step];
    for (let i = 0; i < length; i++, index += step) {
      output[index] = sum / span;
      sum +=
        source[index + Math.min(radius + 1, length - i - 1) * step] -
        source[index - Math.min(radius, i) * step];
    }
  }
}

// Rasterise the same radial stops into a reusable alpha plane. A squared-
// distance lookup avoids per-frame canvas readback and per-pixel square roots.
export function radialMask(width: number, height: number, stops: number[][]) {
  const alpha = new Uint8ClampedArray(width * height);
  const ramp = new Float32Array(1025);
  let next = 1;
  for (let i = 0; i < ramp.length; i++) {
    const distance = Math.sqrt(i / 1024);
    while (distance > stops[next][0]) next++;
    const [a, start] = stops[next - 1];
    const [b, end] = stops[next];
    ramp[i] = start + ((end - start) * (distance - a)) / (b - a);
  }
  function spot(
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    opacity: number,
  ) {
    if (opacity <= 0) return;
    const x0 = Math.max(0, Math.floor(cx - rx));
    const x1 = Math.min(width, Math.ceil(cx + rx));
    const y1 = Math.min(height, Math.ceil(cy + ry));
    for (let y = Math.max(0, Math.floor(cy - ry)); y < y1; y++) {
      const dy = (y + 0.5 - cy) / ry;
      const v = dy * dy;
      for (let x = x0; x < x1; x++) {
        const dx = (x + 0.5 - cx) / rx;
        const distance = v + dx * dx;
        if (distance >= 1) continue;
        const i = y * width + x;
        alpha[i] +=
          (255 - alpha[i]) * opacity * ramp[Math.round(distance * 1024)];
      }
    }
  }
  return { alpha, spot };
}
