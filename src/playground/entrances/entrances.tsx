import { useEffect, useRef, useState } from "react"
import gsap from "gsap"
import { defaults } from "../motion"
import {
	EntranceImage,
	type ProjectProps,
} from "../project-image/project-image"
import { Caption } from "../caption/caption"
import styles from "./entrances.module.css"

const effects = [
	["curtains", "Aurora curtains"],
	["exposure", "Photographic exposure"],
	["refraction", "Atmospheric refraction"],
	["formation", "Aurora formation"],
] as const

export { effects as entranceEffects }

function playbackDuration(index: number, duration: number) {
	return effects[index][0] === "formation"
		? duration * (1.35 / defaults.duration)
		: duration
}

function ReplayIcon() {
	return (
		<svg
			aria-hidden='true'
			width='16'
			height='16'
			viewBox='0 0 20 20'
			fill='none'
			stroke='currentColor'
			strokeWidth='1.6'
			strokeLinecap='round'
			strokeLinejoin='round'
		>
			<path d='M3 8a7 7 0 1 1 1.4 6M3 3v5h5' />
		</svg>
	)
}

export function Entrances({
	project,
	settings,
	selected,
}: ProjectProps & { selected?: number }) {
	const [frames, setFrames] = useState<number[]>(() => effects.map(() => 1))
	const heads = useRef(effects.map(() => ({ value: 1 })))
	const [current, setCurrent] = useState<number>()
	const [loop, setLoop] = useState(false)
	const previousView = useRef(selected)
	const { duration, slow, reduced } = settings
	useEffect(() => {
		if (previousView.current !== selected && loop && !reduced) play(selected)
		previousView.current = selected
	}, [selected, loop, reduced])
	useEffect(() => {
		const targets = heads.current
		if (reduced) {
			setLoop(false)
			setFrames(effects.map(() => 1))
			targets.forEach((head) => (head.value = 1))
		}
		return () => {
			gsap.killTweensOf(targets)
		}
	}, [reduced])
	useEffect(() => {
		heads.current.forEach((head, i) =>
			gsap.getTweensOf(head).forEach((tween) => {
				const length = playbackDuration(i, duration)
				tween.duration(length).timeScale(slow ? 0.25 : 1)
				if (loop)
					tween.repeatDelay(
						0.35 + (current === undefined ? duration - length : 0),
					)
			}),
		)
	}, [duration, slow, loop, current])

	function play(index?: number, seek?: number, repeat = loop) {
		setCurrent(index)
		if (seek !== undefined) setLoop(false)
		heads.current.forEach((head, i) => {
			const selected = index === undefined || i === index
			if (!selected && !repeat) return
			gsap.killTweensOf(head)
			if (!selected) {
				head.value = 1
				return
			}
			head.value = seek ?? 0
			const length = playbackDuration(i, duration)
			if (seek === undefined)
				gsap
					.to(head, {
						value: 1,
						duration: length,
						repeat: repeat ? -1 : 0,
						// Let the shorter formation settle before the next shared start.
						repeatDelay: repeat
							? 0.35 + (index === undefined ? duration - length : 0)
							: 0,
						ease: "none",
						onUpdate: update,
					})
					.timeScale(slow ? 0.25 : 1)
		})
		update()
	}
	function update() {
		setFrames(heads.current.map((item) => item.value))
	}
	const position = frames[selected ?? current ?? 0]
	return (
		<>
			<div className={styles["grid"]}>
				{effects.map(([effect, title], i) =>
					selected !== undefined && selected !== i ? null : (
						<article key={effect}>
							<div className={styles["legend"]}>
								<Caption index={i} title={title} />
								<button
									type='button'
									disabled={reduced}
									onClick={() => play(i)}
									aria-label={"Replay " + title}
									title={
										playbackDuration(i, duration).toFixed(2) +
										" seconds at normal speed"
									}
								>
									<ReplayIcon />
									Replay
								</button>
							</div>
							<EntranceImage
								fullWidth={selected !== undefined}
								project={project}
								effect={effect}
								settings={settings}
								progress={frames[i]}
							/>
						</article>
					),
				)}
			</div>
			<div className={styles["transport"]}>
				<button type='button' disabled={reduced} onClick={() => play()}>
					<ReplayIcon />
					Replay all
				</button>
				<button
					type='button'
					disabled={reduced}
					aria-pressed={loop}
					onClick={() => {
						if (loop) play(undefined, 1)
						else {
							setLoop(true)
							play(selected ?? current, undefined, true)
						}
					}}
				>
					<svg
						aria-hidden='true'
						width='16'
						height='16'
						viewBox='0 0 20 20'
						fill='none'
						stroke='currentColor'
						strokeWidth='1.6'
						strokeLinecap='round'
						strokeLinejoin='round'
					>
						<path d='M2 9V8a4 4 0 0 1 4-4h10m-3-3 3 3-3 3M18 11v1a4 4 0 0 1-4 4H4m3 3-3-3 3-3' />
					</svg>
					Loop
				</button>
				<input
					type='range'
					aria-label='Scrub all entrances'
					aria-valuetext={Math.round(position * 100) + "%"}
					disabled={reduced}
					min='0'
					max='1000'
					value={Math.round(position * 1000)}
					style={{ backgroundSize: `${position * 100}% 2px,100% 2px` }}
					onChange={(event) =>
						play(undefined, event.currentTarget.valueAsNumber / 1000)
					}
				/>
				<span>{Math.round(position * 100)}%</span>
			</div>
		</>
	)
}
