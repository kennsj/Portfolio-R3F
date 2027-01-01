import { useId } from "react"
import { smooth, useInteraction, type Settings } from "../motion"
import { auroraTextRevealConfig as hero } from "../../app/components/Layout/Header/aurora-text-reveal"
import styles from "./light-link.module.css"

export type LinkEffect = "underline" | "ink" | "echo" | "veil"
export type PortraitEffect = "rim" | "sky" | "sync"

type Props = {
	effect: LinkEffect | PortraitEffect
	children: string
	href: string
	settings: Settings
}

export function LightLink({ effect, children, href, settings }: Props) {
	const { progress: p, events } = useInteraction(
		settings,
		effect === "echo" ? 0.51 : 0.34,
	)
	const id = "light-" + useId().replace(/:/g, "")
	const { intensity, diffusion, spread, displacement, noise, reduced } =
		settings
	const line = effect === "underline" || effect === "sync"
	const portrait = effect === "rim" || effect === "sky" || effect === "sync"
	const t = effect === "sync" ? smooth(p, 0.14, 1) : p
	const pulse = t === 1 ? 0 : Math.sin(Math.PI * t)
	const power = smooth(p, 0, 0.75) * intensity
	const rays = effect === "veil"
	const echo = effect === "echo"
	const count = line ? 5 : children.length + 2
	const mask = { maskImage: `url(#${id})` }
	const filter = `url(#${id}-mist)`
	const showLight = p > 0 && !reduced
	const glow = echo ? pulse ** 1.5 : rays ? pulse : 0.68 * pulse
	return (
		<a className={styles["link"]} href={href} {...events}>
			{portrait && (
				<span className={styles["portrait"]} aria-hidden='true'>
					{showLight && (
						<span
							className={styles[effect]}
							style={{
								opacity: power * (effect === "sky" ? 0.56 : 0.8),
								transform: `scale(${1 + 0.15 * spread * smooth(p)}) rotate(${(1 - p) * -32}deg)`,
								filter: `blur(${diffusion * (effect === "sky" ? 6 : 3)}px)`,
							}}
						/>
					)}
					<img
						src='/images/haio.webp'
						alt=''
						width='284'
						height='284'
						style={
							showLight
								? {
										filter: `brightness(${1 + power * (effect === "sky" ? 0.05 : 0.2)})`,
									}
								: undefined
						}
					/>
					{showLight && effect !== "sky" && (
						<span
							className={styles["edge"]}
							style={{
								opacity: power,
								transform: `rotate(${(1 - p) * -130}deg)`,
							}}
						/>
					)}
				</span>
			)}
			<span className={styles["label"]}>
				{children}
				{showLight && (!portrait || line) && (
					<span className={styles["layers"]} aria-hidden='true'>
						<svg width='0' height='0' focusable='false'>
							<defs>
								<radialGradient id={id + "-core"}>
									<stop stopColor='white' />
									<stop offset='.38' stopColor='white' stopOpacity='.92' />
									<stop offset='1' stopColor='white' stopOpacity='0' />
								</radialGradient>
								<mask id={id} maskContentUnits='objectBoundingBox'>
									{Array.from({ length: count }, (_, i) => {
										const phase = (i * 0.618 + 0.14) % 1
										const f = smooth(
											t,
											phase * (line ? 0.31 : 0.46),
											0.55 + phase * 0.37,
										)
										return (
											<ellipse
												key={i}
												cx={(i + 0.5 + Math.sin(i * 7) * 0.24) / count}
												cy={
													line
														? 0.5
														: 0.5 + Math.sin(i * 4 + 0.65) * (0.42 - f * 0.24)
												}
												rx={
													(line ? 0.38 : hero.spread) *
													(0.04 + spread * f) *
													(0.7 + phase * 0.6)
												}
												ry={line ? 2 : 0.1 + f * hero.formationHeight}
												opacity={smooth(f, 0, 0.44)}
												fill={`url(#${id}-core)`}
											/>
										)
									})}
									<rect
										width='1'
										height='1'
										fill='white'
										opacity={smooth(t, 0.56, 1)}
									/>
								</mask>
								<filter
									id={id + "-mist"}
									x='-35%'
									width='170%'
									y='-150%'
									height='320%'
									colorInterpolationFilters='sRGB'
								>
									<feGaussianBlur
										stdDeviation={`${(echo ? 1 : 0.45) * diffusion} ${(rays ? 7 : echo ? 3 + 6 * t : line ? 3 : 1.8) * diffusion}`}
										result='haze'
									/>
									{rays && (
										<>
											<feTurbulence
												type='fractalNoise'
												baseFrequency={`${hero.noiseScale[0] * noise * 0.07} ${hero.noiseScale[1] * noise * 0.012}`}
												result='noise'
											/>
											<feDisplacementMap
												in='haze'
												in2='noise'
												scale={20 * displacement * pulse}
												xChannelSelector='R'
												yChannelSelector='G'
												result='bend'
											/>
											<feComponentTransfer in='noise'>
												<feFuncA
													type='linear'
													slope={hero.trailContrast}
													intercept={noise ? -0.77 : 1}
												/>
											</feComponentTransfer>
											<feComposite in='bend' operator='in' />
											<feComponentTransfer>
												<feFuncA type='gamma' amplitude='1.55' exponent='.72' />
											</feComponentTransfer>
										</>
									)}
								</filter>
							</defs>
						</svg>
						{!echo && (
							<span
								className={line ? styles["line"] : styles["copy"]}
								style={{ ...mask, opacity: intensity * (rays ? 0.52 : 1) }}
							>
								{!line && children}
							</span>
						)}
						{glow > 0 && (
							<span
								className={styles["diffuse"]}
								style={{
									opacity: intensity * glow,
									filter,
									transform: `translateY(${rays ? -22 * t : echo ? -3 * t : 0}px)`,
								}}
							>
								<span
									className={line ? styles["ribbon"] : styles["copy"]}
									style={echo ? undefined : mask}
								>
									{!line && children}
								</span>
							</span>
						)}
					</span>
				)}
			</span>
		</a>
	)
}
