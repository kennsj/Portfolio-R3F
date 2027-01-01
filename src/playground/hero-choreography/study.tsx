import {
	createContext,
	useContext,
	useLayoutEffect,
	useRef,
	useState,
} from "react"
import { createPortal } from "react-dom"
import {
	createMemoryHistory,
	Router,
	createRootRoute,
	RouterProvider,
} from "@tanstack/react-router"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { HeroIntroProvider } from "../../app/hooks/HeroIntroContext"
import {
	I18nContext,
	translations,
	type AppLocale,
} from "../../app/hooks/useI18n"
import { KpProvider } from "../../app/hooks/KpContext"
import Nav from "../../app/components/Layout/Nav/Nav"
import Header from "../../app/components/Layout/Header/Header"
import ProgressiveBackground from "../../app/components/Experiences/ProgressiveBackground"
import { useReducedMotion } from "../motion"
import { preset, variations, type Config } from "./configuration"
import { usePlayback } from "./playback"
import { Editor } from "./editor"
import styles from "./study.module.css"
import logo from "../../../public/kj-logo.svg?raw"

type Props = {
	variation: number
	select: (index: number) => void
	close: () => void
}
const Preview = createContext<Props>(null!)
const artwork = new DOMParser().parseFromString(logo, "image/svg+xml")
const [j, ...k] = Array.from(
	artwork.querySelectorAll("path"),
	(p) => p.getAttribute("d")!,
)
const monogram = (
	<svg
		className={styles.logo}
		role='img'
		aria-label='Kenneth Jørgensen'
		viewBox={artwork.documentElement.getAttribute("viewBox")!}
	>
		<g data-letter='K'>
			{k.map((d) => (
				<path key={d} d={d} />
			))}
		</g>
		<path data-letter='J' d={j} />
	</svg>
)

// The real navigation and KP link consume router context. Keep the study
// isolated from site routes, history, analytics and persisted locale.
export default function HeroStudy(props: Props) {
	const dialog = useRef<HTMLDialogElement>(null)
	const [client] = useState(() => new QueryClient())
	const [router] = useState(
		() =>
			new Router({
				history: createMemoryHistory({ initialEntries: ["/"] }),
				routeTree: createRootRoute({ component: Stage }),
			}),
	)
	useLayoutEffect(() => {
		const node = dialog.current!
		const y = window.scrollY
		const old = document.body.style.position
		document.body.style.position = "fixed"
		node.showModal()
		return () => {
			node.close()
			document.body.style.position = old
			window.scrollTo({ top: y, behavior: "instant" })
		}
	}, [])
	return createPortal(
		<dialog
			ref={dialog}
			className={styles.preview}
			aria-label='Hero choreography'
			onCancel={(e) => {
				e.preventDefault()
				props.close()
			}}
		>
			<Preview.Provider value={props}>
				<QueryClientProvider client={client}>
					<RouterProvider router={router} />
				</QueryClientProvider>
			</Preview.Provider>
		</dialog>,
		document.body,
	)
}

function Stage() {
	const { variation, select, close } = useContext(Preview)
	const [locale, setLocale] = useState<AppLocale>("nb")
	const [configs, setConfigs] = useState(() =>
		variations.map((_, i) => preset(i)),
	)
	const config = configs[variation]
	const [hidden, setHidden] = useState(false)
	const [expanded, setExpanded] = useState(false)
	const reduced = useReducedMotion()
	const root = useRef<HTMLDivElement>(null)
	const player = usePlayback(root, config, reduced, locale)
	const change = (next: Config) =>
		setConfigs((old) => old.map((v, i) => (i === variation ? next : v)))
	useLayoutEffect(() => {
		function keys(e: KeyboardEvent) {
			if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return
			if (e.key.toLowerCase() === "h") setHidden((v) => !v)
			if (e.key.toLowerCase() === "r") player.replay()
		}
		document.addEventListener("keydown", keys)
		return () => document.removeEventListener("keydown", keys)
	}, [player.replay])

	return (
		<>
			<div
				className={styles.stage}
				ref={root}
				lang={locale}
				onClickCapture={(event) => {
					if ((event.target as Element).closest("a")) {
						event.preventDefault()
						event.stopPropagation()
					} else if (hidden && !(event.target as Element).closest("button"))
						setHidden(false)
				}}
			>
				<I18nContext.Provider
					value={{
						locale,
						setLocale,
						t: translations[locale],
						toggleLocale: () => setLocale(locale === "nb" ? "en" : "nb"),
						renderText: (text) => text,
					}}
				>
					<HeroIntroProvider>
						<KpProvider>
							<div data-sky=''>
								<ProgressiveBackground />
							</div>
							<Nav logo={monogram} />
							<Header externalMotion />
						</KpProvider>
					</HeroIntroProvider>
				</I18nContext.Provider>
			</div>
			{hidden && (
				<button className={styles.restore} onClick={() => setHidden(false)}>
					Show controls
				</button>
			)}
			<div
				hidden={hidden}
				className={styles.panel}
				role='group'
				aria-label='Choreography controls'
			>
				<div className={styles.row}>
					<div className={styles.variants}>
						{variations.map((name, i) => (
							<button
								key={name}
								aria-label={name}
								aria-pressed={i === variation}
								onClick={() => (i === variation ? player.replay() : select(i))}
							>
								{name[0]}
								<span>{name.slice(1)}</span>
							</button>
						))}
					</div>
					<button
						aria-expanded={expanded}
						onClick={() => setExpanded(!expanded)}
					>
						Tune
					</button>
					<button
						title='Hide controls (H). Tap the background to restore.'
						onClick={() => setHidden(true)}
					>
						Hide
					</button>
					<button onClick={close}>Close</button>
				</div>
				{expanded && (
					<Editor
						config={config}
						change={change}
						reset={() => {
							change(preset(variation))
							player.replay()
						}}
					/>
				)}
				<div className={styles.transport}>
					<button disabled={reduced} onClick={player.toggle}>
						{player.playing ? "Pause" : "Play"}
					</button>
					<button disabled={reduced} title='Replay (R)' onClick={player.replay}>
						Replay
					</button>
					<button
						disabled={reduced}
						aria-pressed={player.loop}
						onClick={() => {
							player.setLoop(!player.loop)
							if (!player.loop && !player.playing) player.toggle()
						}}
					>
						Loop
					</button>
					<select
						disabled={reduced}
						aria-label='Playback speed'
						value={player.speed}
						onChange={(e) => player.setSpeed(Number(e.target.value))}
					>
						{[0.1, 0.25, 0.5, 1, 1.5].map((s) => (
							<option key={s} value={s}>
								{s}×
							</option>
						))}
					</select>
					<input
						aria-label='Timeline'
						type='range'
						ref={player.timeline}
						step='any'
						min='0'
						disabled={reduced}
						onInput={(e) => player.seek(e.currentTarget.valueAsNumber)}
					/>
					<output aria-live='off' ref={player.output} />
					{reduced && <span>Reduced motion</span>}
				</div>
			</div>
		</>
	)
}
