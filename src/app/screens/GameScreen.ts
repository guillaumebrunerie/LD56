import { Assets, Container } from "pixi.js";
import { Game } from "../game/Game";
import { engine } from "../getEngine";
import { StartScreen } from "./StartScreen";
import { ButtonOptions, FancyButton } from "@pixi/ui";
import { PausePopup } from "../popups/PausePopup";

class PauseButton extends FancyButton {
	constructor(options: ButtonOptions & { gameScreen: GameScreen }) {
		super({
			...options,
			defaultView: Assets.get("PauseBtn.png"),
		});

		this.on("pointerdown", () => {
			options.gameScreen.pause();
			engine().navigation.presentPopup(PausePopup);
		});
	}
}

export class GameScreen extends Container {
	private game?: Game;
	private level = 1;

	constructor() {
		super();

		const pauseButton = this.addChild(
			new PauseButton({
				anchorX: 1,
				anchorY: 0,
				gameScreen: this,
			}),
		);
		pauseButton.position.set(1920 - 20, 20);
	}

	resize(width: number, height: number) {
		this.scale.set(Math.min(width / 1920, height / 1080));
		this.pivot.set(1920 / 2, 1080 / 2);
		this.position.set(width / 2, height / 2);
	}

	async show() {
		this.alpha = 1;
		this.startGame();
	}

	// update(ticker: Ticker) {
	// 	this.game?.update(ticker);
	// }

	async pause() {
		this.game?.pause();
	}

	async resume() {
		this.game?.resume();
	}

	startGame() {
		this.game?.destroy();
		this.game = this.addChildAt(new Game(), 0);
		this.game.startLevel(this.level);
	}

	nextLevel() {
		this.level++;
		this.startGame();
	}

	mainMenu() {
		this.game?.destroy();
		engine().navigation.showScreen(StartScreen);
	}

	restart() {
		this.startGame();
	}
}
