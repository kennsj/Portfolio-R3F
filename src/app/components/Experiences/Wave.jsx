"use client"

import { forwardRef, useEffect, useMemo } from "react"
import { getKpWaveSpeedMultiplier, useKpIndex } from "../../hooks/useKpIndex"
import { useManualKp } from "../../hooks/KpContext"
import WaveEffect from "./WaveEffect"

// Keep KP changes local to the uniform. Changing the composer's children
// makes it rebuild its combined postprocessing pass on every slider input.
export default forwardRef(function Wave(effectProps, ref) {
	const { data } = useKpIndex()
	const { manualKp } = useManualKp()
	const kpSpeedMultiplier = getKpWaveSpeedMultiplier(manualKp ?? data?.latest ?? 5)
	const effect = useMemo(() => new WaveEffect(effectProps), [])
	useEffect(() => {
		effect.uniforms.get("uSpeed").value = kpSpeedMultiplier
	}, [effect, kpSpeedMultiplier])
	return <primitive ref={ref} object={effect} />
})
