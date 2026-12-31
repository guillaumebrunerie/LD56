import { Assets, Graphics, Sprite } from "pixi.js";
import { Popup } from "./Popup";
import { buttonStyle, MenuButton } from "./MenuButton";
import { Label } from "../ui/Label";
import { engine } from "../getEngine";

export class PausePopup extends Popup {
	constructor() {
		super({ screenTint: "#fdfdfd" });

		const backdrop = this.addChild(new Graphics());
		backdrop.context
			.rect(-1920 / 2, -1080 / 2, 1920, 1080)
			.fill("#00000001");
		backdrop.interactive = true;
		backdrop.cursor = "pointer";
		backdrop.on("pointerdown", () => {
			engine().navigation.currentScreen?.resume?.();
			this.dismiss();
		});

		this.addChild(
			new Sprite({
				texture: Assets.get("BtnGamePausedTxt.png"),
				anchor: 0.5,
				scale: 1.5,
				y: -90,
			}),
		);

		this.addChild(
			new MenuButton({
				x: -320,
				y: 310,
				text: "Main menu",
				onClick: (gameScreen) => {
					gameScreen.mainMenu();
				},
			}),
		);

		this.addChild(
			new MenuButton({
				x: 320,
				y: 310,
				text: "Restart",
				onClick: (gameScreen) => {
					gameScreen.restart();
				},
			}),
		);

		this.addChild(
			new Label({
				text: "(click anywhere to resume)",
				y: 440,
				style: {
					...buttonStyle,
					fontSize: 20,
					dropShadow: {
						angle: 90,
						distance: 3,
					},
				},
			}),
		);
	}
}
