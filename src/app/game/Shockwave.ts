import {
	AnimatedSprite,
	Assets,
	Spritesheet,
	Ticker,
	ViewContainerOptions,
} from "pixi.js";
import { Point } from "../../engine/utils/maths";
import { Game } from "./Game";
import { Container } from "../../PausableContainer";
type ShockwaveType = "shockwave" | "push" | "bomb";

export class Shockwave extends Container {
	lt = 0;
	innerRadius: number;
	outerRadius: number;
	speed: number;
	strength: number;
	type: ShockwaveType;
	game: Game;
	explosion?: AnimatedSprite;
	sprite: AnimatedSprite;

	constructor(
		options: ViewContainerOptions & {
			game: Game;
			innerRadius: number;
			outerRadius: number;
			speed: number;
			strength: number;
			type?: ShockwaveType;
		},
	) {
		super(options);
		this.type = options.type || "shockwave";
		this.innerRadius = options.innerRadius;
		this.outerRadius = options.outerRadius;
		this.speed = options.speed;
		this.strength = options.strength;
		this.game = options.game;

		if (this.type == "bomb") {
			this.explosion = this.addChild(
				new AnimatedSprite({
					textures:
						Assets.get<Spritesheet>("BombExplosion.json").animations
							.BombExplosion,
					animationSpeed: 20 / 60,
					anchor: 0.5,
					loop: false,
					autoUpdate: true,
					autoPlay: true,
				}),
			);
		}

		this.sprite = this.addChild(
			new AnimatedSprite({
				textures:
					Assets.get<Spritesheet>("Shockwave.json").animations
						.Shockwave,
				animationSpeed: 50 / 60,
				scale: this.strength + 0.5,
				alpha: this.strength * 0.7 + 0.3,
				anchor: 0.5,
				loop: false,
				onComplete: () => {
					this.alpha = 0;
				},
				autoUpdate: true,
				autoPlay: true,
			}),
		);

		this.game.addToTicker(this);
	}

	update(ticker: Ticker) {
		const delta = ticker.deltaMS / 1000;
		this.lt += delta;
		this.innerRadius += delta * this.speed;
		this.outerRadius += delta * this.speed;

		if (this.gone) {
			this.destroy();
		}
	}

	minDistance = 50;
	distanceForStrength(point: Point) {
		const dx = point.x - this.x;
		const dy = point.y - this.y;
		return Math.max(this.minDistance ** 2, dx * dx + dy * dy);
	}
	timeDistance(point: Point, delta: number) {
		const distance2 = this.distanceForStrength(point);
		/// Calculate, for time from -delta/2 to delta/2, how long we are inside the shockwave.
		// Given an epsilon, we are inside if:
		//  (outerRadius - distance) / speed >= epsilon >= (innerRadius - distance) / speed
		const minEpsilon = Math.max(
			-delta / 2,
			(this.innerRadius - Math.sqrt(distance2)) / this.speed,
		);
		const maxEpsilon = Math.min(
			delta / 2,
			(this.outerRadius - Math.sqrt(distance2)) / this.speed,
		);
		return Math.max(0, maxEpsilon - minEpsilon);
	}
	strengthAt(point: Point, delta: number) {
		const distance2 = this.distanceForStrength(point);
		const timeDistance = this.timeDistance(point, delta);
		const bombFactor = this.type == "bomb" ? 7 : 1;
		return (
			((this.strength * this.minDistance) / Math.sqrt(distance2)) *
			bombFactor *
			this.speed *
			timeDistance
		);
	}
	nearStrengthAt(point: Point) {
		const distance2 = this.distanceForStrength(point);
		const bombFactor = this.type == "bomb" ? 7 : 1;
		return (
			((this.strength * this.minDistance ** 2) / distance2) * bombFactor
		);
	}
	speedAt(point: Point, delta: number) {
		const dx = point.x - this.x;
		const dy = point.y - this.y;
		const distance2 = this.distanceForStrength(point);
		const timeDistance = this.timeDistance(point, delta);
		const bombFactor = this.type == "bomb" ? 7 : 1;
		const totalFactor =
			(this.strength * this.speed * bombFactor * timeDistance) /
			distance2;
		return { dx: dx * totalFactor, dy: dy * totalFactor };
	}
	passedPoint(point: Point) {
		const distance2 = this.distanceForStrength(point);
		return this.outerRadius ** 2 >= distance2;
	}

	get gone() {
		return this.innerRadius > 1920;
	}
}
