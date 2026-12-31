import {
	Assets,
	Sprite,
	Text,
	TextStyleOptions,
	ViewContainerOptions,
} from "pixi.js";
import { Container } from "../../PausableContainer";
import { levels } from "../game/levels";
import { GrayscaleFilter } from "pixi-filters";

const lockedStyle: TextStyleOptions = {
	fontFamily: "Comix Loud",
	fontSize: 30,
	letterSpacing: 10,
	lineHeight: 50,
	stroke: {
		width: 3,
		color: "#333",
	},
	fill: "#db402c",
	align: "center",
	dropShadow: {
		angle: Math.PI / 2,
		distance: 3,
		color: "#222",
	},
};

const levelStyle: TextStyleOptions = {
	fontFamily: "Comix Loud",
	fontSize: 36,
	letterSpacing: 4,
	lineHeight: 50,
	stroke: {
		width: 3,
		color: "#333",
	},
	fill: "#ff75f1",
	align: "center",
	dropShadow: {
		angle: Math.PI / 2,
		distance: 5,
		color: "#222",
	},
};

const levelNameStyle: TextStyleOptions = {
	fontFamily: "Laffayette Comic Pro",
	fontSize: 40,
	letterSpacing: 4,
	lineHeight: 50,
	stroke: {
		width: 3,
		color: "#333",
	},
	fill: "#ffdefc",
	align: "center",
	dropShadow: {
		angle: Math.PI / 2,
		distance: 5,
		color: "#222",
	},
};

export class LevelCardContents extends Container {
	constructor(
		options: ViewContainerOptions & {
			level: number;
			levelName: string;
			lastLevel: number;
		},
	) {
		super(options);
		const { level, levelName, lastLevel } = options;
		const levelText = `LEVEL ${level}`;
		const targetId = levels[level - 1].targets[0].id;
		const isLocked = level > lastLevel;

		this.addChild(
			new Sprite({
				texture: Assets.get("main/Target_Shadow.png"),
				anchor: 0.5,
			}),
		);

		const grayscaleFilter = new GrayscaleFilter();

		this.addChild(
			new Sprite({
				texture: Assets.get(`main/Target${targetId}.png`),
				anchor: 0.5,
				filters: isLocked ? grayscaleFilter : undefined,
			}),
		);

		if (isLocked) {
			this.addChild(
				new Text({
					text: "LOCKED",
					anchor: 0.5,
					angle: -25,
					y: 3,
					style: lockedStyle,
					scale: 0.5,
				}),
			);
		}

		this.addChild(
			new Text({
				text: levelText,
				anchor: 0.5,
				x: 0,
				y: 75,
				style: levelStyle,
				filters: isLocked ? grayscaleFilter : undefined,
				scale: 0.5,
			}),
		);

		this.addChild(
			new Text({
				text: levelName,
				anchor: { x: 0.5, y: 0 },
				x: 0,
				y: 100,
				style: levelNameStyle,
				filters: level > 1 ? grayscaleFilter : undefined,
				scale: 0.5,
			}),
		);
	}

	// return (
	// 	<container>
	// 		{isLocked && (
	// 			<container>
	// 				<CustomText
	// 					anchor={0.5}
	// 					angle={-25}
	// 					y={3}
	// 					text="LOCKED"
	// 					style={{
	// 						fill: "#222",
	// 						fontSize: 30,
	// 						letterSpacing: 10,
	// 						fontFamily: "Comix Loud",
	// 					}}
	// 				/>
	// 				<CustomText
	// 					anchor={0.5}
	// 					angle={-25}
	// 					text="LOCKED"
	// 					style={{
	// 						fill: "#db402c",
	// 						fontSize: 30,
	// 						letterSpacing: 10,
	// 						fontFamily: "Comix Loud",
	// 					}}
	// 				/>
	// 			</container>
	// 		)}
	// 		<container y={150} filters={isLocked ? grayscaleFilter : undefined}>
	// 			<CustomText
	// 				anchor={0.5}
	// 				x={0}
	// 				y={5}
	// 				style={{
	// 					fill: "#222",
	// 					fontSize: 36,
	// 					fontFamily: "Comix Loud",
	// 				}}
	// 				text={levelText}
	// 			/>
	// 			<CustomText
	// 				anchor={0.5}
	// 				style={{
	// 					fill: "#ff75f1",
	// 					fontSize: 36,
	// 					fontFamily: "Comix Loud",
	// 				}}
	// 				text={levelText}
	// 			/>
	// 		</container>
	// 		<container
	// 			y={200}
	// 			filters={level > 1 ? grayscaleFilter : undefined}
	// 		>
	// 			<CustomText
	// 				anchor={{ x: 0.5, y: 0 }}
	// 				x={0}
	// 				y={5}
	// 				style={{
	// 					fill: "#222",
	// 					fontSize: 40,
	// 					fontFamily: "Laffayette Comic Pro",
	// 				}}
	// 				text={name}
	// 			/>
	// 			<CustomText
	// 				anchor={{ x: 0.5, y: 0 }}
	// 				style={{
	// 					fill: "#ffdefc",
	// 					fontSize: 40,
	// 					fontFamily: "Laffayette Comic Pro",
	// 				}}
	// 				text={name}
	// 			/>
	// 		</container>
	// 	</container>
	// );
}

export class LevelCard extends Container {
	// const angle = (level - 1) * levelAngle;
	// const minAngle = -mainRotation + levelAngle - Math.PI;
	// const maxAngle = -mainRotation + levelAngle + Math.PI;
	// const isDownRef = useRef(false);
	// if (level * levelAngle < minAngle || level * levelAngle > maxAngle) {
	// 	return null;
	// }

	constructor(
		options: ViewContainerOptions & {
			level: number;
			levelName: string;
			lastLevel: number;
		},
	) {
		super(options);

		this.addChild(
			new LevelCardContents({
				y: -400,
				level: options.level,
				levelName: options.levelName,
				lastLevel: options.lastLevel,
			}),
		);
	}
	// return (
	// 	<container
	// 		x={800 * Math.sin(angle)}
	// 		y={-800 * Math.cos(angle)}
	// 		rotation={angle}
	// 	>
	// 		<Rectangle
	// 			x={-220}
	// 			y={-150}
	// 			width={440}
	// 			height={420}
	// 			alpha={0}
	// 			cursor="pointer"
	// 			draw={() => {}}
	// 			eventMode="static"
	// 			onPointerDown={(e: FederatedPointerEvent) => {
	// 				isDownRef.current = true;
	// 				game.levelSelector.touchStart({ ...e.global });
	// 			}}
	// 			onPointerUp={() => {
	// 				game.levelSelector.touchEnd();
	// 				if (
	// 					isDownRef.current &&
	// 					Math.abs(mainRotation + (level - 1) * levelAngle) <
	// 						angleThreshold
	// 				) {
	// 					game.startLevel(level);
	// 				}
	// 				isDownRef.current = false;
	// 			}}
	// 			onPointerUpOutside={() => {
	// 				game.levelSelector.touchEnd();
	// 				isDownRef.current = false;
	// 			}}
	// 		/>
	// 		<LevelCardContents game={game} level={level} name={name} />
	// 	</container>
	// );
}
