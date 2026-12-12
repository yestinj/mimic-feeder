// One-off visual effects in the game world: explosions, splats, "+N" points,
// glows and screen shake.
import * as Phaser from 'phaser';
import { addArt, artEffect, type ArtClip } from '../art';
import type { ObjectKind } from '../rules/objects';
import { objectArtScale, type FallingObject } from './FallingObject';
import { DESIGN_HEIGHT, DESIGN_WIDTH, GROUND_Y, SIZE_SCALE } from '../config';
import { prefersReducedMotion, screenShakeEnabled } from '../motion';
import { COLOURS, TEXT_COLOURS, TYPE } from '../theme';
import { UI } from '../ui/kit';
import { addText } from '../ui/text';
import { ART_CLIPS } from '../artManifest';
import { sideDropAt, smoothImpact, SIDE_DROP_COUNT, SIDE_IMPACT_MS } from './impactMotion';

/**
 * Shakes the camera. `strength` is the p5 game's shake amount in reference
 * pixels; it decayed by 10% per frame, which this approximates with a steady
 * shake at about half the strength for the same time. A stronger shake takes
 * over from one that's running; a weaker or equal one leaves it to finish (a
 * hit straight after a dash still shakes hard). Skipped when screen shake is
 * off in Settings.
 */
export function shake(camera: Phaser.Cameras.Scene2D.Camera, strength: number): void {
    if (!screenShakeEnabled()) {
        return;
    }
    if (strength <= shakeStrength(camera)) {
        return;
    }
    const frames = Math.log(0.5 / strength) / Math.log(0.9);
    const pixels = strength * 0.5 * SIZE_SCALE;
    camera.shake((frames * 1000) / 60, new Phaser.Math.Vector2(pixels / DESIGN_WIDTH, pixels / DESIGN_HEIGHT), true);
}

/** The strength of the shake the camera is running, read back from Phaser's effect; 0 when still. */
export function shakeStrength(camera: Phaser.Cameras.Scene2D.Camera): number {
    const effect = camera.shakeEffect;
    return effect.isRunning ? Math.round((effect.intensity.x * DESIGN_WIDTH) / (0.5 * SIZE_SCALE)) : 0;
}

/** Painted hazard effects retain their approved world sizes, independent of sprite padding. */
export function explode(scene: Phaser.Scene, kind: 'bomb' | 'fireball', x: number, y: number, _objectWidth: number, objectHeight: number): Phaser.GameObjects.Sprite {
    return hazardBurst(scene, kind, x, kind === 'fireball' ? y + objectHeight / 2 : y);
}

/** Play the burst at a known point of impact. */
export function hazardBurst(scene: Phaser.Scene, kind: 'bomb' | 'fireball', x: number, y: number): Phaser.GameObjects.Sprite {
    return artEffect(scene, x, y, kind === 'fireball' ? 'fireballBurst' : 'bombExplosion');
}

export function splat(scene: Phaser.Scene, x: number, y: number, objectWidth: number): Phaser.GameObjects.Sprite {
    return artEffect(scene, x, y, 'groundSplat', objectWidth / 85.78125);
}

export function sideSplat(scene: Phaser.Scene, x: number, y: number, width: number, direction: number, spectral: boolean): Phaser.GameObjects.Sprite | Phaser.GameObjects.Container {
    if (spectral) {
        const effect = artEffect(scene, x, y, 'wraithSide', width / 127.96875);
        if (direction < 0) effect.setFlipX(true);
        return effect;
    }
    const group = scene.add.container(x, y).setScale(direction < 0 ? -1 : 1, 1);
    const fan = addArt(scene, 0, 0, 'side-fan');
    const drops = Array.from({ length: SIDE_DROP_COUNT }, () => addArt(scene, 0, 0, 'blood-drop').setVisible(false));
    const landings = Array.from({ length: SIDE_DROP_COUNT }, () => addArt(scene, 0, 0, 'blood-landing').setVisible(false));
    group.add([fan, ...drops, ...landings]);
    scene.tweens.addCounter({
        from: 0, to: SIDE_IMPACT_MS, duration: SIDE_IMPACT_MS,
        onUpdate: tween => {
            const age = tween.getValue() ?? 0;
            const spread = 1 - Math.exp(-age / 22), late = smoothImpact((age - 70) / 170);
            const fx = width * 1.15 * (0.18 + 0.82 * spread) / 100;
            fan.setScale(fx / ART_CLIPS['side-fan'].pixels, fx * (0.35 + 0.65 * spread) * (1 - 0.44 * late) / ART_CLIPS['side-fan'].pixels)
                .setAlpha(Math.min(1, age / 10) * (1 - smoothImpact((age - 75) / 165))).setVisible(age < 240);
            for (let i = 0; i < SIDE_DROP_COUNT; i++) {
                const drop = drops[i], landing = landings[i];
                if (!drop || !landing) continue;
                const state = sideDropAt(age, i, y, GROUND_Y, width);
                drop.setVisible(state !== null && !state.landed);
                landing.setVisible(state !== null && state.landed);
                if (!state) continue;
                if (state.landed) {
                    const u = state.landingAge / 115;
                    const scale = state.width * (1.4 + smoothImpact(u)) / 10 / ART_CLIPS['blood-landing'].pixels;
                    landing.setPosition(state.x, GROUND_Y - y).setScale(scale, scale * (1 - 0.7 * u)).setAlpha(state.alpha);
                } else {
                    drop.setPosition(state.x, state.y - y).setScale(state.width / 8 / ART_CLIPS['blood-drop'].pixels)
                        .setRotation(state.rotation).setAlpha(state.alpha);
                }
            }
        },
        onComplete: () => group.destroy(),
    });
    return group;
}

export function floorRemnant(scene: Phaser.Scene, kind: ObjectKind, x: number, y: number): Phaser.GameObjects.Sprite | null {
    const clip: Partial<Record<ObjectKind, ArtClip>> = { crown: 'crownFloor', diamond: 'diamondFloor', potion: 'potionFloor', staff: 'staffFloor', magnet: 'magnetFloor', wraith: 'wraithFloor' };
    const selected = clip[kind];
    return selected ? artEffect(scene, x, y, selected, objectArtScale(kind)) : null;
}

/** A clear cue removes the logical object immediately; its art dissolves independently. */
export function dissolve(scene: Phaser.Scene, object: FallingObject): Phaser.GameObjects.Sprite {
    const selected = `dissolve-${object.artActor}`;
    return artEffect(scene, object.x, object.y, selected as ArtClip, object.artScale);
}

export function boltHit(scene: Phaser.Scene, x: number, y: number): Phaser.GameObjects.Sprite {
    return artEffect(scene, x, y, 'boltHit');
}

/** "+N" rising from (x, y) and fading. Big and gold for treasure. */
export function pointsPopup(scene: Phaser.Scene, x: number, y: number, points: number, big: boolean): Phaser.GameObjects.Text {
    const text = addText(scene, x, y, `+${points}`, big ? TYPE.heading : TYPE.body, {
        bold: true,
        colour: big ? TEXT_COLOURS.gold : TEXT_COLOURS.primary,
    }).setOrigin(0.5, 1);
    scene.tweens.add({
        targets: text,
        y: y - (big ? 110 : 80),
        alpha: { from: 1, to: 0 },
        duration: big ? 1000 : 800,
        ease: 'Cubic.Out',
        onComplete: () => text.destroy(),
    });
    return text;
}

/** A soft glow that follows `target` for a second, for treasure as it appears. */
export function spawnGlow(scene: Phaser.Scene, target: Phaser.GameObjects.Components.Transform & Phaser.GameObjects.GameObject, colour: number, size: number): Phaser.GameObjects.Image {
    const glow = scene.add.image(target.x, target.y, UI.glow).setTint(colour).setDisplaySize(size, size).setAlpha(0.75);
    scene.tweens.add({
        targets: glow,
        alpha: 0,
        duration: 1000,
        ease: 'Sine.In',
        onUpdate: () => {
            if (target.active) {
                glow.setPosition(target.x, target.y);
            }
        },
        onComplete: () => glow.destroy(),
    });
    return glow;
}

export const GLOW_COLOURS = {
    crown: COLOURS.goldBright,
    diamond: 0x5ad8ff,
} as const;

/** Painted low dust, registered to the actual landing rather than the body animation. */
export function dust(scene: Phaser.Scene, x: number, y: number, width: number): Phaser.GameObjects.Sprite {
    return artEffect(scene, x, y, 'jump-dust', width / 158.625);
}

/** A ragged flesh-coloured departure imprint and three short, tapered wakes. */
export function dashWake(scene: Phaser.Scene, from: number, to: number, bottom: number, width: number, height: number): void {
    const distance = to - from;
    if (Math.abs(distance) < 1 || prefersReducedMotion()) return;
    artEffect(scene, from, bottom, 'dash-imprint', width / 158.625).setDepth(0.9);
    const graphic = scene.add.graphics().setDepth(0.9), side = Math.sign(distance);
    for (let row = 0; row < 3; row++) {
        const start = from - side * width * 0.2, end = to - side * width * 0.3;
        const points: Phaser.Math.Vector2[] = [];
        for (const sign of [-1, 1]) {
            for (let j = 0; j <= 18; j++) {
                const u = (sign < 0 ? j : 18 - j) / 18;
                const thickness = (row === 1 ? 5 : 3) * width / 158.625 * Math.sin(Math.PI * u);
                points.push(new Phaser.Math.Vector2(start + (end - start) * u, bottom - height * (0.24 + row * 0.23) + Math.sin(u * 8 + row * 2) * Math.sin(Math.PI * u) * 1.7 + sign * thickness));
            }
        }
        graphic.fillStyle(row === 1 ? 0x754e7b : 0x51345b, 0.25).fillPoints(points, true);
    }
    scene.tweens.add({ targets: graphic, alpha: 0, duration: 150, ease: 'Sine.Out', onComplete: () => graphic.destroy() });
}
