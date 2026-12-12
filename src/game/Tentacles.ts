import * as Phaser from 'phaser';
import { GROUND_Y } from '../config';
import type { FallingObject } from './FallingObject';

/**
 * Tentacles reach their targets in 0.18 s, then pull them into the mouth over
 * 1 s. Targets keep falling while the chain reaches them, but from the moment
 * it's sent nothing touches them and they can't land, so using the tentacles
 * can't cost a life. (In the p5 game the chain took 0.5 s, and a target could
 * land or hit the side of the chest before it arrived.)
 */
const REACH_MS = 180;
const PULL_MS = 1000;

interface RibbonPoint { x: number; y: number; radius: number; front: boolean }

// These nine cross-section colours do not change along a tentacle or over time.
const FLESH_SHADES = Array.from({ length: 9 }, (_, strip) => {
    const n = -1 + (strip + 0.5) * 2 / 9;
    const light = 0.22 + 0.48 * Math.sqrt(Math.max(0, 1 - n * n)) + 0.13 * Math.exp(-(((n - 0.35) / 0.2) ** 2));
    return Phaser.Display.Color.GetColor(Math.round(155 * light), Math.round(66 * light), Math.round(91 * light));
});

interface Grab {
    readonly target: FallingObject;
    readonly back: Phaser.GameObjects.Graphics;
    readonly front: Phaser.GameObjects.Graphics;
    readonly points: RibbonPoint[];
    /** 0–1 while the chain reaches out. */
    reach: number;
    /** Where the target was when the pull began, and how far the pull has got (ms). */
    pullFrom: { x: number; y: number } | null;
    pulled: number;
}

/** Flexible plum feeding tendrils; claiming and pull timing remain unchanged. */
export class Tentacles {
    private grabs: Grab[] = [];

    constructor(private readonly scene: Phaser.Scene, private readonly depth: number) {}

    get active(): boolean {
        return this.grabs.length > 0;
    }

    lash(targets: readonly FallingObject[]): void {
        for (const target of targets) {
            target.grab();
            const back = this.scene.add.graphics().setDepth(target.depth - 0.05);
            const front = this.scene.add.graphics().setDepth(this.depth);
            const points = Array.from({ length: 45 }, () => ({ x: 0, y: 0, radius: 0, front: false }));
            this.grabs.push({ target, back, front, points, reach: 0, pullFrom: null, pulled: 0 });
        }
    }

    /**
     * Moves the chains on by `delta` ms, from the mouth at (x, y). A target that
     * reaches the mouth is passed to `eaten`; one that's gone (eaten, shot or
     * hit side-on first) just lets its chain go.
     */
    update(delta: number, x: number, y: number, eaten: (target: FallingObject) => void): void {
        for (const grab of [...this.grabs]) {
            const { target } = grab;
            if (!target.active) {
                this.release(grab);
                continue;
            }
            let length: number;
            if (!grab.pullFrom) {
                grab.reach = Math.min(1, grab.reach + delta / REACH_MS);
                length = grab.reach;
                if (target.body.bottom >= GROUND_Y) {
                    // It can't land while claimed: it waits on the floor for the chain.
                    target.settle(GROUND_Y);
                }
                if (grab.reach >= 1) {
                    // From here the chain moves it.
                    target.setVelocity(0, 0);
                    grab.pullFrom = { x: target.x, y: target.y };
                }
            } else {
                grab.pulled += delta;
                const progress = Phaser.Math.Easing.Quadratic.In(Math.min(1, grab.pulled / PULL_MS));
                target.setPosition(
                    Phaser.Math.Linear(grab.pullFrom.x, x, progress),
                    Phaser.Math.Linear(grab.pullFrom.y, y, progress),
                );
                length = 1;
                if (grab.pulled >= PULL_MS) {
                    this.release(grab);
                    eaten(target);
                    continue;
                }
            }
            this.drawTentacle(grab, x, y, target.x, target.y, length);
        }
    }

    clear(): void {
        [...this.grabs].forEach((grab) => this.release(grab));
    }

    private drawTentacle(grab: Grab, x: number, y: number, tx: number, ty: number, fraction: number): void {
        const side = tx < x ? -1 : 1, root = { x: x + side * 8, y: y + 16 };
        const radius = Math.max(grab.target.body.width, grab.target.body.height) * (grab.target.kind === 'dwarf' ? 0.3 : 0.2);
        const coil = Phaser.Math.Clamp((fraction - 0.7) / 0.3, 0, 1), angle = Math.PI * (side < 0 ? 0.15 : 0.85);
        const ex = Phaser.Math.Linear(root.x, tx + Math.cos(angle) * radius, fraction);
        const ey = Phaser.Math.Linear(root.y, ty + Math.sin(angle) * radius * 0.45, fraction);
        const distance = Math.hypot(ex - root.x, ey - root.y), bend = Math.min(110, distance * 0.5) * (1 - 0.3 * grab.pulled / PULL_MS);
        const p1x = root.x + side * bend, p1y = root.y - Math.min(75, distance * 0.4);
        const p2x = ex - side * bend, p2y = ey + Math.min(55, distance * 0.3);
        const points = grab.points;
        for (let i = 0; i <= 24; i++) {
            const p = points[i];
            if (!p) continue;
            const t = i / 24, u = 1 - t;
            p.x = u ** 3 * root.x + 3 * u * u * t * p1x + 3 * u * t * t * p2x + t ** 3 * ex;
            p.y = u ** 3 * root.y + 3 * u * u * t * p1y + 3 * u * t * t * p2y + t ** 3 * ey;
            p.radius = Phaser.Math.Linear(Math.min(8, 3 + distance * 0.03), 3.6, t);
            p.front = false;
        }
        for (let i = 1; i <= 20 && coil > 0; i++) {
            const t = i / 20, a = angle - side * Math.PI * 1.7 * coil * t, r = radius * (1 - 0.13 * t);
            const p = points[24 + i];
            if (!p) continue;
            p.x = ex - Math.cos(angle) * radius + Math.cos(a) * r;
            p.y = ey - Math.sin(angle) * radius * 0.45 + Math.sin(a) * r * 0.45;
            p.radius = Phaser.Math.Linear(3.6, 0.45, t);
            p.front = Math.sin(a) > 0;
        }
        grab.back.clear(); grab.front.clear();
        const count = coil > 0 ? 45 : 25;
        for (let i = 1; i < count; i++) {
            const a = points[i - 1], b = points[i];
            if (!a || !b) continue;
            const length = Math.hypot(b.x - a.x, b.y - a.y) || 1, nx = -(b.y - a.y) / length, ny = (b.x - a.x) / length;
            const graphic = b.front ? grab.front : grab.back;
            for (let strip = 0; strip < 9; strip++) {
                const n0 = -1 + strip * 2 / 9, n1 = -1 + (strip + 1) * 2 / 9;
                const ax = a.x + nx * a.radius * n0, ay = a.y + ny * a.radius * n0;
                const bx = b.x + nx * b.radius * n0, by = b.y + ny * b.radius * n0;
                const cx = b.x + nx * b.radius * n1, cy = b.y + ny * b.radius * n1;
                const dx = a.x + nx * a.radius * n1, dy = a.y + ny * a.radius * n1;
                graphic.fillStyle(FLESH_SHADES[strip] ?? 0);
                // Direct triangles avoid allocating and triangulating a polygon
                // (plus four Vector2s) for every strip of every segment, every frame.
                graphic.fillTriangle(ax, ay, bx, by, cx, cy);
                graphic.fillTriangle(ax, ay, cx, cy, dx, dy);
            }
        }
    }

    private release(grab: Grab): void {
        grab.back.destroy();
        grab.front.destroy();
        this.grabs = this.grabs.filter((other) => other !== grab);
    }
}
