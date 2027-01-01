import { blur, noiseField, radialMask, surface } from "../../../formation";

const noise = 2,
	spread = 0.95,
	diffusion = 1.4,
	displacement = 2;
// Each tuple gives the centre, relative width and signed sideways drift.
const regions = [
	[0.08, 0.69, 0.84, 28],
	[0.18, 0.24, 1.14, -19],
	[0.29, 0.48, 0.91, 34],
	[0.39, 0.81, 1.13, -27],
	[0.46, 0.26, 0.76, 21],
	[0.59, 0.58, 1.22, -32],
	[0.69, 0.19, 0.84, -18],
	[0.76, 0.78, 1.02, 24],
	[0.88, 0.4, 1.19, -33],
	[0.98, 0.64, 0.88, 17],
];

function smooth(value: number, start: number, end: number) {
	const t = Math.min(1, Math.max(0, (value - start) / (end - start)));
	return t * t * (3 - 2 * t);
}

// The original SVG drew a refracted photo, then sharp ink through the mask,
// then applied the same mask to that group. Preserve that order, but compute
// the two stationary, two-octave flow fields just once at optical resolution.
export function createRefraction(
	image: HTMLImageElement,
	index: number,
	aspect: number,
	intensity = 1,
) {
	const width = 320;
	const height = Math.round(width * aspect);
	const size = width * height;
	const scale = width / 960;
	// naturalWidth is density corrected for srcset. Use the selected source
	// resolution to avoid a jump in sharpness when the temporary layer leaves.
	const pixelsWide = image.currentSrc.endsWith("-960.webp") ? 960 : 1920;
	const output = surface(pixelsWide, Math.round(pixelsWide * aspect));
	const { canvas } = output;
	canvas.setAttribute("aria-hidden", "true");
	const mask = surface(width, height);
	const folded = mask.createImageData(width, height);
	const flowX = noiseField(
		width,
		height,
		noise * 0.009 * 960,
		noise * 0.003 * 960 * aspect,
		4 + index,
		2,
	);
	const flowY = noiseField(
		width,
		height,
		noise * 0.009 * 960,
		noise * 0.003 * 960 * aspect,
		104 + index,
		2,
	);
	const foldX = noiseField(
		width,
		height,
		noise * 0.006 * 960,
		noise * 0.004 * 960 * aspect,
		9 + index * 7,
		2,
	);
	const foldY = noiseField(
		width,
		height,
		noise * 0.006 * 960,
		noise * 0.004 * 960 * aspect,
		109 + index * 7,
		2,
	);
	const folds = new Int32Array(size);
	const sample = (i: number, x: number, y: number) =>
		Math.min(height - 1, Math.max(0, Math.floor(i / width) + Math.round(y))) *
			width +
		Math.min(width - 1, Math.max(0, (i % width) + Math.round(x)));
	for (let i = 0; i < size; i++)
		folds[i] = sample(i, foldX[i] * 106 * scale, foldY[i] * 106 * scale);

	const spots = radialMask(width, height, [
		[0, 1],
		[0.57 - 0.24 * diffusion, 0.87],
		[1, 0],
	]);
	const phases = regions.map((_, i) => (i * 0.618 + 0.37 + index * 0.23) % 1);
	const bent = surface(width, height, true);
	bent.drawImage(image, 0, 0, width, height);
	const source = bent.getImageData(0, 0, width, height);
	const frame = bent.createImageData(width, height);
	const pixels = new Uint32Array(frame.data.buffer);
	const photo = new Uint32Array(source.data.buffer);
	const channel = new Uint8ClampedArray(size);
	const scratch = new Uint8ClampedArray(size);

	function paint(t: number) {
		const progress =
			t * 0.88 +
			0.035 * Math.sin(Math.PI * Math.min(t / 0.32, 1)) +
			0.12 * smooth(t, 0.68, 1);
		const remaining = intensity * (1 - smooth(progress, 0.22, 1));
		const floor = smooth(progress, 0.48, 1);
		spots.alpha.fill(0);
		regions.forEach(([x, y, w, drift], i) => {
			const phase = phases[i];
			const start = 0.28 * phase ** 1.6;
			const growth = smooth(progress, start, start + 0.52 + phase * 0.19);
			const rx = (35 + growth * 178) * w * spread * scale;
			const ry = height * (0.22 + growth * (0.69 + phase * 0.25));
			const opacity = smooth(progress, start, start + 0.26 + phase * 0.13);
			spots.spot(
				width * x + drift * growth * scale,
				height * y,
				rx,
				ry,
				opacity,
			);
		});
		const bend = displacement * 50.4 * remaining * scale;
		for (let i = 0; i < size; i++) {
			folded.data[i * 4 + 3] =
				floor * 255 + (1 - floor) * spots.alpha[folds[i]];
			pixels[i] = photo[sample(i, flowX[i] * bend, flowY[i] * bend)];
		}
		mask.putImageData(folded, 0, 0);

		const rx = Math.round(1.5 * diffusion * scale * remaining);
		const ry = Math.round(13 * diffusion * scale * remaining);
		if (ry) {
			for (let c = 0; c < 3; c++) {
				for (let i = 0; i < size; i++) channel[i] = frame.data[4 * i + c];
				for (let pass = 0; pass < 3; pass++) {
					blur(channel, scratch, width, height, rx, false);
					blur(scratch, channel, height, width, ry, true);
				}
				for (let i = 0; i < size; i++) frame.data[4 * i + c] = channel[i];
			}
		}
		bent.putImageData(frame, 0, 0);
		output.globalCompositeOperation = "copy";
		output.drawImage(image, 0, 0, canvas.width, canvas.height);
		output.globalCompositeOperation = "destination-in";
		output.drawImage(mask.canvas, 0, 0, canvas.width, canvas.height);
		output.globalCompositeOperation = "destination-over";
		output.drawImage(bent.canvas, 0, 0, canvas.width, canvas.height);
		output.globalCompositeOperation = "destination-in";
		output.drawImage(mask.canvas, 0, 0, canvas.width, canvas.height);
	}
	return { canvas, paint };
}
