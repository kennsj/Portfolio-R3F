import type { ReactNode } from "react"
import KMark from "../../../UI/k-mark/k-mark"
import styles from "./range-handle.module.css"

const showKHandle = true

export default function RangeHandle({ children }: { children: ReactNode }) {
	if (!showKHandle) return <>{children}</>
	return (
		<div className={styles["range"]}>
			{children}
			<div aria-hidden='true' className={styles["rail"]}>
				<span className={styles["pair"]}>
					<KMark size={17} />
					<KMark direction='right' size={17} />
				</span>
			</div>
		</div>
	)
}
