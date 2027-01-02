import { useState } from "react"
import {
	groups,
	type Config,
	type Group,
} from "../../app/components/Layout/Header/hero-choreography/configuration"
import styles from "./study.module.css"

const controls = {
	diffusion: "Diffusion",
	stagger: "Stagger",
	randomness: "Randomness",
	speed: "Divider speed",
	edge: "Leading edge",
}
type Props = { config: Config; change: (v: Config) => void; reset: () => void }
export function Editor({ config, change, reset }: Props) {
	const [group, setGroup] = useState<Group>("role")
	const [copied, setCopied] = useState("")
	const [fallback, setFallback] = useState(false)
	const json = JSON.stringify(config, null, 2)
	async function copy() {
		try {
			await navigator.clipboard.writeText(json)
			setCopied(json)
			setFallback(false)
		} catch {
			setFallback(true)
		}
	}
	function update(key: Group, field: "start" | "duration", value: number) {
		const next = {
			...config.groups,
			[key]: { ...config.groups[key], [field]: value },
		}
		if (key === "divider" && config.variation !== "A") {
			const old = config.groups.divider
			const offset =
				config.groups.metadata.start - old.start - 0.21 * old.duration
			next.metadata = {
				...next.metadata,
				start: Math.max(
					0,
					next.divider.start + 0.21 * next.divider.duration + offset,
				),
			}
		}
		change({ ...config, groups: next })
	}
	return (
		<div className={styles.editor}>
			<div className={styles.timing}>
				<select
					aria-label='Timing group'
					value={group}
					onChange={(e) => setGroup(e.target.value as Group)}
				>
					{Object.entries(groups).map(([id, label]) => (
						<option key={id} value={id}>
							{label}
						</option>
					))}
				</select>
				{(["start", "duration"] as const).map((field) => (
					<label key={field}>
						{field === "start" ? "Start" : "Duration"}{" "}
						<output>{config.groups[group][field].toFixed(2)} s</output>
						<input
							type='range'
							aria-label={field === "start" ? "Start" : "Duration"}
							min={field === "start" ? 0 : 0.05}
							max={5}
							step={0.01}
							value={config.groups[group][field]}
							onChange={(e) =>
								update(group, field, e.currentTarget.valueAsNumber)
							}
						/>
					</label>
				))}
			</div>
			<div className={styles.sliders}>
				{(Object.keys(controls) as (keyof typeof controls)[]).map((key) => {
					const speed = key === "speed"
					const value = speed
						? 0.95 / config.groups.divider.duration
						: config[key]
					return (
						<label key={key}>
							{controls[key]}{" "}
							<output>
								{speed ? value.toFixed(2) + "×" : Math.round(value * 100) + "%"}
							</output>
							<input
								type='range'
								aria-label={controls[key]}
								min={speed ? 0.19 : 0}
								max={speed ? Math.max(3, value) : key === "edge" ? 1 : 2}
								step={0.01}
								value={value}
								onChange={(e) =>
									speed
										? update(
												"divider",
												"duration",
												0.95 / e.currentTarget.valueAsNumber,
											)
										: change({
												...config,
												[key]: e.currentTarget.valueAsNumber,
											})
								}
							/>
						</label>
					)
				})}
				<div className={styles.row}>
					<button onClick={reset}>Reset</button>
					<button onClick={copy}>
						{copied === json ? "Copied" : "Copy JSON"}
					</button>
				</div>
			</div>
			{fallback && (
				<textarea
					aria-label='Configuration JSON'
					readOnly
					value={json}
					onFocus={(e) => e.target.select()}
				/>
			)}
		</div>
	)
}
