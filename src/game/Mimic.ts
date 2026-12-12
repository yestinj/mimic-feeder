import * as Phaser from 'phaser';
import { ART_CLIPS } from '../artManifest';
import { addArt, setArt, type ArtClip } from '../art';
import { GROUND_Y, RUN_SCALE, SIZE_SCALE } from '../config';
import type { Rect } from '../rules/contact';
import type { Growth } from '../rules/run';
import { MIMIC } from '../rules/tuning';
import { dust } from './effects';

export type Lid = 'closed' | 'ajar' | 'open';



/** How long the lid stays snapped shut after a bite (ms). */
const SNAP_MS = 110;

/**
 * The player's chest. Its hitbox is an invisible physics zone the size of the
 * closed chest; the sprite follows it, standing on the hitbox's bottom edge,
 * so the open lid can rise above it without changing what counts as a hit.
 * Registered action clips move flesh and supports while the wooden shell stays rigid.
 * None of that decorative motion changes the hitbox.
 */
export class Mimic {
    readonly sprite: Phaser.GameObjects.Sprite;
    private readonly zone: Phaser.GameObjects.Zone;
    private readonly body: Phaser.Physics.Arcade.Body;
    private readonly baseWidth: number;
    private readonly baseHeight: number;
    private growth: Growth = { speed: 1, size: 1, jump: 1 };
    private jumps = 0;
    /** Play time (ms) until which the lid stays open after reaching for food mid-jump. */
    private biteOpenUntil = 0;
    /** Play time (ms) until which the lid is held open (tentacles) or ajar (just cast a Shadow Bolt). */
    private holdOpenUntil = 0;
    private holdAjarUntil = 0;
    /** Play time (ms) until which the lid is snapped shut on a bite. */
    private snapUntil = 0;
    private bitePending = false;
    private action: ArtClip | null = null;
    private actionUntil = 0;
    private clock = 0;
    private floorLoss = false;
    private wasOnGround = true;
    lid: Lid = 'closed';

    constructor(private readonly scene: Phaser.Scene, x: number) {
        this.baseWidth = 282 * MIMIC.scale * SIZE_SCALE;
        this.baseHeight = 212 * MIMIC.scale * SIZE_SCALE;

        this.zone = scene.add.zone(x, GROUND_Y - this.baseHeight / 2, this.baseWidth, this.baseHeight);
        scene.physics.add.existing(this.zone);
        this.body = this.zone.body as Phaser.Physics.Arcade.Body;
        this.body.setCollideWorldBounds(true);
        this.body.setGravityY(MIMIC.gravity * SIZE_SCALE);

        this.sprite = addArt(scene, x, GROUND_Y, 'mimic-closed');
        this.applyGrowth(this.growth);
    }

    /** The physics zone, for overlap checks. */
    get hitbox(): Phaser.GameObjects.Zone {
        return this.zone;
    }

    get centerX(): number {
        return this.body.center.x;
    }

    get centerY(): number {
        return this.body.center.y;
    }

    get velocityY(): number { return this.body.velocity.y; }

    get top(): number {
        return this.body.top;
    }

    /** Where food goes in: the middle of the mouth. */
    get mouth(): { x: number; y: number } {
        return { x: this.body.center.x, y: this.body.bottom - 61.215 * this.growth.size };
    }

    get onGround(): boolean {
        return this.body.blocked.down && this.body.velocity.y >= 0;
    }

    rect(): Rect {
        return { x: this.body.x, y: this.body.y, width: this.body.width, height: this.body.height };
    }

    /** The painted extent used by HUD fading, excluding atlas registration padding. */
    visualRect(): Rect {
        const sprite = this.sprite, frame = sprite.frame;
        const info = ART_CLIPS[sprite.getData('artClip') as ArtClip];
        const [left, top, right, bottom] = frame.name === '__BASE'
            ? info.inkBounds.map(value => value * info.pixels)
            : [frame.x, frame.y, frame.x + frame.width, frame.y + frame.height];
        return {
            x: sprite.x + ((left ?? 0) - sprite.displayOriginX) * sprite.scaleX,
            y: sprite.y + ((top ?? 0) - sprite.displayOriginY) * sprite.scaleY,
            width: ((right ?? 0) - (left ?? 0)) * sprite.scaleX,
            height: ((bottom ?? 0) - (top ?? 0)) * sprite.scaleY,
        };
    }

    /** Resizes and re-tunes the mimic for its level. */
    applyGrowth(growth: Growth): void {
        this.growth = growth;
        const width = this.baseWidth * growth.size;
        const height = this.baseHeight * growth.size;
        const bottom = this.body.bottom;
        this.zone.setSize(width, height);
        this.body.setSize(width, height, true);
        // Keep standing on the same spot rather than growing into the floor.
        this.body.y = bottom - height;
        this.zone.y = bottom - height / 2;
        this.drawScale();
    }

    /** Close the lid on the next draw after catching food. */
    bite(): void {
        this.bitePending = true;
    }

    private animate(clip: ArtClip, time: number, duration: number): void {
        if (this.action === 'mimic-death' || this.action === 'mimic-hurt' && time < this.actionUntil && clip !== 'mimic-hurt' && clip !== 'mimic-death') return;
        this.action = clip;
        this.actionUntil = time + duration;
        setArt(this.sprite, clip, this.growth.size, true);
    }

    floorMiss(): void { this.floorLoss = true; }
    hurt(time: number): void {
        this.animate(this.floorLoss ? 'mimic-flinch' : 'mimic-hurt', time, 400);
        this.floorLoss = false;
    }
    die(time: number): void { this.animate('mimic-death', time, Infinity); }

    private drawScale(): void {
        const clip = this.sprite.getData('artClip') as ArtClip;
        setArt(this.sprite, clip, this.growth.size);
    }

    /** Holds the lid open until `time` (play time, ms). */
    holdOpen(time: number): void {
        this.holdOpenUntil = Math.max(this.holdOpenUntil, time);
    }

    /** Holds the lid ajar until `time` (play time, ms). */
    holdAjar(time: number): void {
        this.holdAjarUntil = Math.max(this.holdAjarUntil, time);
        if (this.clock >= this.snapUntil) this.animate('mimic-cast', this.clock, 250);
    }

    /** Moves instantly by `distance` (negative is left), stopping at the screen edges. */
    dash(distance: number): void {
        const half = this.body.width / 2;
        const bounds = this.body.world.bounds;
        this.zone.x = Phaser.Math.Clamp(this.zone.x + distance, bounds.left + half, bounds.right - half);
        this.sprite.x = this.zone.x;
        this.animate(this.onGround ? 'mimic-dash' : 'mimic-dash-air', this.clock, 220);
    }

    /** Jumps if it can; returns which jump it was (1 or 2), or 0 if it couldn't. */
    jump(): number {
        if (this.jumps >= MIMIC.maxJumps) {
            return 0;
        }
        this.jumps += 1;
        this.body.setVelocityY(-MIMIC.jumpSpeed * SIZE_SCALE * this.growth.jump);
        this.animate(this.jumps === 2 ? 'mimic-double' : 'mimic-rise', this.clock, 200);
        return this.jumps;
    }

    /**
     * Moves in `direction` (-1, 0 or 1) and picks the lid, in the p5 game's
     * order: held open (tentacles), open for a moment after reaching for food
     * mid-jump, ajar just after casting, open when food is close, ajar while
     * moving or in the air, closed otherwise.
     */
    update(direction: number, foodNearby: boolean, time: number): void {
        this.clock = time;
        this.body.setVelocityX(direction * MIMIC.runSpeed * RUN_SCALE * this.growth.speed);
        const onGround = this.onGround;
        if (onGround) {
            this.jumps = 0;
            if (!this.wasOnGround) {
                // Landing: a squash and a puff of dust.
                this.animate('mimic-land', time, 200);
                dust(this.scene, this.body.center.x, this.body.bottom, this.body.width).setDepth(this.sprite.depth - 0.05);
            }
        }
        this.wasOnGround = onGround;

        if (this.bitePending) {
            // Arcade can call bite before the scene advances its play clock.
            // Start the snap on the update that first displays it.
            this.bitePending = false;
            this.snapUntil = time + SNAP_MS;
            this.animate('mimic-bite', time, 320);
        }

        const airborne = !onGround;
        if (time < this.snapUntil) {
            this.lid = 'closed';
        } else if (time < this.holdOpenUntil || time < this.biteOpenUntil) {
            this.lid = 'open';
        } else if (time < this.holdAjarUntil) {
            this.lid = 'ajar';
        } else if (foodNearby) {
            this.lid = 'open';
            if (airborne) {
                this.biteOpenUntil = time + MIMIC.jumpBiteOpenTime * 1000;
            }
        } else if (airborne || direction !== 0) {
            this.lid = 'ajar';
        } else {
            this.lid = 'closed';
        }
        const protectedAction = time < this.actionUntil && (this.action === 'mimic-hurt' || this.action === 'mimic-death');
        const clip: ArtClip = protectedAction && this.action !== null ? this.action
            : time < this.snapUntil ? 'mimic-bite'
            : this.lid === 'open' && onGround && direction !== 0 ? direction < 0 ? 'mimic-walk-open-left' : 'mimic-walk-open'
            : this.lid === 'open' ? 'mimic-open'
            : time < this.actionUntil && this.action !== null && this.action !== 'mimic-bite' ? this.action
            : airborne ? 'mimic-air'
            : direction !== 0 ? direction < 0 ? 'mimic-walk-left' : 'mimic-walk'
            : this.lid === 'ajar' ? 'mimic-ajar' : 'mimic-closed';
        this.sprite.setPosition(this.body.center.x, this.body.bottom);
        setArt(this.sprite, clip, this.growth.size);
    }
}
