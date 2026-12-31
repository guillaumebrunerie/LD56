import {
	AnimatedSprite,
	Assets,
	ColorMatrixFilter,
	Sprite,
	Spritesheet,
	Texture,
	Ticker,
	ViewContainerOptions,
} from "pixi.js";
import { Point, randomAroundPoint } from "../../engine/utils/maths";
import { randomItem } from "../../engine/utils/random";
import { Source } from "./Source";
import { Target } from "./Target";
import { Shockwave } from "./Shockwave";
import { Freeze } from "./Freeze";
import { Game } from "./Game";
import { Container } from "../../PausableContainer";
import { engine } from "../getEngine";

const darkFilter = new ColorMatrixFilter();
darkFilter.matrix = [
	0,
	0,
	0,
	0,
	0x10 / 256,
	0,
	0,
	0,
	0,
	0x10 / 256,
	0,
	0,
	0,
	0,
	0x10 / 256,
	0,
	0,
	0,
	1,
	0,
];

const shadowPosition = { x: 1, y: 2 };

export class Ant extends Container {
	private shadow: AnimatedSprite;
	private sprite: AnimatedSprite;
	private bloodStain: Sprite;
	private body: Sprite;
	private game?: Game;

	lt = 0;
	destination: Point | null = null;
	target: Target | Source | null = null;
	speed: number;
	state:
		| "appearing"
		| "walking"
		| "carrying"
		| "dead"
		| "winning"
		| "stunned";
	level: number;
	circularEdge = false;
	edgeRadius = 0;

	antWalk: Record<number, Texture[]> = {
		1: Assets.get<Spritesheet>("Ant1.json").animations.Ant1,
		2: Assets.get<Spritesheet>("Ant2.json").animations.Ant2,
		3: Assets.get<Spritesheet>("Ant3.json").animations.Ant3,
	};

	get direction() {
		return this.rotation - Math.PI / 2;
	}

	set direction(value: number) {
		this.rotation = value + Math.PI / 2;
	}

	constructor(
		options?: ViewContainerOptions & { game?: Game; source?: Source },
	) {
		super(options);
		this.game = options?.game;
		this.level = 1;
		if (Math.random() < 0.2) {
			this.level = 2;
		}
		if (Math.random() < 0.05) {
			this.level = 3;
		}

		this.speed =
			[0, 200, 160, 120][this.level] + (Math.random() - 0.5) * 100;

		if (!options?.source) {
			const x = Math.random() * 1920;
			const y = Math.random() * 1080;
			this.x = x;
			this.y = y;
			this.destination = null;
			this.target = null;
			this.direction = Math.random() * Math.PI * 2;
			this.state = "walking";
		} else {
			const { x, y } = randomAroundPoint(options.source, 20);
			this.state = "appearing";
			this.position = { x, y };
		}

		this.shadow = this.addChild(
			new AnimatedSprite({
				textures: this.antWalk[this.level],
				// filters: [darkFilter],
				tint: 0x000000,
				animationSpeed: 20 / 60,
				autoPlay: true,
				anchor: 0.5,
				position: shadowPosition,
				alpha: 0.6,
				autoUpdate: false,
			}),
		);
		this.game?.antShadows.attach(this.shadow);

		this.sprite = this.addChild(
			new AnimatedSprite({
				textures: this.antWalk[this.level],
				animationSpeed: 20 / 60,
				autoPlay: true,
				anchor: 0.5,
				autoUpdate: false,
			}),
		);

		this.bloodStain = this.addChild(
			new Sprite({
				texture: Texture.from(`Ant_BloodStain.png`),
				anchor: 0.5,
				visible: false,
				blendMode: "overlay",
			}),
		);
		this.game?.antShadows.attach(this.bloodStain);

		this.body = this.addChild(
			new Sprite({
				texture: Texture.from(`Ant${this.level}_Dead.png`),
				anchor: 0.5,
				visible: false,
			}),
		);

		this.game?.addToTicker(this);
	}

	initCircle(radius: number) {
		const { x, y } = randomAroundPoint({ x: 0, y: 0 }, radius);
		this.position = { x, y };
		this.destination = null;
		this.target = null;
		this.direction = Math.random() * Math.PI * 2;
		this.state = "walking";
		this.circularEdge = true;
		this.edgeRadius = radius;
	}

	pickTarget() {
		const targets = this.game!.targets.children;
		const sources = this.game!.sources.children;
		const hasSource = sources.some((source) => !source.isDestroyed);
		const toChooseFrom = [
			...targets.filter(() => hasSource),
			...sources.filter((source) => source.needsRepair()),
		];
		if (this.target && toChooseFrom.includes(this.target)) {
			return; // All good
		}
		if (toChooseFrom.length == 0) {
			return;
		}
		this.setTarget(randomItem(toChooseFrom));
	}

	setTarget(target: Target | Source) {
		this.target = target;
		// destination, point towards the center
		const roughDirection = Math.atan2(
			this.target.y - this.y,
			this.target.x - this.x,
		);
		const angle = roughDirection + ((Math.random() - 0.5) * Math.PI) / 2;
		this.destination = {
			x: 0 * Math.cos(angle),
			y: 0 * Math.sin(angle),
		};
		this.direction = Math.atan2(
			this.target.y - this.destination.y - this.y,
			this.target.x - this.destination.x - this.x,
		);
	}

	stunnedCooldown = 0;
	update(ticker: Ticker) {
		if (this.target?.destroyed) {
			this.target = null;
		}

		this.shadow.update(ticker);
		this.sprite.update(ticker);

		const delta = ticker.deltaMS / 1000;
		this.lt += delta;
		switch (this.state) {
			case "walking": {
				this.walk(delta, this.game?.freezes.children || []);
				return;
			}
			case "carrying": {
				this.carry();
				return;
			}
			case "stunned": {
				this.stunnedCooldown -= delta;
				if (this.stunnedCooldown < 0) {
					this.stunnedCooldown = 0;
					this.state = "walking";
				}
				return;
			}
			case "dead":
			case "winning":
				return;
		}
	}

	dieDuration = 10;

	isGone() {
		return this.state == "dead" && this.lt > this.dieDuration;
	}

	getDeltas() {
		if (!this.target || !this.destination) {
			return { dx: 0, dy: 0, ok: false };
		}
		return {
			dx: this.target.x - this.destination.x - this.x,
			dy: this.target.y - this.destination.y - this.y,
			ok: true,
		};
	}

	get distance2() {
		const { dx, dy, ok } = this.getDeltas();
		if (!ok) {
			return Infinity;
		}
		return dx * dx + dy * dy;
	}

	distanceToTarget() {
		if (!this.target || !this.destination) {
			return Infinity;
		}
		const dx = this.target.x - this.destination.x - this.x;
		const dy = this.target.y - this.destination.y - this.y;

		const theta = Math.atan2(dy, dx);
		const a =
			(this.target.radiusX * this.target.radiusY) /
			Math.sqrt(
				(this.target.radiusX * Math.sin(theta)) ** 2 +
					(this.target.radiusY * Math.cos(theta)) ** 2,
			);

		return Math.sqrt(dx ** 2 + dy ** 2) - a;
	}

	die() {
		this.state = "dead";
		this.lt = 0;

		this.shadow.visible = false;
		this.sprite.visible = false;
		this.bloodStain.visible = true;
		this.body.visible = true;

		this.animate<Ant>(
			this,
			{ alpha: 0 },
			{
				duration: this.dieDuration,
			},
		).then(() => {
			this.destroy();
		});

		const AntDyingSounds = [
			"AntDie1",
			"AntDie2",
			"AntDie3",
			"AntDie4",
			"AntCrushed1",
			"AntCrushed2",
			"AntCrushed3",
			"AntCrushed4",
		];
		engine().audio.playSound(randomItem(AntDyingSounds), { volume: 0.3 });
	}

	appearDuration = 0.5;

	appear() {
		this.alpha = 0;
		this.animate<Ant>(
			this,
			{ alpha: 1 },
			{ duration: this.appearDuration },
		).then(() => {
			this.state = "walking";
		});
	}

	freezeFactor = 1 / 6;

	walk(delta: number, freezes: Freeze[]) {
		const { dx, dy, ok } = this.getDeltas();
		if (ok) {
			this.direction = Math.atan2(dy, dx);
		}
		let speed = ok ? this.speed : this.speed / 3;
		for (const freeze of freezes) {
			speed *= this.freezeFactor ** freeze.freezeFactor(this.position);
		}

		const factor = Math.min(delta * speed, this.distanceToTarget() + 2);

		this.x += Math.cos(this.direction) * factor;
		this.y += Math.sin(this.direction) * factor;

		// stop at the edge
		if (this.circularEdge) {
			if (this.x ** 2 + this.y ** 2 > this.edgeRadius ** 2) {
				const normal = Math.atan2(this.y, this.x);
				if (
					Math.cos(this.direction) * Math.cos(normal) +
						Math.sin(this.direction) * Math.sin(normal) >
					0
				) {
					this.direction = 2 * normal - this.direction + Math.PI;
				}
			}
		} else {
			if (this.x < 0) {
				this.x = 0;
				this.direction = Math.PI - this.direction;
			}
			if (this.x > 1920) {
				this.x = 1920;
				this.direction = Math.PI - this.direction;
			}
			if (this.y < 0) {
				this.y = 0;
				this.direction = -this.direction;
			}
			if (this.y > 1080) {
				this.y = 1080;
				this.direction = -this.direction;
			}
		}

		// carry when getting close to destination
		if (this.distanceToTarget() <= 0) {
			this.state = "carrying";
		}
	}

	carry() {
		const { dx, dy, ok } = this.getDeltas();
		if (ok) {
			this.direction = Math.atan2(dy, dx);
		}
		if (this.distanceToTarget() >= 2) {
			this.state = "walking";
		}
	}

	win() {
		if (this.state !== "dead") {
			this.state = "winning";
		}
	}

	passedShockwaves = new WeakSet<Shockwave>();
	minDistanceShockwave = 50;
	shockwave(delta: number, shockwaves: Shockwave[], freezes: Freeze[]) {
		if (this.state == "dead" || this.state == "appearing") {
			return;
		}
		for (const shockwave of shockwaves) {
			if (shockwave.type == "push") {
				continue;
			}
			const { dx, dy } = shockwave.speedAt(this, delta);
			const nearStrength = shockwave.nearStrengthAt(this);
			const isPassed = shockwave.passedPoint(this);

			// Maybe die
			if (!this.passedShockwaves.has(shockwave) && isPassed) {
				this.passedShockwaves.add(shockwave);
				this.stun(nearStrength);
				const dieProbability = [0, 0.6, 0.55, 0.5];
				if (Math.random() < dieProbability[this.level] * nearStrength) {
					this.die();
					return;
				}
			}

			let factor = [0, 100, 50, 25][this.level] * Math.random();
			for (const freeze of freezes) {
				factor *= this.freezeFactor ** freeze.freezeFactor(this);
			}

			this.x += dx * factor;
			this.y += dy * factor;
		}
	}

	baseStunDuration = [0, 0.5, 0.4, 0.3];
	stun(strength: number) {
		this.state = "stunned";
		this.stunnedCooldown = this.baseStunDuration[this.level] * strength;
	}

	moveAwayIfTooClose(delta: number) {
		if (this.state == "dead") {
			return;
		}
		const distance = this.distanceToTarget();
		if (distance <= -2) {
			const moveAwaySpeed = 0.6;
			const factor = Math.min(
				-distance,
				this.speed * moveAwaySpeed * delta,
			);
			this.x -= Math.cos(this.direction) * factor;
			this.y -= Math.sin(this.direction) * factor;
		}
	}
}
