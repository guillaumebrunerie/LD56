import {
	Graphics,
	Rectangle,
	Sprite,
	Texture,
	ViewContainerOptions,
} from "pixi.js";
import { Game } from "./Game";
import { PowerUp } from "./levels";
import { Container } from "../../PausableContainer";

const PowerUpTexture = {
	shockwave: "PowerUp1.png",
	push: "PowerUp2.png",
	bomb: "PowerUp3.png",
	hologram: "PowerUp4.png",
	freeze: "PowerUp5.png",
};

const PowerUpTextureOn = {
	shockwave: "PowerUp1On.png",
	push: "PowerUp2On.png",
	bomb: "PowerUp3On.png",
	hologram: "PowerUp4On.png",
	freeze: "PowerUp5On.png",
};

export class PowerUpButton extends Container {
	private bg: Sprite;
	private sprite: Sprite;
	private buttonMask: Graphics;
	private game: Game;
	private powerUp: PowerUp;

	constructor(
		options: ViewContainerOptions & { game: Game; powerUp: PowerUp },
	) {
		super(options);
		this.powerUp = options.powerUp;

		this.game = options.game;
		this.game.addToTicker(this);

		this.bg = this.addChild(
			new Sprite({
				anchor: 0.5,
				alpha: 0.25,
			}),
		);

		this.buttonMask = this.addChild(new Graphics());

		this.sprite = this.addChild(
			new Sprite({
				anchor: 0.5,
				mask: this.buttonMask,
				hitArea: new Rectangle(-75, -75, 150, 150),
				eventMode: "static",
			}),
		);

		this.sprite.on("pointerdown", () => {
			this.game.selectPowerUp(this.powerUp);
		});
	}

	texture() {
		return this.game.activePowerUp == this.powerUp ?
				Texture.from(PowerUpTextureOn[this.powerUp])
			:	Texture.from(PowerUpTexture[this.powerUp]);
	}

	update() {
		this.sprite.texture = this.texture();
		this.bg.texture = this.texture();

		const maskY =
			(100 * this.game.cooldowns[this.powerUp]) /
				this.game.delays[this.powerUp] -
			50;
		if (maskY == -50) {
			this.removeChild(this.buttonMask);
			this.sprite.mask = null;
		} else {
			this.addChild(this.buttonMask);
			this.sprite.mask = this.buttonMask;
			this.buttonMask.clear();
			this.buttonMask.rect(-200, maskY, 400, 400).fill(0xffffff);
		}
	}
}
