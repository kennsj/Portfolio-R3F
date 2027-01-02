export const projectTransitionsEnabled =
	import.meta.env.DEV && import.meta.env.VITE_PROJECT_TRANSITIONS === "1"

export const workTransition = {
	calm: 0,
	travel: { depth: 0, x: 0, y: 0, active: false },
}
