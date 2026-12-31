import { Assets, Sprite } from "pixi.js";
import { MenuButton } from "./MenuButton";
import { Popup } from "./Popup";

export class GameOverPopup extends Popup {
	constructor() {
		super();

		this.addChild(
			new Sprite({
				texture: Assets.get("main/BtnGameTxt.png"),
				anchor: 0.5,
				y: 450 - 1080 / 2,
			}),
		);

		this.addChild(
			new Sprite({
				texture: Assets.get("main/BtnOverTxt.png"),
				anchor: 0.5,
				y: 450 - 1080 / 2,
			}),
		);

		this.addChild(
			new MenuButton({
				x: -320,
				y: 380,
				text: "Main menu",
				onClick: (gameScreen) => {
					gameScreen.mainMenu();
				},
			}),
		);

		this.addChild(
			new MenuButton({
				x: 320,
				y: 380,
				text: "Restart",
				onClick: (gameScreen) => {
					gameScreen.restart();
				},
			}),
		);
	}
}
