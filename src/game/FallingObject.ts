import * as Phaser from 'phaser';
import { OBJECT_CLIPS, objectTexture } from '../assets';
import { artTexture, setArt, type ArtClip } from '../art';
import { DESIGN_WIDTH, SIZE_SCALE } from '../config';
import type { Rect } from '../rules/contact';
import { OBJECT_BODIES, OBJECTS, type ObjectDef, type ObjectKind } from '../rules/objects';
import { ART_CLIPS } from '../artManifest';
import { prefersReducedMotion } from '../motion';
import { SPAWNING } from '../rules/tuning';

const EDGE_GAP = 12;

/** Decorative size is independent of the original collision footprint. */
export function objectArtScale(kind: ObjectKind): number {
    switch (kind) {
        case 'human': return 1.23;
        case 'elf': return 1.05;
        case 'bomb': return 0.765;
        case 'crown': return 0.85;
        case 'diamond': return 0.72;
        case 'potion': return 0.8;
        default: return 1;
    }
}

const spawnWidths = new WeakMap<Phaser.Textures.TextureManager, Map<ObjectKind, number>>();

/** Reserve the whole animation and both variants, rather than only the hitbox. */
export function objectSpawnHalfWidth(textures: Phaser.Textures.TextureManager, kind: ObjectKind): number {
    let cache = spawnWidths.get(textures);
    if (!cache) { cache = new Map(); spawnWidths.set(textures, cache); }
    const cached = cache.get(kind);
    if (cached !== undefined) return cached;
    const clips: ArtClip[] = kind === 'human' || kind === 'elf'
        ? [`${kind}-male-fall`, `${kind}-female-fall`]
        : kind === 'cat' ? ['cat-fall', 'cat-land', 'cat-wait'] : [OBJECT_CLIPS[kind]];
    let half = OBJECT_BODIES[kind][0] / 2;
    for (const clip of clips) {
        const info = ART_CLIPS[clip], texture = textures.get(artTexture(clip));
        const origin = info.origin[0] * info.pixels, scale = objectArtScale(kind) / info.pixels;
        for (const name of texture.getFrameNames()) {
            const frame = texture.get(name);
            half = Math.max(half, (origin - frame.x) * scale, (frame.x + frame.width - origin) * scale);
        }
    }
    // The strongest gameplay shake translates the camera by just over 7 px.
    // Leave that movement plus a visible gap and edge-filtering allowance.
    const margin = half + EDGE_GAP;
    cache.set(kind, margin);
    return margin;
}

const dragonWings = ART_CLIPS['dragon-fall'];

/** A creature, shiny or hazard falling from the top of the screen. */
export class FallingObject extends Phaser.Physics.Arcade.Sprite {
    readonly def: ObjectDef;
    /** This object's own speed factor (±25%), kept when the drop speed changes. */
    private readonly variation: number;
    private readonly actor: string;
    private wingPhase = 0;
    private wingRate = dragonWings.fps / dragonWings.count;
    /** Set by Magnetism: the speed it flies at the mimic (5× its fall speed when pulled). */
    magnetSpeed: number | null = null;
    /** Claimed by a tentacle until it's pulled into the mouth: no contact or floor checks. */
    grabbed = false;
    // Both count time in play only (the scene adds each frame's delta), so they stop while the game is paused.
    /** A dragon flying off: how much of its flight is left (ms), or null while it falls. */
    flightLeftMs: number | null = null;
    /** A cat waiting on the floor: how long it has waited (ms), or null until it lands. */
    waitedMs: number | null = null;
    /** A rescued cat, fading out: nothing touches it any more. */
    rescued = false;
    declare body: Phaser.Physics.Arcade.Body;

    constructor(scene: Phaser.Scene, kind: ObjectKind, x: number, variation: number) {
        super(scene, x, SPAWNING.startY * SIZE_SCALE, objectTexture(kind));
        this.def = OBJECTS[kind];
        this.variation = variation;
        scene.add.existing(this);
        scene.physics.add.existing(this);
        const variant = Math.round(x) % 2 === 0 ? 'male' : 'female';
        this.actor = kind === 'human' || kind === 'elf' ? `${kind}-${variant}` : kind;
        this.drawArt();
        const [width, height] = OBJECT_BODIES[kind];
        this.body.setSize(width / this.scaleX, height / this.scaleY);
        this.body.setOffset(this.displayOriginX - width / this.scaleX / 2, this.displayOriginY - height / this.scaleY / 2);
        this.body.updateFromGameObject();

    }

    /** Decorative motion advances on scene play time and pauses with the scene. */
    tickArt(delta: number): void {
        if (this.kind === 'dragon' && !prefersReducedMotion()) {
            const wings = ART_CLIPS[this.dragonClip];
            const target = wings.fps / wings.count;
            this.wingRate += (target - this.wingRate) * (1 - Math.exp(-delta / 180));
            this.wingPhase = (this.wingPhase + delta / 1000 * this.wingRate) % 1;
        }
        if (this.kind === 'dragon') {
            const lean = this.flightLeftMs !== null && !this.grabbed && !prefersReducedMotion() ? (this.body.velocity.x < 0 ? -0.36 : 0.36) : 0;
            this.rotation += (lean - this.rotation) * (1 - Math.exp(-delta / 100));
        }
        this.drawArt();
        if (!this.grabbed && this.magnetSpeed === null && this.flightLeftMs === null) {
            // Keep the painted frame inside the viewport throughout its fall,
            // including any position change after the original spawn.
            const f = this.frame;
            const offset = this.flipX ? f.realWidth - f.x - f.width : f.x;
            let left = this.x + (offset - this.displayOriginX) * this.scaleX;
            let right = left + f.width * this.scaleX;
            if (this.rotation !== 0) {
                const bounds = this.visualRect();
                left = bounds.x;
                right = bounds.x + bounds.width;
            }
            const shift = left < EDGE_GAP ? EDGE_GAP - left : right > DESIGN_WIDTH - EDGE_GAP ? DESIGN_WIDTH - EDGE_GAP - right : 0;
            if (Math.abs(shift) > 0.001) {
                // Translate only horizontally. Body.reset uses the sprite's
                // untrimmed top-left and loses our custom contact offset.
                this.x += shift;
                this.body.position.x += shift;
                this.body.prev.x += shift;
                this.body.prevFrame.x += shift;
                this.body.updateCenter();
            }
        }
    }

    private get dragonClip() {
        return this.grabbed ? 'dragon-grabbed' : this.flightLeftMs !== null ? 'dragon-escape' : 'dragon-fall';
    }

    private drawArt(): void {
        let clip: ArtClip = OBJECT_CLIPS[this.kind];
        if (['goblin', 'dwarf', 'wraith', 'human', 'elf'].includes(this.kind)) {
            clip = `${this.actor}-${this.grabbed ? 'grabbed' : 'fall'}` as ArtClip;
        } else if (this.kind === 'dragon') {
            clip = this.dragonClip;
        } else if (this.kind === 'cat') {
            clip = this.waitedMs === null ? 'cat-fall' : this.waitedMs < 400 ? 'cat-land' : 'cat-wait';
        }
        setArt(this, clip, this.artScale);
        if (this.kind === 'dragon') {
            this.anims.pause();
            this.setTexture(artTexture(clip), String(Math.floor(this.wingPhase * ART_CLIPS[clip].count)));
        }
        if (this.def.category === 'shiny' || this.def.category === 'powerUp' || this.kind === 'bomb') {
            // The new pickup can be taller than its retained hitbox. Register its
            // painted leading edge to that hitbox's bottom, including each turn.
            const info = ART_CLIPS[clip], bottom = this.paintBounds()[1];
            const [width, height] = OBJECT_BODIES[this.kind];
            this.setOrigin(this.originX, (bottom - height / 2 / this.scaleY) / (info.height * info.pixels));
            this.body.setOffset(this.displayOriginX - width / this.scaleX / 2, this.displayOriginY - height / this.scaleY / 2);
        }
        if (this.kind === 'dragon' && this.flightLeftMs !== null) this.setFlipX(this.body.velocity.x < 0);
    }

    private paintBounds(): readonly [number, number] {
        const info = ART_CLIPS[this.getData('artClip') as ArtClip];
        return this.frame.name === '__BASE' ? [info.inkBounds[1] * info.pixels, info.inkBounds[3] * info.pixels]
            : [this.frame.y, this.frame.y + this.frame.height];
    }

    get visualBottom(): number { return this.y + (this.paintBounds()[1] - this.displayOriginY) * this.scaleY; }
    get visualCentreY(): number {
        const [top, bottom] = this.paintBounds();
        return this.y + ((top + bottom) / 2 - this.displayOriginY) * this.scaleY;
    }

    /** Occupied frame bounds, including a dragon's visual flip and lean. */
    visualRect(): Rect {
        const f = this.frame;
        const left = (this.flipX ? f.realWidth - f.x - f.width : f.x) - this.displayOriginX;
        const top = f.y - this.displayOriginY;
        const c = Math.cos(this.rotation), s = Math.sin(this.rotation);
        const corners = [[left, top], [left + f.width, top], [left, top + f.height], [left + f.width, top + f.height]];
        const points = corners.map(([x = 0, y = 0]) => ({
            x: this.x + x * this.scaleX * c - y * this.scaleY * s,
            y: this.y + x * this.scaleX * s + y * this.scaleY * c,
        }));
        const x = Math.min(...points.map(p => p.x)), y = Math.min(...points.map(p => p.y));
        return { x, y, width: Math.max(...points.map(p => p.x)) - x, height: Math.max(...points.map(p => p.y)) - y };
    }

    get artActor(): string { return this.actor; }
    get artScale(): number { return objectArtScale(this.kind); }

    get kind(): ObjectKind {
        return this.def.kind;
    }

    /**
     * True for anything moving down, and for a dragon in flight: the p5 game
     * kept a flying dragon's fall speed, so jumping into one eats it.
     */
    get falling(): boolean {
        return this.body.velocity.y > 0 || this.flightLeftMs !== null;
    }

    /** Sets the fall speed from the current drop speed (design px/s). Magnetised and grabbed objects keep moving their own way. */
    setDropSpeed(dropSpeed: number): void {
        if (this.magnetSpeed === null && !this.grabbed && this.flightLeftMs === null && this.waitedMs === null) {
            this.setVelocity(0, dropSpeed * this.variation * this.def.fallSpeed);
        }
    }

    /** A dragon takes fright: it flies at (vx, vy) for `ms` of play. */
    fly(vx: number, vy: number, ms: number): void {
        this.flightLeftMs = ms;
        this.setVelocity(vx, vy);
    }

    /** A dragon's flight is over: it falls again at the current drop speed. */
    endFlight(dropSpeed: number): void {
        this.flightLeftMs = null;
        this.setDropSpeed(dropSpeed);
    }

    /** A cat lands on the floor at `groundY` and starts its wait there. */
    land(groundY: number): void {
        this.waitedMs = 0;
        this.settle(groundY);
    }

    /** Stops it resting on the floor at `groundY`. */
    settle(groundY: number): void {
        this.setVelocity(0, 0);
        this.y = groundY - this.body.height / 2;
    }

    /** Starts flying at the mimic at `multiplier` times its current fall speed, until it's gone. */
    magnetise(multiplier: number): void {
        this.magnetSpeed ??= Math.abs(this.body.velocity.y) * multiplier;
    }

    /** Steers a magnetised object at (x, y). */
    steerTowards(x: number, y: number): void {
        if (this.magnetSpeed === null || this.grabbed) {
            return;
        }
        const direction = new Phaser.Math.Vector2(x - this.x, y - this.y);
        if (direction.lengthSq() > 0) {
            direction.normalize().scale(this.magnetSpeed);
            this.setVelocity(direction.x, direction.y);
        }
    }

    /**
     * A tentacle is reaching for it: it carries on as it was, but nothing
     * touches it and it can't land, until the tentacle reels it in.
     */
    grab(): void {
        this.grabbed = true;
    }

    rect(): Rect {
        return { x: this.body.x, y: this.body.y, width: this.body.width, height: this.body.height };
    }
}
