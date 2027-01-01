import { useId, useState, type ReactNode } from "react"
import type { FeaturedProject } from "../../app/components/Layout/Project/project-data"
import { smooth, type Settings } from "../motion"
import { FormationMask } from "./formation-mask"
import styles from "./project-image.module.css"

export type ProjectProps = {
	project: FeaturedProject
	settings: Settings
	fullWidth?: boolean
}

export function projectSource(project: FeaturedProject, fullWidth?: boolean) {
	return project.imageBase + (fullWidth ? "-1920.webp" : "-960.webp")
}

export function ProjectImage({
	project,
	fullWidth,
	children,
	hidden = false,
}: Pick<ProjectProps, "project" | "fullWidth"> & {
	children?: ReactNode
	hidden?: boolean
}) {
	const [failed, setFailed] = useState(false)
	return (
		<span className={styles["frame"]}>
			{failed ? (
				<span>{project.name} image unavailable</span>
			) : (
				<>
					<img
						src={projectSource(project, fullWidth)}
						alt={project.alt.en}
						width={project.width}
						height={project.height}
						style={hidden ? { opacity: 0 } : undefined}
						onError={() => setFailed(true)}
					/>
					{children}
				</>
			)}
		</span>
	)
}

export type Entrance = "curtains" | "exposure" | "refraction" | "formation"

// Each centre has a different ignition time and a different radius of influence.
const origins = [
	[0.12, 0.61, 0.13],
	[0.37, 0.24, 0.01],
	[0.75, 0.73, 0.06],
	[0.91, 0.17, 0.29],
	[0.49, 0.84, 0.32],
	[0.64, 0.35, 0.2],
]

export function EntranceImage({
	project,
	fullWidth,
	settings,
	progress: p,
	effect,
}: ProjectProps & { progress: number; effect: Entrance }) {
	const id = "reveal-" + useId().replace(/:/g, "")
	const { spread, diffusion, intensity, noise, displacement } = settings
	const curtains = effect === "curtains"
	const formation = effect === "formation"
	const refract = effect === "refraction" || formation
	const playing = p < 1 && !settings.reduced
	const resolve = smooth(p, 0.22, 1)
	const pulse = Math.sin(Math.PI * p)
	const height = (960 * project.height) / project.width
	const src = projectSource(project, fullWidth)
	const url = (suffix: string) => `url(#${id}-${suffix})`
	const bands = Array.from({ length: curtains ? 13 : 0 }, (_, i) => {
		const phase = (0.618 * i + 0.07) % 1
		const growth = smooth(p, 0.35 * phase, 0.58 + phase * 0.38)
		return {
			x: (960 * (i + 0.43 + Math.sin(i * 12) * 0.2)) / 13,
			y: height * (0.5 + 0.28 * Math.sin(i * 8 + phase)),
			width: (9 + growth * 154) * (0.7 + phase * 0.6) * spread,
			opacity: smooth(growth, 0, 0.45),
			growth,
		}
	})
	return (
		<ProjectImage project={project} fullWidth={fullWidth} hidden={playing}>
			{playing && (
				<svg
					aria-hidden='true'
					viewBox={`0 0 960 ${height}`}
					preserveAspectRatio='none'
				>
					<defs>
						<radialGradient id={id + "-light"}>
							<stop stopColor='var(--tertiary-color)' />
							<stop
								offset='.42'
								stopColor='var(--tertiary-color)'
								stopOpacity='.42'
							/>
							<stop
								offset='1'
								stopColor='var(--tertiary-color)'
								stopOpacity='0'
							/>
						</radialGradient>
						<radialGradient id={id + "-spot"}>
							<stop stopColor='white' />
							<stop
								offset={0.57 - 0.24 * diffusion}
								stopColor='white'
								stopOpacity='.87'
							/>
							<stop offset='1' stopColor='white' stopOpacity='0' />
						</radialGradient>
						<filter
							id={id + "-bend"}
							filterUnits='userSpaceOnUse'
							x='-48'
							y='-48'
							width='1056'
							height={height + 96}
							colorInterpolationFilters='sRGB'
						>
							<feTurbulence
								type='fractalNoise'
								baseFrequency={`${noise * 0.009} ${noise * 0.003}`}
								numOctaves='2'
								seed='4'
								result='flow'
							/>
							<feDisplacementMap
								in='SourceGraphic'
								in2='flow'
								xChannelSelector='R'
								yChannelSelector='G'
								scale={
									noise
										? displacement *
											(refract
												? 63 * (formation ? 0.8 : 1) * (1 - resolve)
												: 125)
										: 0
								}
							/>
							{refract && (
								<feGaussianBlur
									stdDeviation={`${1.5 * diffusion * (1 - resolve)} ${13 * diffusion * (1 - resolve)}`}
									edgeMode='duplicate'
								/>
							)}
						</filter>
						<mask
							id={id + "-mask"}
							maskUnits='userSpaceOnUse'
							x='0'
							y='0'
							width='960'
							height={height}
						>
							{formation ? (
								<FormationMask
									id={id}
									height={height}
									settings={settings}
									progress={p}
								/>
							) : curtains ? (
								<g filter={url("bend")}>
									{bands.map(({ x, y, width, growth, opacity }, i) => (
										<ellipse
											key={i}
											fill={url("spot")}
											cx={x}
											cy={y}
											rx={width}
											ry={height * (0.35 + growth)}
											opacity={opacity}
										/>
									))}
								</g>
							) : (
								origins.map(([x, y, start], i) => {
									const f = smooth(p, start, 0.76 + start * 0.6)
									const radius = (50 + f * 625) * spread
									return (
										<ellipse
											key={i}
											cx={960 * x}
											cy={height * y}
											rx={radius}
											ry={radius * (0.8 + 0.15 * Math.sin(i))}
											fill={url("spot")}
											opacity={smooth(f, 0, 0.48)}
										/>
									)
								})
							)}
							<rect
								width='960'
								height={height}
								fill='white'
								opacity={smooth(p, 0.48, 1)}
							/>
						</mask>
					</defs>
					{/* A second pass through the same mask restores sharp cores first. */}
					<g mask={formation ? url("mask") : undefined}>
						{refract && (
							<image
								href={src}
								width='960'
								height={height}
								preserveAspectRatio='none'
								filter={url("bend")}
							/>
						)}
						<image
							href={src}
							width='960'
							height={height}
							preserveAspectRatio='none'
							mask={url("mask")}
							style={
								effect === "exposure"
									? {
											filter: `brightness(${0.44 + 0.56 * resolve + 0.28 * intensity * pulse})`,
										}
									: undefined
							}
						/>
					</g>
					{curtains && (
						<g
							filter={url("bend")}
							opacity={pulse * intensity * 0.82}
							className={styles["beams"]}
						>
							{bands.map(({ x, y, width, growth, opacity }, i) => (
								<ellipse
									key={i}
									cx={x + width * 0.52}
									cy={y}
									rx={width * (0.15 + 0.33 * diffusion)}
									ry={height * (0.18 + growth * 0.79)}
									fill={url("light")}
									opacity={opacity * (1 - growth)}
								/>
							))}
						</g>
					)}
				</svg>
			)}
		</ProjectImage>
	)
}
