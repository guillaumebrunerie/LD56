import {
	Assets,
	Cache,
	PointData,
	RenderLayer,
	Sprite,
	Ticker,
	ViewContainerOptions,
} from "pixi.js";
import { Container } from "../../PausableContainer";
import { Ant } from "../game/Ant";
import { levels } from "../game/levels";
import { distanceToNearestIncrement } from "../../engine/utils/maths";
import { LevelCard } from "./LevelCard";

import { userSettings } from "../utils/userSettings";
import { engine } from "../getEngine";
import { SoundButton } from "./SoundButton";

const snapshotDelay = 0.1;
export const levelAngle = 2 * Math.PI * 0.21;

export class LevelSelectorScreen extends Container {
	public static assetBundles = ["main"];

	lt = 0;
	lastLevel = userSettings.getLastUnlockedLevel();
	speed = 0;
	center = { x: 1920 / 2, y: 1300 };
	touchPoint: PointData | null = null;
	ants: Container<Ant>;
	moonContainer: Container;
	skyContainer: Container;
	shadowOverlay: Sprite;

	lastSnapshot: { lt: number; rotation: number } = { lt: 0, rotation: 0 };
	nextSnapshot: { lt: number; rotation: number } = { lt: 0, rotation: 0 };

	constructor(options?: ViewContainerOptions) {
		super(options);
		// return (
		// 	<container>
		// 		<Rectangle
		// 			x={0}
		// 			y={0}
		// 			width={1920}
		// 			height={1080}
		// 			draw={() => {}}
		// 			alpha={0}
		// 			eventMode="static"
		// 			onPointerDown={(e: FederatedPointerEvent) => {
		// 				game.levelSelector.touchStart({ ...e.global });
		// 			}}
		// 			onGlobalPointerMove={(e: FederatedPointerEvent) => {
		// 				game.levelSelector.touchDrag({ ...e.global });
		// 			}}
		// 			onPointerUp={() => {
		// 				game.levelSelector.touchEnd();
		// 			}}
		// 			onPointerUpOutside={() => {
		// 				game.levelSelector.touchEnd();
		// 			}}
		// 		/>

		this.skyContainer = this.addChild(new Container({ scale: 1.62 }));
		this.skyContainer.addChild(
			new Sprite({
				texture: Assets.get("MenuMoonSky"),
			}),
			new Sprite({
				texture: Assets.get("MenuMoonSky"),
				rotation: Math.PI / 2,
			}),
			new Sprite({
				texture: Assets.get("MenuMoonSky"),
				rotation: Math.PI,
			}),
			new Sprite({
				texture: Assets.get("MenuMoonSky"),
				rotation: (3 * Math.PI) / 2,
			}),
		);
		this.skyContainer.interactive = true;
		this.skyContainer.on("pointerdown", (e) => {
			this.touchStart({ ...e.global });
		});
		this.skyContainer.on("globalpointermove", (e) => {
			this.touchDrag({ ...e.global });
		});
		this.skyContainer.on("pointerup", () => {
			this.touchEnd();
		});
		this.skyContainer.on("pointerupoutside", () => {
			this.touchEnd();
		});

		this.moonContainer = this.addChild(
			new Container({
				rotation: -levelAngle * (this.lastLevel - 1),
			}),
		);

		this.moonContainer.addChild(
			new Sprite({
				texture: Assets.get("MenuMoon"),
				anchor: 0.5,
			}),
		);

		// + shadows
		this.ants = this.moonContainer.addChild(new Container<Ant>());
		this.ants.scale = 0.5;

		for (let i = 0; i < 100; i++) {
			const ant = this.ants.addChild(new Ant());
			ant.initCircle(915);
		}

		this.moonContainer.addChild(
			new Sprite({
				texture: Assets.get("MenuMoonGlow"),
				blendMode: "add",
				anchor: 0.5,
			}),
		);

		this.shadowOverlay = this.addChild(
			new Sprite({
				texture: Assets.get("MenuMoon_Shadow2"),
				blendMode: "multiply",
				anchor: 0.5,
				alpha: 0.85,
				y: -100,
			}),
		);

		const levelLayer = new RenderLayer();
		this.addChild(levelLayer);

		levels.forEach(({ name: levelName }, i) =>
			this.moonContainer.addChild(
				levelLayer.attach(
					new LevelCard({
						level: i + 1,
						levelName,
						lastLevel: this.lastLevel,
						rotation: i * levelAngle,
					}),
				),
			),
		);

		this.addChild(new SoundButton());

		// 		<sprite
		// 			anchor={0.5}
		// 			scale={2}
		// 			texture={MenuMoon_Shadow2}
		// 			blendMode="multiply"
		// 			alpha={0.3}
		// 			x={game.levelSelector.center.x}
		// 			y={game.levelSelector.center.y - 100}
		// 		/>
		// 		<PauseButton game={game} />
		// 		{game.isPaused && <LevelSelectPauseScreen game={game} />}
		// 		{/* <sprite */}
		// 		{/* 	anchor={0.5} */}
		// 		{/* 	scale={2} */}
		// 		{/* 	texture={MenuMoon_Shadow} */}
		// 		{/* 	// blendMode="color-burn" */}
		// 		{/* 	tint={"#0000FF"} */}
		// 		{/* 	alpha={0} */}
		// 		{/* 	x={game.levelSelector.center.x} */}
		// 		{/* 	y={game.levelSelector.center.y - 100} */}
		// 		{/* /> */}
		// 	</container>
		// );
	}

	resize(width: number, height: number) {
		this.moonContainer.x = width / 2;
		this.moonContainer.y = (height * 1300) / 1080;
		this.moonContainer.scale = (width / 1920) * 2;

		this.shadowOverlay.x = width / 2;
		this.shadowOverlay.y = (height * 1200) / 1080;
		this.shadowOverlay.scale = (width / 1920) * 2;

		this.skyContainer.x = width / 2;
		this.skyContainer.y = (height * 1300) / 1080;
	}

	public async show() {
		engine().audio.playMusic("MusicMenu", { volume: 0.5 });
	}

	resetLastLevel() {
		clearStorageLastUnlockedLevel();
		this.lastLevel = 1;
	}

	unlockNextLevel(level: number) {
		this.lastLevel = Math.max(
			this.lastLevel,
			Math.min(levels.length, level + 1),
		);
		userSettings.setLastUnlockedLevel(this.lastLevel);
		this.rotation -= levelAngle;
	}

	update(ticker: Ticker) {
		const delta = ticker.deltaMS / 1000;
		this.lt += delta;
		for (const ant of this.ants.children) {
			ant.update(ticker);
		}
		this.skyContainer.rotation += delta * 0.01;
		if (this.touchPoint) {
			if (this.lastSnapshot.lt + snapshotDelay < this.lt) {
				this.lastSnapshot = this.nextSnapshot;
				this.nextSnapshot = {
					lt: this.lt,
					rotation: this.moonContainer.rotation,
				};
			}
			return;
		}
		const dangle = distanceToNearestIncrement(
			this.moonContainer.rotation,
			levelAngle,
			-levelAngle * (this.lastLevel - 1),
			0,
			this.speed,
		);
		this.speed = dangle * 10;
		const nextSpeed = (dangle - delta * this.speed) * 10;
		this.moonContainer.rotation += (delta * (this.speed + nextSpeed)) / 2;
	}

	getTouchAngle() {
		if (!this.touchPoint) {
			throw new Error("Invalid call to getTouchAngle");
		}
		const dx = this.touchPoint.x - this.center.x;
		const dy = this.touchPoint.y - this.center.y;
		return Math.atan2(dy, dx);
	}

	touchStart(point: PointData) {
		this.nextSnapshot = {
			lt: this.lt,
			rotation: this.moonContainer.rotation,
		};
		this.touchPoint = point;
		this.speed = 0;
	}

	touchDrag(point: PointData) {
		if (!this.touchPoint) {
			return;
		}
		const previousAngle = this.getTouchAngle();
		this.touchPoint = point;
		const newAngle = this.getTouchAngle();
		const deltaAngle = newAngle - previousAngle;
		this.moonContainer.rotation += deltaAngle;
	}

	touchEnd() {
		if (!this.touchPoint) {
			return;
		}
		this.touchPoint = null;
		this.speed =
			(this.moonContainer.rotation - this.lastSnapshot.rotation) /
			(this.lt - this.lastSnapshot.lt);
		this.nextSnapshot = {
			lt: this.lt,
			rotation: this.moonContainer.rotation,
		};
	}
}
