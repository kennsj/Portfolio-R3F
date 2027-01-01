import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import "../app/styles/variables.scss"
import { Playground } from "./playground"

document.title = "Aurora playground · Kenneth Jørgensen"
document.documentElement.lang = "en"

createRoot(document.getElementById("root")!).render(
	<StrictMode>
		<Playground />
	</StrictMode>,
)
