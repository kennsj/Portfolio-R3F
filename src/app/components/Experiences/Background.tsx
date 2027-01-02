import { useEffect, useRef, useState } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import gsap from "gsap";
import { diagnostics } from "../../../performance/diagnostics";
import { workTransition } from "./workTransitionStore";
import Experience from "./Experience";
import LightSource from "./LightSource";
import { setScrollSpeedMultiplier } from "./lightStore";

// The composer allocates full drawing-buffer-sized half-float targets.
// Bound both dimensions together, including large external displays.
function backgroundDpr() {
	return Math.min(
		window.devicePixelRatio,
		1,
		Math.sqrt(1_500_000 / (innerWidth * innerHeight)),
	);
}

function AuroraClock({ onReady }: { onReady: () => void }) {
	const advance = useThree((state) => state.advance);
	const gl = useThree((state) => state.gl);
	const clock = useThree((state) => state.clock);

	useEffect(() => {
		let last = 0;
		let next = 0;
		let ready = false;
		if (import.meta.env.DEV) gl.info.autoReset = false;
		const render = (time: number) => {
			if (time + 0.002 < next) return;
			// R3F's manual clock expects seconds. Preserve elapsed animation
			// time at 30 Hz, without replaying time spent in a hidden tab.
			const delta = last ? Math.min(time - last, 0.1) : 1 / 30;
			last = time;
			next = Math.max(next + 1 / 30, time + 1 / 60);
			if (import.meta.env.DEV) gl.info.reset();
			advance(clock.elapsedTime + delta, false);
			if (import.meta.env.DEV) {
				diagnostics.frames++;
				diagnostics.width = gl.domElement.width;
				diagnostics.height = gl.domElement.height;
				diagnostics.calls = gl.info.render.calls;
				diagnostics.textures = gl.info.memory.textures;
				if (!diagnostics.firstDraw) diagnostics.firstDraw = performance.now();
			}
			if (!ready) {
				ready = true;
				onReady();
			}
		};
		const sync = () => {
			gsap.ticker.remove(render);
			last = next = 0;
			if (!document.hidden) gsap.ticker.add(render);
		};
		sync();
		document.addEventListener("visibilitychange", sync);
		return () => {
			document.removeEventListener("visibilitychange", sync);
			gsap.ticker.remove(render);
			if (import.meta.env.DEV) gl.info.autoReset = true;
		};
	}, [advance, clock, gl, onReady]);
	return null;
}

const Background = () => {
	const [dpr, setDpr] = useState(backgroundDpr);
	const canvas = useRef<HTMLDivElement>(null);
	const reveal = useRef(() => {
		const node = canvas.current;
		if (!node) return;
		node.animate(
			[
				{ opacity: 0, filter: "brightness(0.12)", transform: "scale(1.03)" },
				{ opacity: 1, filter: "brightness(1)", transform: "scale(1)" },
			],
			{ duration: 1400, easing: "cubic-bezier(0.165,0.84,0.44,1)" },
		);
		node.style.opacity = "1";
	});
	useEffect(() => {
		const resize = () => setDpr(backgroundDpr());
		window.addEventListener("resize", resize);
		return () => window.removeEventListener("resize", resize);
	}, []);

	useEffect(() => {
		let previousScrollY = window.scrollY;
		let previousTime = performance.now();
		let resetTimer: number | undefined;

		const onScroll = () => {
			const currentTime = performance.now();
			const elapsed = Math.max(currentTime - previousTime, 16);
			const velocity = Math.abs(window.scrollY - previousScrollY) / elapsed;

			setScrollSpeedMultiplier(
				workTransition.travel.active ? 1 : 1 + Math.min(0.8, velocity * 0.22),
			);
			previousScrollY = window.scrollY;
			previousTime = currentTime;

			window.clearTimeout(resetTimer);
			resetTimer = window.setTimeout(() => setScrollSpeedMultiplier(1), 90);
		};

		window.addEventListener("scroll", onScroll, { passive: true });

		return () => {
			window.removeEventListener("scroll", onScroll);
			window.clearTimeout(resetTimer);
			setScrollSpeedMultiplier(1);
		};
	}, []);

	return (
		<div id="canvas" ref={canvas} style={{ opacity: 0 }}>
			<Canvas
				frameloop="never"
				dpr={dpr}
				gl={{
					antialias: false,
					powerPreference: "high-performance",
					alpha: false,
				}}
			>
				<LightSource />
				<Experience />
				<AuroraClock onReady={reveal.current} />
			</Canvas>
		</div>
	);
};

export default Background;
