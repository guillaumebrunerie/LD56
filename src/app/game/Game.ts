import {
	IRenderLayer,
	Point,
	RenderLayer,
	Sprite,
	Texture,
	Ticker,
} from "pixi.js";
import { Ant } from "./Ant";
import { levels, PowerUp } from "./levels";
import { getDistance, randomAroundPoint } from "../../engine/utils/maths";
import { Target } from "./Target";
import { Source } from "./Source";
import { Shockwave } from "./Shockwave";
import { Freeze } from "./Freeze";
import { PowerUpButton } from "./PowerUpButton";
import { Bomb } from "./Bomb";
import { engine } from "../getEngine";
import { GameOverPopup } from "../popups/GameOverPopup";
import { WinLastLevelPopup, WinPopup } from "../popups/WinPopup";
import { Container } from "../../PausableContainer";
import { SoundButton } from "../screens/SoundButton";

export class Game extends Container {
	lt = 0;
	antShadows: IRenderLayer;
	ants: Container<Ant>;
	targets: Container<Target>;
	sources: Container<Source>;
	sourcesHealthLayer: IRenderLayer;
	shockwaves: Container<Shockwave>;
	bombs: Container<Bomb>;
	freezes: Container<Freeze>;
	antValue = 0;
	level = 0;
	powerUps: PowerUp[] = ["shockwave", "push", "bomb", "hologram", "freeze"];
	activePowerUp: PowerUp = "shockwave";
	cooldowns = {
		shockwave: 0,
		push: 0,
		bomb: 0,
		hologram: 0,
		freeze: 0,
	};
	delays = {
		shockwave: 0.7,
		push: 2,
		bomb: 7,
		hologram: 5,
		freeze: 5,
	};
	startLt = 0;

	state:
		| "logo"
		| "levelSelect"
		| "gameStarting"
		| "game"
		| "gameover"
		| "win" = "game";

	private bg: Sprite;
	private powerUpButtons: Container<PowerUpButton>;

	ticker: Ticker;

	constructor() {
		super();

		this.ticker = new Ticker();

		this.bg = new Sprite({ texture: Texture.from("Bg.jpg") });
		this.addChild(this.bg);

		this.bg.eventMode = "static";
		this.bg.on("pointerdown", (e) => {
			this.tap(e.getLocalPosition(this));
		});

		this.sources = this.addChild(
			new Container<Source>({ label: "Sources" }),
		);
		this.antShadows = this.addChild(new RenderLayer());
		this.ants = this.addChild(new Container<Ant>({ label: "Ants" }));
		this.freezes = this.addChild(
			new Container<Freeze>({ label: "Freezes" }),
		);
		this.bombs = this.addChild(new Container<Bomb>({ label: "Bombs" }));
		this.targets = this.addChild(
			new Container<Target>({ label: "Targets" }),
		);
		this.sourcesHealthLayer = this.addChild(new RenderLayer());
		this.shockwaves = this.addChild(
			new Container<Shockwave>({ label: "Shockwaves" }),
		);
		this.powerUpButtons = this.addChild(
			new Container<PowerUpButton>({ label: "PowerUpButtons" }),
		);

		this.addChild(new SoundButton());
	}

	addToTicker(container: Container & { update(ticker: Ticker): void }) {
		const callback = () => container.update(this.ticker);
		this.ticker.add(callback);
		container.on("destroyed", () => this.ticker.remove(callback));
	}

	resetButtons() {
		const buttonsGap = 250;
		this.powerUpButtons.removeChildren();
		this.powerUps.forEach((powerUp, i) => {
			this.powerUpButtons.addChild(
				new PowerUpButton({
					game: this,
					powerUp,
					x:
						(1920 - (this.powerUps.length - 1) * buttonsGap) / 2 +
						i * buttonsGap,
					y: 950,
				}),
			);
		});
	}

	startLevel(level: number) {
		this.addToTicker(this);
		this.ticker.start();

		engine().audio.playSound("StartLevel", { volume: 0.5 });
		this.level = level;
		this.state = "gameStarting";
		this.startLt = 0;
		this.activePowerUp = "shockwave";

		// setTimeout(() => {
		engine().audio.playMusic("Music", { volume: 0.3 });
		// }, 700);

		const levelData = levels[level - 1];
		if (!levelData) {
			console.error("level not found");
			return;
		}

		for (const targetData of levelData.targets) {
			this.targets.addChild(
				new Target({
					game: this,
					item: targetData.id,
					position: randomAroundPoint(
						targetData.pos,
						targetData.delta,
					),
					onIdle: (target) => this.onTargetIdle(target),
				}),
			);
		}

		for (const sourceData of levelData.sources) {
			this.sources.addChild(
				new Source({
					game: this,
					position: randomAroundPoint(
						sourceData.pos,
						sourceData.delta,
					),
				}),
			);
		}

		// Initial ants
		for (let i = 0; i < levelData.initialAnts; i++) {
			this.ants.addChild(new Ant({ game: this }));
		}

		this.powerUps = levelData.powerUps;
		this.resetButtons();
	}

	onTargetIdle(target: Target) {
		engine().audio.playSound("TargetFall", {
			volume: 0.5,
			singleInstance: true,
		});
		for (const ant of this.ants.children) {
			ant.pickTarget();
		}
		this.shockwave(target.position);
		this.cooldowns.shockwave = 0;
		this.state = "game";
	}

	selectPowerUpByIndex(n: number) {
		if (
			n <= this.powerUps.length &&
			(this.state == "game" || this.state == "gameStarting")
		) {
			this.selectPowerUp(this.powerUps[n - 1]);
		}
	}

	selectPowerUp(powerUp: PowerUp) {
		if (this.cooldowns[powerUp] == 0 && this.activePowerUp != powerUp) {
			this.activePowerUp = powerUp;
			navigator?.vibrate(50);
			engine().audio.playSound("Click");
		}
	}

	carryingForce(target: Target) {
		let force = 0;
		for (const ant of this.ants.children) {
			if (ant.state !== "carrying" || ant.target != target) {
				continue;
			}
			force += ant.level * ant.level;
		}
		return force;
	}

	healingForce(source: Source) {
		const healing = [0, 5, 15, 30];
		const destroyedFactor = 0.2;
		let force = 0;
		for (const ant of this.ants.children) {
			if (ant.state !== "carrying" || ant.target != source) {
				continue;
			}
			force += healing[ant.level];
		}
		if (source.isDestroyed) {
			return force * destroyedFactor;
		} else {
			return force;
		}
	}

	pause() {
		super.pause();
		this.ticker.stop();
		engine().audio.pauseMusic();
	}

	resume() {
		super.resume();
		this.ticker.start();
		engine().audio.resumeMusic();
	}

	update(ticker: Ticker) {
		const delta = ticker.deltaMS / 1000;
		this.lt += delta;
		this.startLt += delta;

		// Create new ants
		if (this.state == "game") {
			this.antValue += delta * 2;
			for (; this.antValue >= 1; this.antValue--) {
				for (const source of this.sources.children) {
					if (source.isDestroyed) {
						continue;
					}
					const ant = this.ants.addChild(
						new Ant({ game: this, source }),
					);
					ant.pickTarget();
					ant.appear();
				}
			}
		}

		// Targets
		for (const target of this.targets.children) {
			const carryingForce = this.carryingForce(target);
			target.carry(
				delta,
				carryingForce,
				this.sources.children.filter((source) => !source.isDestroyed),
				this.freezes.children,
			);
			target.shockwave(delta, this.shockwaves.children);
			if (
				target.isCloseToSource(this.sources.children) &&
				!target.isHologram &&
				target.state == "idle"
			) {
				target.disappear();
			}
		}

		// Ants
		for (const ant of this.ants.children) {
			ant.shockwave(
				delta,
				this.shockwaves.children,
				this.freezes.children,
			);
			ant.moveAwayIfTooClose(delta);
			if (this.state == "game") {
				ant.pickTarget();
			}
		}

		// Sources
		for (const source of this.sources.children) {
			source.shockwave(delta, this.shockwaves.children);
			const healingForce = this.healingForce(source);
			source.heal(delta, healingForce, this.freezes.children);
		}

		// Cooldowns
		for (const key of this.powerUps) {
			this.cooldowns[key] -= delta;
			if (this.cooldowns[key] < 0) {
				this.cooldowns[key] = 0;
			}
		}

		// Win
		if (
			this.ants.children.every((ant) => ant.state == "dead") &&
			this.sources.children.every((source) => source.isDestroyed) &&
			this.state == "game"
		) {
			this.win();
		}
	}

	explodeBomb(bomb: Bomb) {
		if (bomb.destroyed) {
			return;
		}
		navigator?.vibrate([50, 50, 300]);
		engine().audio.playSound("Explosion", { volume: 0.5 });
		this.shockwaves.addChild(
			new Shockwave({
				game: this,
				position: { x: bomb.x, y: bomb.y },
				innerRadius: -300,
				outerRadius: 100,
				speed: 5000,
				strength: 1,
				type: "bomb",
			}),
		);
	}

	gameOver() {
		if (this.state == "gameover") {
			return;
		}
		engine().audio.playSound("LoseGame", { volume: 0.5 });
		engine().audio.stopMusic();
		this.state = "gameover";
		for (const ant of this.ants.children) {
			ant.win();
		}
		this.cooldowns.shockwave = 0;
		this.cooldowns.push = 0;
		this.cooldowns.bomb = 0;
		this.cooldowns.hologram = 0;
		this.cooldowns.freeze = 0;

		engine().navigation.presentPopup(GameOverPopup);
	}

	win() {
		engine().audio.stopMusic();
		engine().audio.playSound("CompleteLevel", { volume: 0.5 });
		// this.levelSelector.unlockNextLevel(this.level);
		this.state = "win";
		this.startLt = 0;
		this.cooldowns.shockwave = 0;
		this.cooldowns.push = 0;
		this.cooldowns.bomb = 0;
		this.cooldowns.hologram = 0;
		this.cooldowns.freeze = 0;

		if (this.level == levels.length) {
			engine().navigation.presentPopup(WinLastLevelPopup);
		} else {
			engine().navigation.presentPopup(WinPopup);
		}
	}

	tap(position: Point) {
		switch (this.activePowerUp) {
			case "shockwave":
				this.shockwave(position);
				break;
			case "push":
				this.push(position);
				break;
			case "bomb":
				this.bomb(position);
				break;
			case "hologram":
				this.hologram(position);
				break;
			case "freeze":
				this.freeze(position);
				break;
		}
	}

	isAlmostWon() {
		return (
			this.ants.children.length <= 5 &&
			this.sources.children.every((source) => source.isDestroyed)
		);
	}

	shockwave(position: Point) {
		if (this.state == "gameover" || this.state == "win") {
			return;
		}
		const strength = 1 - this.cooldowns.shockwave / this.delays.shockwave;
		navigator?.vibrate(50 * strength);
		engine().audio.playSound("ShockwaveSound", { volume: 0.3 * strength });
		this.cooldowns.shockwave = this.delays.shockwave;
		const adjustedStrength = this.isAlmostWon() ? strength * 5 : strength;

		this.shockwaves.addChild(
			new Shockwave({
				game: this,
				position,
				innerRadius: -300,
				outerRadius: 100,
				speed: 5000,
				strength: adjustedStrength,
			}),
		);
	}

	push(position: Point) {
		if (
			this.state == "gameover" ||
			this.state == "win" ||
			this.cooldowns.push > 0
		) {
			return;
		}
		engine().audio.playSound("Push", { volume: 0.5 });
		navigator?.vibrate(100);
		this.cooldowns.push = this.delays.push;
		this.shockwaves.addChild(
			new Shockwave({
				game: this,
				position,
				innerRadius: -300,
				outerRadius: 100,
				speed: 5000,
				strength: 1,
				type: "push",
			}),
		);
		this.activePowerUp = "shockwave";
	}

	bomb(position: Point) {
		if (
			this.state == "gameover" ||
			this.state == "win" ||
			this.cooldowns.bomb > 0
		) {
			return;
		}

		navigator?.vibrate(50);
		engine().audio.playSound("BombPlaced", { volume: 0.7 });
		this.bombs.addChild(new Bomb({ game: this, position }));
		this.cooldowns.bomb = this.delays.bomb;
		this.activePowerUp = "shockwave";
	}

	hologram(position: Point) {
		if (
			this.state == "gameover" ||
			this.state == "win" ||
			this.cooldowns.hologram > 0
		) {
			return;
		}
		this.cooldowns.hologram = this.delays.hologram;
		this.activePowerUp = "shockwave";
		navigator?.vibrate([150, 50, 150]);
		engine().audio.playSound("HologramSound", { volume: 0.5 });
		this.targets.addChild(
			new Target({
				game: this,
				item: 0,
				position,
				onIdle: (target) => {
					for (const ant of this.ants.children) {
						if (Math.random() < 100 / getDistance(ant, target)) {
							ant.setTarget(target);
						}
					}
				},
				hologram: true,
			}),
		);
	}

	freeze(position: Point) {
		if (
			this.state == "gameover" ||
			this.state == "win" ||
			this.cooldowns.freeze > 0
		) {
			return;
		}
		navigator?.vibrate([300]);
		engine().audio.playSound("FreezeSound", { volume: 0.5 });
		this.freezes.addChild(new Freeze({ game: this, position }));
		this.cooldowns.freeze = this.delays.freeze;
		this.activePowerUp = "shockwave";
	}
}
