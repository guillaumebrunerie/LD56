import { FancyButton } from "@pixi/ui";
import { Container, Sprite } from "pixi.js";
import { engine } from "../getEngine";
import { Label } from "../ui/Label";
import { SoundButton } from "./SoundButton";
import { LevelSelectorScreen } from "./LevelSelectorScreen";
import { GameScreen } from "./GameScreen";

export class StartScreen extends Container {
	public static assetBundles = ["main"];

	private background: Sprite;
	private startButton: FancyButton;

	constructor() {
		super();

		this.background = Sprite.from("Logo.jpg");
		this.background.anchor.set(0.5);
		this.addChild(this.background);

		this.startButton = new FancyButton({
			text: new Label({
				text: "Click to start",
				style: {
					fontFamily: "Laffayette Comic Pro",
					fontSize: 50,
					letterSpacing: 4,
					lineHeight: 50,
					stroke: {
						width: 3,
						color: "#333",
					},
					fill: "#FFFFFF",
					align: "center",
				},
			}),
			anchor: 0.5,
			animations: {
				hover: {
					props: {
						scale: { x: 1.1, y: 1.1 },
					},
					duration: 100,
				},
				pressed: {
					props: {
						scale: { x: 0.9, y: 0.9 },
					},
					duration: 100,
				},
			},
		});
		this.startButton.on("pointertap", () => {
			this.startGame();
		});
		this.addChild(this.startButton);

		this.addChild(new SoundButton());
	}

	/** Resize the screen, fired whenever window size changes  */
	public resize(width: number, height: number) {
		this.background.position.set(width * 0.5, height * 0.5);
		this.background.scale.set(
			width / this.background.texture.width,
			height / this.background.texture.height,
		);

		this.startButton.position.set(width * 0.5, (height * 900) / 1080);
	}

	startGame() {
		// engine().navigation.showScreen(LevelSelectorScreen);
		engine().navigation.showScreen(GameScreen);
	}
}
