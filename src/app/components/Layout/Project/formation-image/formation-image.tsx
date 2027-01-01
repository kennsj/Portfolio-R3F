import { useRef, useLayoutEffect } from "react";
import gsap from "gsap";
import type { FeaturedProject } from "../project-data";
import { diagnostics } from "../../../../../performance/diagnostics";
import { createRefraction } from "./refraction";
import styles from "./formation-image.module.css";

type Props = { project: FeaturedProject; index: number; alt: string };

export function FormationImage({ project, index, alt }: Props) {
	const image = useRef<HTMLImageElement>(null);
	useLayoutEffect(() => {
		const node = image.current!;
		const wrapper = node.parentElement!;
		const reduced = matchMedia("(prefers-reduced-motion: reduce)");
		if (
			reduced.matches ||
			!window.IntersectionObserver ||
			(import.meta.env.DEV && diagnostics.disabled.images)
		) {
			wrapper.removeAttribute("data-pending");
			return;
		}

		let stopped = false;
		let started = false;
		let effect: ReturnType<typeof createRefraction> | undefined;
		let start = 0;
		function tick() {
			const progress = (performance.now() - start) / 1400;
			if (progress >= 1) finish();
			else effect?.paint(progress);
		}
		function finish() {
			stopped = true;
			observer.disconnect();
			reduced.removeEventListener("change", finish);
			node.removeEventListener("error", finish);
			gsap.ticker.remove(tick);
			wrapper.removeAttribute("data-pending");
			if (import.meta.env.DEV && effect) diagnostics.activeImages--;
			effect?.canvas.remove();
			effect = undefined;
		}
		async function begin() {
			started = true;
			try {
				const decodeStart = performance.now();
				await node.decode();
				if (stopped) return;
				if (import.meta.env.DEV)
					diagnostics.decodeMs = performance.now() - decodeStart;
				effect = createRefraction(node, index, project.height / project.width);
				if (import.meta.env.DEV) diagnostics.activeImages++;
				wrapper.append(effect.canvas);
				start = performance.now();
				gsap.ticker.add(tick);
			} catch {
				finish();
			}
		}
		const observer = new IntersectionObserver(
			(entries) => {
				for (const entry of entries) {
					if (stopped) return;
					if (started && !entry.isIntersecting) finish();
					else if (!started && entry.intersectionRatio >= 0.18) void begin();
				}
			},
			{ threshold: [0, 0.18] },
		);
		wrapper.setAttribute("data-pending", "");
		observer.observe(node);
		node.addEventListener("error", finish);
		reduced.addEventListener("change", finish);
		return finish;
	}, [project, index]);

	return (
		<span className={styles["formation"]}>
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
			/>
		</span>
	);
}
