"use client"

import { useEffect, useState } from "react"
import { isMobile } from "react-device-detect"
import { orientation } from "./orientationStore"
import styles from "./permission-provider.module.css"

const STORAGE_KEY = "device-orientation-permission"

type OrientationEventConstructor = typeof DeviceOrientationEvent & {
	requestPermission?: () => Promise<PermissionState>
}

function updateOrientation(event: DeviceOrientationEvent) {
	orientation.gamma = event.gamma ?? 0
	orientation.beta = event.beta ?? 0
}

export default function PermissionProvider() {
	const [needed, setNeeded] = useState(false)
	const [enabled, setEnabled] = useState(false)

	useEffect(() => {
		if (!enabled) return
		window.addEventListener("deviceorientation", updateOrientation)
		return () =>
			window.removeEventListener("deviceorientation", updateOrientation)
	}, [enabled])

	useEffect(() => {
		if (!isMobile) return
		const orientationEvent = window.DeviceOrientationEvent as
			OrientationEventConstructor | undefined

		if (
			!orientationEvent ||
			typeof orientationEvent.requestPermission !== "function"
		) {
			// Android / older iOS — no permission needed, add listener directly
			if (orientationEvent) setEnabled(true)
			return
		}

		const cached = localStorage.getItem(STORAGE_KEY)

		if (cached === "granted") {
			// iOS caches permission per-session only, must re-request on each reload
			// This runs on mount (no user gesture needed when already granted)
			orientationEvent
				.requestPermission()
				.then((res: string) => {
					if (res === "granted") setEnabled(true)
					else setNeeded(true)
				})
				.catch(() => setNeeded(true))
			return
		}

		if (cached === "denied") return

		// First visit — show the button
		setNeeded(true)
	}, [])

	async function handleTap() {
		try {
			const orientationEvent = window.DeviceOrientationEvent as
				OrientationEventConstructor | undefined
			if (
				!orientationEvent ||
				typeof orientationEvent.requestPermission !== "function"
			) {
				setNeeded(false)
				return
			}
			const res = await orientationEvent.requestPermission()
			localStorage.setItem(STORAGE_KEY, res)
			if (res === "granted") setEnabled(true)
		} catch (e) {
			localStorage.setItem(STORAGE_KEY, "denied")
			console.error(e)
		} finally {
			setNeeded(false)
		}
	}

	if (!needed) return null

	return (
		<button
			onClick={handleTap}
			type='button'
			className={styles["tilt-permission"]}
		>
			Tap to enable tilt <br />
			Allows to tilt the phone to control the light
		</button>
	)
}
