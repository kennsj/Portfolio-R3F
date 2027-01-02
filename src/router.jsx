import { createRouter } from "@tanstack/react-router"
import {
	experiment,
	projectRouteRendered,
} from "./app/hooks/project-transition"
import { routeTree } from "./routeTree.gen"

export const router = createRouter({
	routeTree,
	scrollRestoration: true,
	// Let GSAP ScrollToPlugin handle in-page sections (offset for fixed nav, smooth ease).
	defaultHashScrollIntoView: false,
})

if (experiment) {
	router.subscribe("onRendered", ({ toLocation }) =>
		projectRouteRendered(toLocation.pathname, toLocation.state.__TSR_key),
	)
}
