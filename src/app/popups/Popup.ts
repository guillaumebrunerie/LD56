import { BlurFilter, ColorSource, Container } from "pixi.js";
import { engine } from "../getEngine";

export class Popup extends Container {
	screenTint: ColorSource;

	constructor(options?: { screenTint?: ColorSource }) {
		super();
		this.screenTint = options?.screenTint || "#bbb";
	}

	async show() {
		const screen = engine().navigation.currentScreen!;
		screen.filters = [new BlurFilter({ strength: 4 })];
		screen.tint = this.screenTint;
	}

	async hide() {
		const screen = engine().navigation.currentScreen!;
		screen.filters = null;
		screen.tint = "#fff";
	}

	resize(width: number, height: number) {
		this.scale.set(Math.min(width / 1920, height / 1080));
		this.position.set(width / 2, height / 2);
	}

	dismiss() {
		engine().navigation.dismissPopup();
	}
}
