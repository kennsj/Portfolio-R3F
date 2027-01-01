import styles from "./Expertise.module.scss"

type ExpertiseItemProps = {
	index: number
	title: string
	description: string
	isActive: boolean
	onActivate: () => void
}

const ExpertiseItem = ({
	index,
	title,
	description,
	isActive,
	onActivate,
}: ExpertiseItemProps) => {
	return (
		<li className={styles["discipline"]}>
			<div>
				<span>{String(index + 1).padStart(2, "0")}</span>
				<strong>{title}</strong>
				<span className={styles["details"]}>{description}</span>
			</div>
		</li>
	)
}

export default ExpertiseItem
