// Registered runtime exports of the selected art studies. Physics sizes live
// separately: transparent padding and decorative motion never become hitboxes.
import * as Phaser from 'phaser';
import { ART_CLIPS } from './artManifest';
import { ASSET_BASE } from './config';
import { prefersReducedMotion } from './motion';
import { onProfileChange } from './profile';
import { UI } from './ui/kit';

export type ArtClip = keyof typeof ART_CLIPS;
export const artTexture = (clip: ArtClip): string => `art-${clip}`;

const atlases = import.meta.glob<object>('./art-atlases/*.json', { eager: true, import: 'default' });
const artSprites = new Set<Phaser.GameObjects.Sprite>();
let reducedMotion: boolean | undefined;

/** Only undo pauses owned by the motion setting, not a rig's manual frame hold. */
function syncArtMotion(sprite: Phaser.GameObjects.Sprite, clip: ArtClip): void {
    const pausedForMotion = sprite.getData('artMotionPaused') === true;
    if (prefersReducedMotion() && ART_CLIPS[clip].repeat === -1) {
        if (!sprite.anims.isPaused) {
            sprite.anims.pause();
            sprite.setData('artMotionPaused', true);
        }
    } else if (pausedForMotion) {
        sprite.anims.resume();
        sprite.setData('artMotionPaused', false);
    }
}

onProfileChange(save => {
    if (save.settings.reducedMotion === reducedMotion) return;
    reducedMotion = save.settings.reducedMotion;
    // Includes loops already in flight when Settings was opened. A scene pause
    // still stops its updates independently of the animation's motion setting.
    for (const sprite of artSprites) {
        syncArtMotion(sprite, sprite.getData('artClip') as ArtClip);
    }
});

export function loadArt(load: Phaser.Loader.LoaderPlugin): void {
    for (const clip of Object.keys(ART_CLIPS) as ArtClip[]) {
        if (!load.textureManager.exists(artTexture(clip))) {
            const atlas = atlases[`./art-atlases/${clip}.json`];
            if (!atlas) throw new Error(`Missing atlas metadata for ${clip}`);
            // Phaser accepts an inline JSON object, though its type signature only lists a URL.
            load.multiatlas(artTexture(clip), atlas as unknown as string, `${ASSET_BASE}art/`);
        }
    }
    load.image('art-icon-bolt', 'art/icon-shadow-bolt.png');
    load.image(UI.iconMagnetism, 'art/icon-magnetism.png');
    load.image(UI.iconStaff, 'art/icon-staff.png');
}

export function createArtAnimations(anims: Phaser.Animations.AnimationManager): void {
    for (const [clip, info] of Object.entries(ART_CLIPS) as [ArtClip, (typeof ART_CLIPS)[ArtClip]][]) {
        if (!anims.exists(artTexture(clip))) {
            anims.create({ key: artTexture(clip), frames: Array.from({ length: info.count }, (_, i) => ({ key: artTexture(clip), frame: String(i) })), frameRate: info.fps, repeat: info.repeat });
        }
    }
}

/** Change the decorative clip, preserving its registered anchor and visual size. */
export function setArt(sprite: Phaser.GameObjects.Sprite, clip: ArtClip, scale = 1, restart = false): void {
    const info = ART_CLIPS[clip];
    const changed = sprite.getData('artClip') !== clip;
    if (changed) sprite.setOrigin(info.origin[0] / info.width, info.origin[1] / info.height);
    const factor = scale / info.pixels;
    if (sprite.scaleX !== factor || sprite.scaleY !== factor) sprite.setScale(factor);
    if (restart || changed) {
        sprite.setData('artClip', clip);
        sprite.setData('artMotionPaused', false);
        sprite.setTexture(artTexture(clip), '0');
        sprite.play(artTexture(clip));
    }
    if (!artSprites.has(sprite)) {
        artSprites.add(sprite);
        sprite.once(Phaser.GameObjects.Events.DESTROY, () => artSprites.delete(sprite));
    }
    syncArtMotion(sprite, clip);
}

export function addArt(scene: Phaser.Scene, x: number, y: number, clip: ArtClip, scale = 1): Phaser.GameObjects.Sprite {
    const sprite = scene.add.sprite(x, y, artTexture(clip), '0');
    setArt(sprite, clip, scale);
    return sprite;
}

export function artEffect(scene: Phaser.Scene, x: number, y: number, clip: ArtClip, scale = 1): Phaser.GameObjects.Sprite {
    const sprite = addArt(scene, x, y, clip, scale);
    sprite.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => sprite.destroy());
    return sprite;
}
