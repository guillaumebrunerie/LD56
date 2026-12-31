import {
	AnimatedSprite,
	Assets,
	Sprite,
	Spritesheet,
	Texture,
	Ticker,
	ViewContainerOptions,
} from "pixi.js";
import { clamp, getDistanceSq } from "../../engine/utils/maths";
import { Source } from "./Source";
import { Freeze } from "./Freeze";
import { Shockwave } from "./Shockwave";
import { Game } from "./Game";
import { Container } from "../../PausableContainer";
import { engine } from "../getEngine";

const hologramDuration = 10;

export class Target extends Container {
	lt = 0;
	item: number;
	speedPerAnt = 2;
	state: "appearing" | "idle" | "disappearing" = "appearing";
	onIdle: (target: this) => void;
	isHologram: boolean;
	hologramTimeout = 0;
	gt = 0;

	game: Game;

	radiusX = 65;
	radiusY = 57;

	private hologram?: AnimatedSprite;
	private disappearSprite?: AnimatedSprite;
	private sprite?: Sprite;

	constructor(
		options: ViewContainerOptions & {
			game: Game;
			item: number;
			onIdle: (target: Target) => void;
			hologram?: boolean;
		},
	) {
		super(options);
		this.item = options.item;
		this.onIdle = options.onIdle;
		this.isHologram = !!options.hologram;
		if (this.isHologram) {
			this.speedPerAnt = 0;
			this.hologramTimeout = hologramDuration;
		}

		if (this.isHologram) {
			this.hologram = this.addChild(
				new AnimatedSprite({
					textures: Assets.get("Hologram.json").animations.Hologram,
					animationSpeed: 20 / 60,
					anchor: 0.5,
					loop: true,
					autoPlay: true,
					alpha: 0,
				}),
			);
			this.animate(
				this.hologram,
				{ alpha: 1 },
				{ duration: this.appearDuration },
			).then(() => this.setIdle());
		} else {
			const animOptions = {
				duration: this.appearDuration,
				delay: this.appearOffset,
				ease: (t: number) => t * t,
			};

			const shadow = this.addChild(
				new Sprite({
					texture: Texture.from("Target_Shadow.png"),
					anchor: 0.5,
					alpha: 0,
					scale: 3,
				}),
			);
			this.animate(shadow, { alpha: 1 }, animOptions);
			this.animate(shadow.scale, { x: 1, y: 1 }, animOptions);

			this.sprite = this.addChild(
				new Sprite({
					texture: Texture.from(`Target${this.item}.png`),
					anchor: 0.5,
					alpha: 0,
					scale: 4,
					y: -800,
				}),
			);
			this.animate(this.sprite, { alpha: 1, y: 0 }, animOptions);
			this.animate(this.sprite.scale, { x: 1, y: 1 }, animOptions).then(
				() => this.setIdle(),
			);

			this.disappearSprite = this.addChild(
				new AnimatedSprite({
					textures: Assets.get<Spritesheet>(
						`Target${this.item}End.json`,
					).animations[`Target${this.item}End`],
					animationSpeed: 20 / 60,
					visible: false,
					loop: false,
					anchor: 0.5,
				}),
			);
		}

		this.game = options.game;
		this.game.addToTicker(this);
	}

	appearOffset = 1;
	appearDuration = 0.7;

	update(ticker: Ticker) {
		const delta = ticker.deltaMS / 1000;
		this.lt += delta;
		this.gt += delta;
		this.hologramTimeout -= delta;
		if (this.hologramTimeout < 0) {
			this.hologramTimeout = 0;
		}
		switch (this.state) {
			case "idle": {
				if (this.isHologram && this.hologramTimeout == 0) {
					this.state = "disappearing";
					this.animate(
						this.hologram!,
						{ alpha: 0 },
						{ duration: this.disappearDuration },
					).then(() => {
						this.destroy();
					});
				}
				break;
			}
		}

		const margin = 30;
		this.x = clamp(this.x, margin, 1920 - margin);
		this.y = clamp(this.y, margin, 1080 - margin);
	}

	setIdle() {
		this.lt = 0;
		this.state = "idle";
		this.onIdle(this);
	}

	freezeFactor = 1 / 6;
	carry(delta: number, force: number, sources: Source[], freezes: Freeze[]) {
		if (sources.length == 0) {
			return { dx: 0, dy: 0 };
		}
		let speed = force * this.speedPerAnt;

		for (const freeze of freezes) {
			speed *= this.freezeFactor ** freeze.freezeFactor(this.position);
		}

		const sortedSources = [...sources];
		sortedSources.sort((a, b) => {
			return getDistanceSq(a, this) - getDistanceSq(b, this);
		});

		let destinationIndex = 0;
		while (destinationIndex < sources.length - 1) {
			if (Math.random() < 0.7) {
				break;
			}
			destinationIndex++;
		}

		const destination = sortedSources[destinationIndex];
		const angle = Math.atan2(
			destination.y - this.y,
			destination.x - this.x,
		);
		const dx = Math.cos(angle) * speed * delta;
		const dy = Math.sin(angle) * speed * delta;
		this.x += dx;
		this.y += dy;
		return { dx, dy };
	}

	isCloseToSource(sources: Source[]) {
		for (const source of sources) {
			if (
				!source.isDestroyed &&
				getDistanceSq(source, this.position) < 5 * 5
			) {
				return true;
			}
		}
		return false;
	}

	shockwaveSpeed = 5;
	shockwave(delta: number, shockwaves: Shockwave[]) {
		if (this.state == "disappearing") {
			return;
		}
		for (const shockwave of shockwaves) {
			const { dx, dy } = shockwave.speedAt(this.position, delta);

			let factor = Math.random() * this.shockwaveSpeed;
			if (shockwave.type == "push") {
				factor *= 30;
			}
			if (this.isHologram) {
				factor = 0;
			}
			this.x += dx * factor;
			this.y += dy * factor;
		}
	}

	disappear() {
		this.lt = 0;
		this.state = "disappearing";

		if (this.sprite) {
			this.sprite.visible = false;
		}
		if (this.disappearSprite) {
			this.disappearSprite.visible = true;
			this.disappearSprite.play();
			this.disappearSprite.onComplete = () => {
				this.game.gameOver();
				this.disappearSprite!.visible = false;
			};
		}

		engine().audio.playSound("TargetEnd", { volume: 0.5 });
		// void Music.pause();
		// void TargetEnd.play({ volume: 0.5 });
	}

	disappearDuration = 0.85;
}
