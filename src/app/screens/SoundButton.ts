import { FancyButton } from "@pixi/ui";
import { Container } from "pixi.js";
import { Label } from "../ui/Label";
import { userSettings } from "../utils/userSettings";

export class SoundButton extends Container {
	private button: FancyButton;
	constructor() {
		super();
		this.button = new FancyButton({});
		this.button.onPress.connect(() => {
			this.toggleSound();
		});
		this.button.position.set(135, 40);
		this.updateButton();
		this.addChild(this.button);
	}

	isSoundOn() {
		return userSettings.getMasterVolume() > 0.5;
	}

	updateButton() {
		this.button.textView = new Label({
			text: this.isSoundOn() ? "Sound on" : "Sound off",
			style: {
				letterSpacing: 4,
				lineHeight: 50,
				stroke: {
					width: 3,
					color: "#333",
				},
				align: "center",

				fontSize: 25,
				fontFamily: "Heroes Legend",
				fill: this.isSoundOn() ? "#DDD" : "#448",
				dropShadow: {
					angle: 90,
					distance: 3,
				},
			},
		});
	}

	prepare() {}

	toggleSound() {
		if (this.isSoundOn()) {
			userSettings.setMasterVolume(0);
		} else {
			userSettings.setMasterVolume(1);
		}
		this.updateButton();
	}
}
