import * as Phaser from 'phaser';
import { OBJECT_CLIPS } from '../assets';
import { addArt, type ArtClip } from '../art';
import { ART_CLIPS } from '../artManifest';
import type { GuideKey } from '../rules/guide';

/**
 * A creature, item or the boss as it looks in play (animated, if it moves),
 * centred on (x, y) and fitted to a `size` square. With `silhouette`, a dark
 * shape of it instead (something not met yet).
 */
export function addEntrySprite(scene: Phaser.Scene, x: number, y: number, key: GuideKey, size: number, silhouette = false): Phaser.GameObjects.Sprite {
    const sprite = entrySprite(scene, x, y, key);
    const clip = sprite.getData('artClip') as ArtClip, info = ART_CLIPS[clip];
    const [l, t, r, b] = info.inkBounds;
    sprite.setOrigin((l + r) / 2 / info.width, (t + b) / 2 / info.height);
    sprite.setScale(size / Math.max(r - l, b - t) / info.pixels);
    if (silhouette) {
        sprite.setTint(0x5c4f44).setTintMode(Phaser.TintModes.FILL);
    }
    return sprite;
}

/** Scales an image or sprite to fit a `size` square. */
export function fitTo<T extends Phaser.GameObjects.Image>(image: T, size: number): T {
    image.setScale(Math.min(size / image.width, size / image.height));
    return image;
}

function entrySprite(scene: Phaser.Scene, x: number, y: number, key: GuideKey): Phaser.GameObjects.Sprite {
    return addArt(scene, x, y, key === 'boss' ? 'bossIdle' : OBJECT_CLIPS[key]);
}
