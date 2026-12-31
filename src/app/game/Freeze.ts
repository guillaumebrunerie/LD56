import { Sprite, Texture, Ticker, ViewContainerOptions } from "pixi.js";
import { getDistance, Point } from "../../engine/utils/maths";
import { animate } from "motion";
import { Game } from "./Game";
import { Container } from "../../PausableContainer";

export class Freeze extends Container {
	appearDuration = 0.3;
	activeDuration = 5;
	disappearDuration = 1.5;
	radius = 250;

	timeout = this.appearDuration;

	strength = 1;
	private isActive = false;
	private sprite: Sprite;

	private game: Game;

	constructor(options: ViewContainerOptions & { game: Game }) {
		super(options);

		this.game = options.game;
		this.game.addToTicker(this);

		this.sprite = this.addChild(
			new Sprite({
				texture: Texture.from("FrozenArea"),
				anchor: 0.5,
				alpha: 0.7,
				scale: 0,
			}),
		);

		animate(
			this.sprite.scale,
			{ x: this.radius / 150, y: this.radius / 150 },
			{ duration: this.appearDuration },
		).then(() => {
			this.timeout = this.activeDuration;
			this.isActive = true;
		});
	}

	update(ticker: Ticker) {
		this.timeout -= ticker.deltaMS / 1000;
		if (this.timeout < 0 && this.isActive) {
			animate<Freeze>(
				this,
				{ strength: 0 },
				{ duration: this.disappearDuration },
			);
			animate(
				this.sprite,
				{ alpha: 0 },
				{ duration: this.disappearDuration },
			).then(() => this.destroy());
		}
	}

	freezeFactor(pos: Point) {
		if (getDistance(pos, this) >= this.radius) {
			return 0;
		}
		return this.isActive ? this.strength : 0;
	}
}
