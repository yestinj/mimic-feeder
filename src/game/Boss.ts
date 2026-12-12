import * as Phaser from 'phaser';
import { firstFrame } from '../assets';
import { addArt, setArt } from '../art';
import { DESIGN_WIDTH, RUN_SCALE, SIZE_SCALE } from '../config';
import { BOSS, BossFlinch, bossHealth, bossSpeedMultiplier, fireballCooldown } from '../rules/boss';
import type { Rng } from '../rules/spawner';
import type { Rect } from '../rules/contact';

export type BossPhase = 'idle' | 'flying' | 'hit' | 'dying';

const ART_SCALE = 0.765;

/**
 * The Flying Demon (inventory §5): hovers for a second, then flies from side
 * to side firing fireballs straight down. Shadow Bolts hurt it, and while it
 * reels from a hit it neither moves nor fires. After recovering, it resists
 * another flinch for a while; hits still deal damage. Touching it is safe; only its
 * fireballs hurt.
 */
export class Boss extends Phaser.Physics.Arcade.Sprite {
    declare body: Phaser.Physics.Arcade.Body;
    readonly maxHealth: number;
    health: number;
    phase: BossPhase = 'idle';
    private readonly speed: number;
    private direction: 1 | -1 = 1;
    private phaseMs = 0;
    private fireInMs = 0;
    private readonly flinch = new BossFlinch();
    private readonly charge: Phaser.GameObjects.Sprite;
    private readonly wings: Phaser.GameObjects.Sprite;
    private castAge = 1000;
    private readonly logicalWidth = BOSS.size * SIZE_SCALE;
    private readonly logicalHeight = BOSS.size * SIZE_SCALE * 104 / 106;

    constructor(scene: Phaser.Scene, private readonly floor: number, private readonly rng: Rng) {
        super(scene, DESIGN_WIDTH / 2, BOSS.y * SIZE_SCALE, firstFrame('bossIdle'));
        scene.add.existing(this);
        scene.physics.add.existing(this);
        this.body.setAllowGravity(false);
        setArt(this, 'bossBody', ART_SCALE);
        this.wings = addArt(scene, this.x, this.y, 'bossWings', ART_SCALE);
        this.charge = addArt(scene, this.x, this.fireY, 'bossCharge').setVisible(false);
        // Original combat envelope, independent of the larger wings and transparent art canvas.
        this.body.setSize(this.logicalWidth * BOSS.hitboxWidth / this.scaleX, this.logicalHeight * BOSS.hitboxHeight / this.scaleY);
        this.body.setOffset(this.displayOriginX - this.logicalWidth * BOSS.hitboxWidth / this.scaleX / 2, this.displayOriginY - this.logicalHeight / this.scaleY / 2);
        this.body.updateFromGameObject();
        this.maxHealth = bossHealth(floor);
        this.health = this.maxHealth;
        this.speed = BOSS.speed * RUN_SCALE * bossSpeedMultiplier(floor);

    }

    get alive(): boolean {
        return this.phase !== 'dying';
    }

    get fireY(): number { return this.y + this.logicalHeight / 2 * ART_SCALE; }

    /** Occupied artwork, including the separate wing layer while visible. */
    visualRect(): Rect {
        const parts = this.wings.visible ? [this, this.wings] : [this];
        let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
        for (const part of parts) {
            const frame = part.frame;
            const x = part.x + (frame.x - part.displayOriginX) * part.scaleX;
            const y = part.y + (frame.y - part.displayOriginY) * part.scaleY;
            left = Math.min(left, x); top = Math.min(top, y);
            right = Math.max(right, x + frame.width * part.scaleX);
            bottom = Math.max(bottom, y + frame.height * part.scaleY);
        }
        return { x: left, y: top, width: right - left, height: bottom - top };
    }

    /**
     * Moves the boss on by `delta` ms. Calls `fire` with where a fireball
     * starts, and `dead` once its death animation has played out.
     */
    tick(delta: number, fire: (x: number, y: number, speed: number) => void, dead: () => void): void {
        this.phaseMs += delta;
        this.flinch.tick(delta);
        this.castAge += delta;
        if (this.wings.depth !== this.depth - 0.01) this.wings.setDepth(this.depth - 0.01);
        this.wings.setPosition(this.x, this.y).setVisible(this.phase === 'idle' || this.phase === 'flying');
        // Fold the flexible wing span towards the torso near either wall; the body stays rigid.
        const span = Math.min(1, Math.min(this.x, DESIGN_WIDTH - this.x) / 180);
        if (this.wings.scaleX !== span * ART_SCALE || this.wings.scaleY !== ART_SCALE) this.wings.setScale(span * ART_SCALE, ART_SCALE);
        this.charge.setVisible(false);
        if (this.phase === 'idle' || this.phase === 'flying') {
            const until = this.phase === 'idle' ? BOSS.idleMs - this.phaseMs : this.fireInMs;
            const preparing = until > 0 && until < 180;
            if (preparing) {
                const amount = 1 - until / 180;
                setArt(this.charge, 'bossCharge', 0.13 + 0.87 * amount);
                if (this.charge.depth !== this.depth + 0.01) this.charge.setDepth(this.depth + 0.01);
                this.charge.setPosition(this.x, this.fireY).setAlpha(amount).setVisible(true);
            }
            if (preparing || this.castAge < 220) {
                setArt(this, 'bossBodyCast', ART_SCALE);
                const age = preparing ? 180 - until : 180 + this.castAge;
                this.anims.pause();
                const frame = String(Math.min(23, Math.floor(age * 60 / 1000)));
                if (this.frame.name !== frame || this.texture.key !== 'art-bossBodyCast') this.setTexture('art-bossBodyCast', frame);
            } else setArt(this, 'bossBody', ART_SCALE);
        }
        switch (this.phase) {
            case 'idle':
                if (this.phaseMs >= BOSS.idleMs) {
                    this.enter('flying');
                }
                break;
            case 'flying': {
                const half = this.logicalWidth / 2;
                if (this.x - half <= 0) {
                    this.direction = 1;
                } else if (this.x + half >= DESIGN_WIDTH) {
                    this.direction = -1;
                }
                this.setVelocityX(this.direction * this.speed);

                this.fireInMs -= delta;
                if (this.fireInMs <= 0) {
                    this.castAge = 0;
                    fire(this.x, this.fireY, BOSS.fireballSpeed * SIZE_SCALE * bossSpeedMultiplier(this.floor));
                    this.fireInMs = fireballCooldown(this.floor, this.rng);
                }
                break;
            }
            case 'hit':
                if (this.phaseMs >= BOSS.hitMs) {
                    this.flinch.recover();
                    this.enter('flying');
                }
                break;
            case 'dying':
                if (this.phaseMs >= BOSS.dyingMs) {
                    dead();
                }
                break;
        }
    }

    /** A Shadow Bolt struck it. Returns true if that was the killing blow. */
    hit(): boolean {
        if (!this.alive) {
            return false;
        }
        this.health -= 1;
        if (this.health <= 0) {
            this.enter('dying');
            return true;
        }
        if (this.flinch.hit()) {
            this.enter('hit');
        }
        return false;
    }

    override destroy(fromScene?: boolean): void {
        this.wings.destroy();
        this.charge.destroy();
        super.destroy(fromScene);
    }

    private enter(phase: BossPhase): void {
        this.phase = phase;
        this.phaseMs = 0;
        this.setVelocity(0, 0);
        switch (phase) {
            case 'flying':
                setArt(this, 'bossBody', ART_SCALE);
                break;
            case 'hit':
                setArt(this, 'bossHit', ART_SCALE, true);
                break;
            case 'dying':
                setArt(this, 'bossDie', ART_SCALE, true);
                break;
            case 'idle':
                setArt(this, 'bossBody', ART_SCALE);
                break;
        }
    }
}
