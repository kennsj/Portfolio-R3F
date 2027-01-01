"use client"

import { EffectComposer, Noise, Vignette } from "@react-three/postprocessing"
import { BlendFunction } from "postprocessing"
import { memo } from "react"
import Wave from "./Wave"

const Effects = () => {
	return (
		<EffectComposer depthBuffer={false} multisampling={0}>
			<Noise premultiply blendFunction={BlendFunction.DARKEN} opacity={0.22} />
			<Vignette offset={0.2} darkness={0.8} eskil={true} />
			<Wave
				uFrequency={4.66}
				uAmplitude={0.15}
				blendFunction={BlendFunction.MULTIPLY}
			/>
		</EffectComposer>
	)
}

export default memo(Effects)
