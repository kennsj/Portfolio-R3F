import styles from "./caption.module.css"

export function Caption({ index, title }: { index: number; title: string }) {
	return (
		<h3 className={styles["caption"]}>
			<span>{"ABCD"[index]}</span>
			{title}
		</h3>
	)
}
