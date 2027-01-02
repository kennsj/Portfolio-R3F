import { useLayoutEffect, useRef, useState } from "react"
import { featuredProjects } from "../../app/components/Layout/Project/project-data"
import work from "../../app/components/Layout/Project/projects.module.css"
import type { Settings } from "../motion"
import { projectSource } from "../project-image/project-image"
import { createTransition } from "./transition"
import styles from "./page-transitions.module.css"

export const variants = [
	"01 — Aurora immersion",
	"03 — Passing light",
	"04 — Typography continuity",
]
const project = featuredProjects.find((item) =>
	item.imageBase.endsWith("/arnoy-brygge"),
)!
const discipline = "Visual direction / Code"

function Letters({ children }: { children: string }) {
	return children.split("").map((letter, i) => (
		<span key={i} data-letter>
			{letter}
		</span>
	))
}

export function PageTransitions({
	variant,
	settings,
}: {
	variant: number
	settings: Settings
}) {
	const stage = useRef<HTMLDivElement>(null)
	const player = useRef<ReturnType<typeof createTransition>>()
	const [tint, setTint] = useState(false)
	const [open, setOpen] = useState(false)
	const [failed, setFailed] = useState(false)
	useLayoutEffect(() => {
		const animation = createTransition(stage.current!, variant, settings, tint)
		player.current = animation
		setOpen(false)
		return () => animation.dispose()
	}, [variant, settings, tint])
	function play(reverse: boolean, restart = false, point?: number[]) {
		setOpen(!reverse)
		player.current?.play(reverse, restart, point)
	}
	return (
		<>
			<div className={styles["toolbar"]}>
				<button type='button' onClick={() => play(false, true)}>
					Replay
				</button>
				<button type='button' onClick={() => play(true, !open)}>
					Reverse
				</button>
				<label>
					<input
						type='checkbox'
						checked={tint}
						onChange={(event) => setTint(event.target.checked)}
					/>{" "}
					Project tint
				</label>
			</div>
			<div
				ref={stage}
				className={styles["stage"]}
				data-shared={variant === 2 || undefined}
			>
				<div aria-hidden='true' className={styles["home"]} data-home>
					<h2>
						<Letters>Selected work</Letters>
					</h2>
					<div className={work["caption"]}>
						<span className={work["number"]} data-letter>
							01
						</span>
						<span data-title>
							<Letters>{project.name}</Letters>
						</span>
					</div>
					<span className={work["discipline"]}>
						<Letters>{discipline}</Letters>
					</span>
					<img
						src={projectSource(project, true)}
						alt=''
						onError={() => setFailed(true)}
					/>
				</div>
				<div aria-hidden='true' className={styles["project"]} data-project>
					<h1>
						{project.name.split(" ").map((word, i) => (
							<span key={word}>
								<Letters>{(i ? " " : "") + word}</Letters>
							</span>
						))}
					</h1>
					<span data-role>
						<Letters>{discipline}</Letters>
					</span>
					<div data-feature-media>
						<img src={projectSource(project, true)} alt='' />
					</div>
				</div>
				<button
					type='button'
					className={styles["target"]}
					aria-label={open ? "Back to selected work" : "View " + project.name}
					onClick={(event) =>
						play(
							open,
							false,
							event.detail ? [event.clientX, event.clientY] : undefined,
						)
					}
				/>
			</div>
			{failed && <p role='status'>{project.name} image unavailable</p>}
		</>
	)
}
