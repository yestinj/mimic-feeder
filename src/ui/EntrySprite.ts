import * as Phaser from 'phaser';
import { artTexture, type ArtClip } from '../art';
import { ART_CLIPS } from '../artManifest';
import type { GuideKey } from '../rules/guide';

interface EntryArt {
    readonly clip: ArtClip;
    readonly pose?: number;
    readonly scale?: number;
    /** Offset toward the main form, as a fraction of the longest dimension. */
    readonly centre?: readonly [number, number];
}

/** Stable menu poses, sized together for comparable visible weight. */
const ENTRY_ART: Record<GuideKey, EntryArt> = {
    goblin: { clip: 'goblin-fall', scale: 1.03, centre: [0, -0.06] },
    dwarf: { clip: 'dwarf-fall' },
    wraith: { clip: 'wraith-fall', scale: 1.13, centre: [-0.04, -0.02] },
    human: { clip: 'human-portrait', scale: 0.98, centre: [-0.01, 0.03] },
    elf: { clip: 'elf-portrait', scale: 0.98, centre: [0.02, 0.03] },
    dragon: { clip: 'dragon-fall', pose: 1, scale: 1.10, centre: [0, -0.09] },
    cat: { clip: 'cat-wait', scale: 0.97 },
    crown: { clip: 'crown', scale: 0.99, centre: [0, 0.05] },
    diamond: { clip: 'diamond', scale: 0.90, centre: [0, -0.07] },
    bomb: { clip: 'keg-fall', scale: 0.88, centre: [0.005, 0.065] },
    fireball: { clip: 'fireball-portrait', scale: 0.85, centre: [0, 0.065] },
    potion: { clip: 'potion', scale: 0.89, centre: [0, 0.08] },
    staff: { clip: 'staff-portrait', scale: 0.99, centre: [0, -0.115] },
    magnet: { clip: 'magnet', scale: 0.85 },
    boss: { clip: 'bossIdle', pose: 16, scale: 1.07 },
};

/**
 * A still picture fitted to the menu's icon space. Undiscovered entries
 * use a dark silhouette of the same picture.
 */
export function addEntrySprite(scene: Phaser.Scene, x: number, y: number, key: GuideKey, size: number, silhouette = false): Phaser.GameObjects.Sprite {
    const { clip, pose = 0, scale = 1, centre: [offsetX, offsetY] = [0, 0] } = ENTRY_ART[key];
    const index = String(Math.min(pose, ART_CLIPS[clip].count - 1));
    const sprite = scene.add.sprite(x, y, artTexture(clip), index);
    const frame = sprite.frame;
    const span = Math.max(frame.width, frame.height);
    sprite.setDisplayOrigin(
        frame.x + frame.width / 2 + offsetX * span,
        frame.y + frame.height / 2 + offsetY * span,
    );
    sprite.setScale(size * scale / span);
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
