import { useId, useRef, useLayoutEffect, useState } from "react";
import type { FeaturedProject } from "../project-data";
import styles from "./formation-image.module.css";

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

type Props = { project: FeaturedProject; index: number; alt: string };

export function FormationImage({ project, index, alt }: Props) {
	const image = useRef<HTMLImageElement>(null);
	const [source, setSource] = useState<string | null>(null);
	const [progress, setProgress] = useState(0);
	const id = "formation-" + useId().replace(/:/g, "");
	const url = (suffix: string) => "url(#" + id + "-" + suffix + ")";
	const height = (960 * project.height) / project.width;
	const resolve = smooth(progress, 0.22, 1);
	useLayoutEffect(() => {
		const node = image.current!;
		const reduced = matchMedia("(prefers-reduced-motion: reduce)");
		if (reduced.matches || !window.IntersectionObserver) {
			setProgress(1);
			return;
		}
		let frame = 0;
		let stopped = false;
		function finish() {
			stopped = true;
			observer.disconnect();
			cancelAnimationFrame(frame);
			setProgress(1);
		}
		const observer = new IntersectionObserver(
			async ([entry]) => {
				if (stopped || entry.intersectionRatio < 0.18) return;
				observer.disconnect();
				try {
					await node.decode();
				} catch {
					finish();
					return;
				}
				if (stopped) return;
				setSource(node.currentSrc || node.src);
				const start = performance.now();
				function tick(now: number) {
					const t = Math.max(0, (now - start) / 1400);
					if (t >= 1) {
						finish();
						return;
					}
					// Advance the first wisps, keep the main formation linear, then compress the tail.
					setProgress(
						t * 0.88 +
							0.035 * Math.sin(Math.PI * Math.min(t / 0.32, 1)) +
							0.12 * smooth(t, 0.68, 1),
					);
					frame = requestAnimationFrame(tick);
				}
				frame = requestAnimationFrame(tick);
			},
			{ threshold: 0.18 },
		);
		observer.observe(node);
		reduced.addEventListener("change", finish);
		return () => {
			stopped = true;
			observer.disconnect();
			cancelAnimationFrame(frame);
			reduced.removeEventListener("change", finish);
		};
	}, []);
	return (
		<span
			className={styles["formation"]}
			data-pending={progress < 1 || undefined}
		>
			<img
				src={`${project.imageBase}-1920.webp`}
				srcSet={`${project.imageBase}-960.webp 960w, ${project.imageBase}-1920.webp 1920w`}
				sizes={
					index === 0
						? "(max-width: 768px) 128vw, min(92vw, 1328px)"
						: "(max-width: 768px) 128vw, min(46vw, 664px)"
				}
				width={project.width}
				height={project.height}
				loading="lazy"
				decoding="async"
				alt={alt}
				ref={image}
				onError={() => setProgress(1)}
			/>
			{source && progress < 1 && (
				<svg
					aria-hidden="true"
					viewBox={`0 0 960 ${height}`}
					preserveAspectRatio="xMidYMid slice"
				>
					<defs>
						<radialGradient id={id + "-spot"}>
							<stop stopColor="white" />
							<stop
								offset={0.57 - 0.24 * diffusion}
								stopColor="white"
								stopOpacity=".87"
							/>
							<stop offset="1" stopColor="white" stopOpacity="0" />
						</radialGradient>
						<filter
							id={id + "-bend"}
							filterUnits="userSpaceOnUse"
							x="-48"
							y="-48"
							width="1056"
							height={height + 96}
							colorInterpolationFilters="sRGB"
						>
							<feTurbulence
								type="fractalNoise"
								baseFrequency={`${noise * 0.009} ${noise * 0.003}`}
								numOctaves="2"
								seed={4 + index}
								result="flow"
							/>
							<feDisplacementMap
								in="SourceGraphic"
								in2="flow"
								xChannelSelector="R"
								yChannelSelector="G"
								scale={displacement * 50.4 * (1 - resolve)}
							/>

							<feGaussianBlur
								stdDeviation={`${1.5 * diffusion * (1 - resolve)} ${13 * diffusion * (1 - resolve)}`}
								edgeMode="duplicate"
							/>
						</filter>
						<mask
							id={id + "-mask"}
							maskUnits="userSpaceOnUse"
							x="0"
							y="0"
							width="960"
							height={height}
						>
							<filter
								id={id + "-folds"}
								filterUnits="userSpaceOnUse"
								x="-32"
								y="-32"
								width="1024"
								height={height + 64}
								colorInterpolationFilters="sRGB"
							>
								<feTurbulence
									type="fractalNoise"
									baseFrequency={`${noise * 0.006} ${noise * 0.004}`}
									numOctaves="2"
									seed={9 + index * 7}
									result="folds"
								/>
								<feDisplacementMap
									in="SourceGraphic"
									in2="folds"
									scale={106}
									xChannelSelector="R"
									yChannelSelector="G"
								/>
							</filter>
							<g filter={`url(#${id}-folds)`}>
								{regions.map(([x, y, width, drift], i) => {
									// The hero's golden-ratio phase separates neighbouring starts.
									const phase = (i * 0.618 + 0.37 + index * 0.23) % 1;
									const start = 0.28 * phase ** 1.6;
									const growth = smooth(
										progress,
										start,
										start + 0.52 + phase * 0.19,
									);
									return (
										<ellipse
											key={i}
											cx={960 * x + drift * growth}
											cy={height * y}
											rx={(35 + growth * 178) * width * spread}
											ry={height * (0.22 + growth * (0.69 + phase * 0.25))}
											opacity={smooth(
												progress,
												start,
												start + 0.26 + phase * 0.13,
											)}
											fill={`url(#${id}-spot)`}
										/>
									);
								})}
							</g>
							<rect
								width="960"
								height={height}
								fill="white"
								opacity={smooth(progress, 0.48, 1)}
							/>
						</mask>
					</defs>
					<g mask={url("mask")}>
						<image
							href={source}
							width="960"
							height={height}
							preserveAspectRatio="none"
							filter={url("bend")}
						/>
						<image
							href={source}
							width="960"
							height={height}
							preserveAspectRatio="none"
							mask={url("mask")}
						/>
					</g>
				</svg>
			)}
		</span>
	);
}
