import {
	AnimatedSprite,
	Assets,
	Sprite,
	Text,
	TextStyleOptions,
	Texture,
	Ticker,
	ViewContainerOptions,
} from "pixi.js";
import { Game } from "./Game";
import { Container } from "../../PausableContainer";

export class Bomb extends Container {
	timeout: number;
	duration = 3;

	private seconds: Text;
	private hundreds: Text;
	private game: Game;

	constructor(options: ViewContainerOptions & { game: Game }) {
		super(options);
		this.timeout = this.duration;

		this.game = options.game;
		this.game.addToTicker(this);

		this.addChild(
			new Sprite({
				texture: Texture.from("Target_Shadow"),
				anchor: 0.5,
				scale: 0.6,
				y: 10,
			}),
		);

		const textures = Assets.get("BombCountdown").animations.BombCountdown;
		this.addChild(
			new AnimatedSprite({
				textures,
				anchor: 0.5,
				animationSpeed: textures.length / this.duration / 60,
				autoPlay: true,
			}),
		);

		const style: Partial<TextStyleOptions> = {
			fontSize: 50,
			letterSpacing: 4,
			lineHeight: 50,
			align: "center",
			stroke: "red",
			fill: "white",
			fontWeight: "600",
			fontFamily: "Digital Display Tfb",
		};

		this.seconds = new Text({
			style,
			anchor: 0.5,
			scale: 0.5,
			x: -25 / 2,
			y: -5,
		});
		this.addChild(this.seconds);

		this.addChild(
			new Text({
				text: `:`,
				style,
				anchor: 0.5,
				scale: 0.5,
				x: -9 / 2,
				y: -5,
			}),
		);

		this.hundreds = new Text({
			style,
			anchor: 0.5,
			scale: 0.5,
			x: 18 / 2,
			y: -5,
		});
		this.addChild(this.hundreds);
	}

	update(ticker: Ticker) {
		this.timeout -= ticker.deltaMS / 1000;
		if (this.timeout < 0) {
			this.timeout = 0;
			this.game.explodeBomb(this);
			this.destroy();
			return;
		}

		const digit1 = Math.floor(this.timeout);
		const digit2 = Math.floor(10 * (this.timeout - digit1));
		const digit3 = Math.floor(100 * (this.timeout - digit1 - digit2 / 10));
		this.seconds.text = `${digit1}`;
		this.hundreds.text = `${digit2}${digit3}`;
	}
}
