import { Assets, Sprite } from "pixi.js";
import { MenuButton } from "./MenuButton";
import { Popup } from "./Popup";

class AnyWinPopup extends Popup {
	constructor(isLastLevel: boolean) {
		super();

		this.addChild(
			new Sprite({
				texture: Assets.get("main/BtnLevelTxt.png"),
				anchor: 0.5,
				y: -140,
			}),
		);

		this.addChild(
			new Sprite({
				texture: Assets.get("main/BtnCompleteTxt.png"),
				anchor: 0.5,
				y: -140,
			}),
		);

		this.addChild(
			new MenuButton({
				x: isLastLevel ? 0 : -320,
				y: 310,
				text: "Main menu",
				onClick: (gameScreen) => {
					gameScreen.mainMenu();
				},
			}),
		);

		if (!isLastLevel) {
			this.addChild(
				new MenuButton({
					x: 320,
					y: 310,
					text: "Next level",
					onClick: (gameScreen) => {
						gameScreen.nextLevel();
					},
				}),
			);
		}
	}
}

export class WinPopup extends AnyWinPopup {
	constructor() {
		super(false);
	}
}

export class WinLastLevelPopup extends AnyWinPopup {
	constructor() {
		super(true);
	}
}
