import { FancyButton } from "@pixi/ui";
import { TextStyleOptions, Container, ViewContainerOptions } from "pixi.js";
import { Label } from "../ui/Label";
import { GameScreen } from "../screens/GameScreen";
import { engine } from "../getEngine";

export const buttonStyle: TextStyleOptions = {
	fontFamily: "Heroes Legend",
	fontSize: 50,
	letterSpacing: 4,
	lineHeight: 50,
	fill: "#DDD",
	stroke: {
		width: 3,
		color: "#333",
	},
	dropShadow: {
		angle: 90,
		distance: 6,
	},
	align: "center",
};

export class MenuButton extends Container {
	constructor(
		options: ViewContainerOptions & {
			text: string;
			onClick: (gameScreen: GameScreen) => void;
		},
	) {
		super(options);
		const button = this.addChild(
			new FancyButton({
				anchor: 0.5,
				text: new Label({
					text: options.text,
					style: buttonStyle,
				}),
			}),
		);
		button.on("pointerup", () => {
			const navigation = engine().navigation;
			navigation.dismissPopup();
			options.onClick(navigation.currentScreen as GameScreen);
		});
	}
}
