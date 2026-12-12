// The boss fight on even floors (inventory §5, "Boss"). Lengths are in
// reference pixels and times in ms; the scene converts lengths.
import type { Rng } from './spawner';
import { ZONES_PER_FLOOR } from './progression';

export const BOSS = {
    /** Original 150 px combat footprint; the hitbox is its top 90% and middle 80%. */
    size: 150,
    hitboxWidth: 0.8,
    hitboxHeight: 0.9,
    /** Its centre's height from the top. */
    y: 90,
    /** Side-to-side speed before the floor multiplier (3 px per frame). */
    speed: 180,
    /** Hovers this long before it starts moving and firing. */
    idleMs: 1000,
    /** Existing seven-frame, 12 fps hit-stun duration, independent of the replacement art. */
    hitMs: 7 / 12 * 1000,
    /** Its death animation; then the next floor begins. */
    dyingMs: 2000,
    /** Fireballs: 60 px, falling at 10 px per frame before the floor multiplier. */
    fireballSize: 60,
    fireballSpeed: 600,
    /** Score and XP for beating it. */
    points: 250,
    /** After a flinch, hits still hurt it but don't stop it for this long (play time). */
    steadyMs: 1500,
} as const;

/**
 * When a Shadow Bolt hit makes the boss flinch: stop moving and firing while
 * its hit animation plays. It doesn't flinch again while flinching, nor for
 * `BOSS.steadyMs` after it recovers (the hits still hurt), so a stream of
 * bolts can't hold it still. In the p5 game every hit started a new flinch,
 * and bolts come four times a second, so a stream froze it until it died.
 */
export class BossFlinch {
    private flinching = false;
    private steadyMs = 0;

    /** Moves play time on by `delta` ms. */
    tick(delta: number): void {
        this.steadyMs = Math.max(0, this.steadyMs - delta);
    }

    /** A hit landed: true if it flinches. */
    hit(): boolean {
        if (this.flinching || this.steadyMs > 0) {
            return false;
        }
        this.flinching = true;
        return true;
    }

    /** The flinch is over: it holds steady for a while. */
    recover(): void {
        this.flinching = false;
        this.steadyMs = BOSS.steadyMs;
    }
}

/** Bosses appear in Zone 5 of every even floor (2, 4, 6…), in place of a normal zone. */
export function isBossZone(floor: number, zone: number): boolean {
    return zone === ZONES_PER_FLOOR && floor % 2 === 0;
}

/** Hits to beat it: 10 on Floor 2, and 2 more for each boss before (12 on Floor 4…). */
export function bossHealth(floor: number): number {
    return 10 + 2 * (Math.floor(floor / 2) - 1);
}

/** Speed and fire rate multiplier: 1× on Floor 2, 2× on Floor 4, 4× from Floor 6 (capped). */
export function bossSpeedMultiplier(floor: number): number {
    return Math.min(4, 2 ** Math.floor((floor - 2) / 2));
}

/** Time to its next fireball: 3 s × a random 0.15–1.2, divided by the floor multiplier. */
export function fireballCooldown(floor: number, rng: Rng): number {
    const frames = Math.round((180 * (0.15 + rng() * 1.05)) / bossSpeedMultiplier(floor));
    return (frames * 1000) / 60;
}
