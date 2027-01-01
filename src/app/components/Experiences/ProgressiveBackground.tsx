import {
	Component,
	lazy,
	Suspense,
	useEffect,
	useState,
	type ErrorInfo,
	type ReactNode,
} from "react"
import { diagnostics } from "../../../performance/diagnostics"

const Background = lazy(() => import("./Background"))

class BackgroundBoundary extends Component<
	{ children: ReactNode },
	{ failed: boolean }
> {
	state = { failed: false }

	static getDerivedStateFromError() {
		return { failed: true }
	}

	componentDidCatch(error: Error, info: ErrorInfo) {
		console.warn("Enhanced background unavailable; using static fallback.", {
			error,
			info,
		})
	}

	render() {
		return this.state.failed ? null : this.props.children
	}
}

export default function ProgressiveBackground() {
	const [enhance, setEnhance] = useState(false)

	useEffect(() => {
		if (import.meta.env.DEV && diagnostics.disabled.webgl) return
		const motion = matchMedia("(prefers-reduced-motion: reduce)")
		const saveData = (
			navigator as Navigator & { connection?: { saveData?: boolean } }
		).connection?.saveData
		// Three requires WebGL2. Let the boundary handle context failure instead
		// of creating a second, throwaway GPU context before the first paint.
		if (saveData || !window.WebGL2RenderingContext) return
		const update = () => setEnhance(!motion.matches)
		const idle = window.requestIdleCallback?.(update, { timeout: 1200 })
		const timer = idle === undefined ? window.setTimeout(update, 350) : undefined
		motion.addEventListener("change", update)
		return () => {
			motion.removeEventListener("change", update)
			if (idle !== undefined) window.cancelIdleCallback?.(idle)
			if (timer !== undefined) window.clearTimeout(timer)
		}
	}, [])

	if (!enhance) return null

	return (
		<BackgroundBoundary>
			<Suspense fallback={null}>
				<Background />
			</Suspense>
		</BackgroundBoundary>
	)
}
