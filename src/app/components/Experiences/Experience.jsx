"use client"

import { useEffect, useRef } from "react"
import { Plane } from "@react-three/drei"
import { useFrame, useThree, useLoader } from "@react-three/fiber"
import * as THREE from "three"
import Effects from "./Effects"
import { linkInteraction } from "./linkInteractionStore"
import {
	projectTransitionsEnabled,
	workTransition,
} from "./workTransitionStore"

const REF_ASPECT = 16 / 9

function Experience() {
	const viewport = useThree((state) => state.viewport)
	const [displacementMap, normalMap] = useLoader(THREE.TextureLoader, [
		"/textures/displacement2.png",
		"/textures/normal.png",
	])
	const surfaceRef = useRef()
	const materialRef = useRef()
	const interactionStrength = useRef(0)
	const workCalm = useRef(0)

	useEffect(() => {
		const aspect = viewport.width / viewport.height
		;[displacementMap, normalMap].forEach((texture) => {
			if (texture.wrapS !== THREE.RepeatWrapping) {
				texture.wrapS = texture.wrapT = THREE.RepeatWrapping
				texture.needsUpdate = true
			}
			if (aspect < REF_ASPECT) {
				const uScale = aspect / REF_ASPECT
				texture.repeat.set(uScale, 1)
				texture.offset.set((1 - uScale) / 2, 0)
			} else {
				texture.repeat.set(1, 1)
				texture.offset.set(0, 0)
			}
		})
	}, [viewport.width, viewport.height, displacementMap, normalMap])

	const isMobile = viewport.width / viewport.height < 0.75
	const baseDisplacement = isMobile ? 0.85 : 0.51

	useFrame((_, delta) => {
		const surface = surfaceRef.current
		const material = materialRef.current
		if (!surface || !material) return
		const strengthRate =
			linkInteraction.strength > interactionStrength.current ? 2.4 : 1.5
		const strengthDamping = 1 - Math.exp(-delta * strengthRate)
		interactionStrength.current +=
			(linkInteraction.strength - interactionStrength.current) * strengthDamping
		const strength = interactionStrength.current
		const calmDamping = 1 - Math.exp(-delta * 4)
		workCalm.current += (workTransition.calm - workCalm.current) * calmDamping
		const { depth, x, y } = workTransition.travel
		const calm = workCalm.current + (1 - workCalm.current) * depth * 0.55
		if (projectTransitionsEnabled) {
			// Move both maps together so the lighting follows the displaced surface.
			const scale = 1 - depth * 0.16
			const width =
				Math.min(1, viewport.width / viewport.height / REF_ASPECT) * scale
			displacementMap.repeat.set(width, scale)
			displacementMap.offset.set((1 - width) / 2 + x, (1 - scale) / 2 + y)
			normalMap.repeat.copy(displacementMap.repeat)
			normalMap.offset.copy(displacementMap.offset)
			material.color.setHex(0x191919).multiplyScalar(1 - depth * 0.22)
		}
		const horizontal = linkInteraction.x * 2 - 1
		const vertical = linkInteraction.y * 2 - 1
		const transformDamping = 1 - Math.exp(-delta * 2.8)
		material.displacementScale =
			baseDisplacement * (1 - strength * 0.82) * (1 - calm * 0.72)
		material.normalScale.setScalar((isMobile ? 0.2 : 0.1) * (1 - calm * 0.65))
		material.roughness = 0.5 + strength * 0.18 + calm * 0.1

		surface.rotation.x +=
			(-vertical * 0.032 * strength * (1 - calm) - surface.rotation.x) *
			transformDamping
		surface.rotation.y +=
			(horizontal * 0.045 * strength * (1 - calm) - surface.rotation.y) *
			transformDamping
		surface.position.x +=
			(horizontal * viewport.width * 0.018 * strength * (1 - calm) -
				surface.position.x) *
			transformDamping
		surface.position.y +=
			(vertical * viewport.height * 0.014 * strength * (1 - calm) -
				surface.position.y) *
			transformDamping
		surface.position.z +=
			(0.1 * strength * (1 - calm) - surface.position.z) * transformDamping
	})

	return (
		<mesh ref={surfaceRef}>
			<Effects />
			<Plane
				scale={[viewport.width * 1.12, viewport.height * 1.12, 1]}
				args={[1, 1, 64, 64]}
			>
				<meshPhysicalMaterial
					ref={materialRef}
					toneMapped={false}
					color='#191919'
					roughness={0.5}
					metalness={0.25}
					displacementMap={displacementMap}
					displacementScale={baseDisplacement}
					normalMap={normalMap}
					normalScale={isMobile ? 0.2 : 0.1}
				/>
			</Plane>
		</mesh>
	)
}

export default Experience
