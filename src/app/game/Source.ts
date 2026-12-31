import { Graphics, Sprite, Texture, ViewContainerOptions } from "pixi.js";
import { Shockwave } from "./Shockwave";
import { Freeze } from "./Freeze";
import { Game } from "./Game";
import { Container } from "../../PausableContainer";
import { engine } from "../getEngine";

export class Source extends Container {
	private healthMax = 100;
	private healthCurrent = this.healthMax;
	isDestroyed = false;

	radiusX = 50;
	radiusY = 50;

	private sprite: Sprite;
	private healthBar: Graphics;

	constructor(
		options: ViewContainerOptions & { game: Game; isDestroyed?: false },
	) {
		super(options);
		if (options.isDestroyed) {
			this.destroy();
		}

		this.sprite = this.addChild(
			new Sprite({
				anchor: 0.5,
			}),
		);

		this.healthBar = this.addChild(new Graphics());
		options.game.sourcesHealthLayer.attach(this.healthBar);

		this.update();
	}

	update() {
		if (this.isDestroyed) {
			this.sprite.texture = Texture.from(
				`Source1_Closed_Lvl${
					1 + Math.floor((this.healthCurrent / this.healthMax) * 3)
				}.png`,
			);
		} else {
			this.sprite.texture = Texture.from("Source1_Open.png");
		}

		const width = 100;
		const height = 8;
		const dy = 70;
		this.healthBar.clear();
		this.healthBar
			.rect(-width / 2, -height / 2 - dy, 100, height)
			.fill(this.isDestroyed ? 0x2a2a2a : 0xd40700);
		this.healthBar
			.rect(
				-width / 2,
				-height / 2 - dy,
				(100 * this.healthCurrent) / this.healthMax,
				height,
			)
			.fill(this.isDestroyed ? 0x00d4ff : 0x11c900);
	}

	destroy() {
		if (!this.isDestroyed) {
			engine().audio.playSound("SourceDestroyed", { volume: 1 });
			// setTimeout(() => {
			// 	void SourceDestroyed.play({ volume: 1 });
			// }, 200);
		}
		this.isDestroyed = true;
		this.healthCurrent = 0;
	}

	shockwave(delta: number, shockwaves: Shockwave[]) {
		const damage = 0.05;
		for (const shockwave of shockwaves) {
			if (shockwave.type == "push") {
				continue;
			}
			const strength = shockwave.strengthAt(this.position, delta);
			this.healthCurrent -= strength * damage;
		}
		if (this.healthCurrent < 0) {
			this.destroy();
		}
		this.update();
	}

	heal(delta: number, healingForce: number, freezes: Freeze[]) {
		const freezeFactor = 1 / 6;
		for (const freeze of freezes) {
			healingForce *= freezeFactor ** freeze.freezeFactor(this.position);
		}

		this.healthCurrent += healingForce * delta;
		if (this.healthCurrent > this.healthMax) {
			this.healthCurrent = this.healthMax;
			this.isDestroyed = false;
			// void SourceReopen.play({ volume: 0.5 });
		}
		this.update();
	}

	needsRepair() {
		return (
			this.isDestroyed || this.healthCurrent < (this.healthMax * 3) / 4
		);
	}
}
