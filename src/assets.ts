// The game's art, animations, sounds and music: Phaser keys and the files they
// load from assets/ next to the page (public/assets/, copied into the build as it is).
import type * as Phaser from 'phaser';
import { ASSET_BASE } from './config';
import { artTexture, createArtAnimations, loadArt, type ArtClip } from './art';
import { FLOORS, floorIndex } from './rules/floors';
import type { ObjectKind } from './rules/objects';
import type { MusicTrack } from './rules/progression';

export const TEXTURES = {
    chestClosed: 'chest-closed',
    chestAjar: 'chest-ajar',
    chestOpen: 'chest-open',
    /** The Ninefold Judgment's apparition (loaded in the background). */
    apparition: 'judgment-apparition',
} as const;

/** Background texture for a floor index (0 = Floor 1). */
export function backgroundKey(index: number): string {
    return `bg-floor-${index + 1}`;
}

/** A floor's background, or the closest earlier floor's while it's still loading. */
export function floorBackground(textures: Phaser.Textures.TextureManager, floor: number): string {
    return backgroundKey(shownBackgroundIndex(textures, floor));
}

/** Which background a floor shows (its index in FLOORS): its own, or the closest earlier one while it's still loading. */
export function shownBackgroundIndex(textures: Phaser.Textures.TextureManager, floor: number): number {
    for (let index = floorIndex(floor); index > 0; index--) {
        if (textures.exists(backgroundKey(index))) {
            return index;
        }
    }
    return 0;
}

/** Existing animation names remain stable for scene callers. */
const SEQUENCES = {
    fireball: 'fireball', fireballBurst: 'fireballBurst', bombExplosion: 'keg-burst', groundSplat: 'groundSplat',
    potion: 'potion', magnet: 'magnet', shadowBolt: 'shadowBolt', boltHit: 'boltHit',
    bossFly: 'bossBody', bossIdle: 'bossIdle', bossHit: 'bossHit', bossDie: 'bossDie', bossFireball: 'bossFireball',
} as const satisfies Record<string, ArtClip>;

export type AnimationName = keyof typeof SEQUENCES;

/** A registered still for sizing before an animation begins. */
export function firstFrame(name: AnimationName): string { return artTexture(SEQUENCES[name]); }

export const OBJECT_CLIPS: Record<ObjectKind, ArtClip> = {
    goblin: 'goblin-fall', dwarf: 'dwarf-fall', wraith: 'wraith-fall', human: 'human-male-fall', elf: 'elf-male-fall',
    dragon: 'dragon-fall', cat: 'cat-fall', crown: 'crown', diamond: 'diamond', bomb: 'keg-fall',
    staff: 'staff', magnet: 'magnet', potion: 'potion', fireball: 'fireball',
};
export function objectTexture(kind: ObjectKind): string { return artTexture(OBJECT_CLIPS[kind]); }

/** Sound effects and their volumes (inventory §9: most at 0.2, the important ones at 0.5). */
export const SOUNDS = {
    jump: { file: 'jump.mp3', volume: 0.2 },
    doubleJump: { file: 'double_jump.mp3', volume: 0.2 },
    collect: { file: 'collect.mp3', volume: 0.5 },
    glassBreak: { file: 'glass_break.mp3', volume: 0.2 },
    gameOver: { file: 'game_over.mp3', volume: 0.2 },
    levelComplete: { file: 'level_complete.mp3', volume: 0.2 },
    playerLevelUp: { file: 'player_level_up.mp3', volume: 0.2 },
    explode: { file: 'explode.mp3', volume: 0.5 },
    splat: { file: 'splat.mp3', volume: 0.2 },
    loseLife: { file: 'lose_life.mp3', volume: 0.2 },
    /** Shadow Bolt; crowns and diamonds announce themselves with it too. */
    castSpell: { file: 'cast_spell.mp3', volume: 0.2 },
    boltHit: { file: 'shadowbolt_hit.mp3', volume: 0.2 },
    slurp: { file: 'slurp.mp3', volume: 0.5 },
    magnetism: { file: 'magnetism.mp3', volume: 0.5 },
    wizardStaff: { file: 'wizard_staff.mp3', volume: 0.2 },
    healthPotion: { file: 'health_potion.mp3', volume: 0.2 },
    catMeow: { file: 'cat_meow.mp3', volume: 0.5 },
    catHurt: { file: 'cat_hurt.mp3', volume: 0.5 },
    bossDeath: { file: 'boss_death.mp3', volume: 0.5 },
    /** The dungeon's voice in the Ninefold Judgment. */
    dungeonWarning: { file: 'dungeon_warning.mp3', volume: 0.85 },
    dungeonJudgment: { file: 'dungeon_judgment.mp3', volume: 0.85 },
    dungeonRelents: { file: 'dungeon_relents.mp3', volume: 0.85 },
    // New in M4b, from Kenney's CC0 packs (kenney.nl) unless noted: each trimmed, peak-normalised
    // to -1 dB and converted to mono MP3 with ffmpeg. Source pack and file after each.
    /** Menu focus moving (UI Audio: rollover2). */
    uiMove: { file: 'ui_move.mp3', volume: 0.25 },
    /** A button or menu item chosen (Interface Sounds: select_001). */
    uiSelect: { file: 'ui_select.mp3', volume: 0.4 },
    /** Back, Esc, closing a screen (UI Audio: switch26). */
    uiBack: { file: 'ui_back.mp3', volume: 0.35 },
    /** A tab changing (UI Audio: switch13). */
    uiTab: { file: 'ui_tab.mp3', volume: 0.35 },
    /** A Settings toggle flipped (Interface Sounds: toggle_001). */
    uiToggle: { file: 'ui_toggle.mp3', volume: 0.35 },
    /** A Settings slider stepping (Interface Sounds: tick_004). */
    uiTick: { file: 'ui_tick.mp3', volume: 0.3 },
    /** Each count in the results' tally (Interface Sounds: tick_001). */
    tallyTick: { file: 'tally_tick.mp3', volume: 0.25 },
    /** The results' score landing (Casino Audio: chips-stack-2). */
    tallyScore: { file: 'tally_score.mp3', volume: 0.45 },
    /** "New best!" mid-run (Interface Sounds: confirmation_001). */
    newBest: { file: 'new_best.mp3', volume: 0.45 },
    /**
     * The dash: made for the game (original), not from a pack. White noise
     * through a resonant band-pass whose centre falls from about 3.4 kHz to
     * 500 Hz over 0.26 s, with a little noise an octave up for air, under a
     * quick swell and longer fade: something swooping past.
     */
    dashWhoosh: { file: 'dash_whoosh.mp3', volume: 0.35 },
    /** The mimic's lid on the title screen: lifting (RPG Audio: bookOpen), flipping open (beltHandle1) and shutting (bookClose). */
    lidLift: { file: 'lid_lift.mp3', volume: 0.35 },
    lidOpen: { file: 'lid_open.mp3', volume: 0.35 },
    lidShut: { file: 'lid_shut.mp3', volume: 0.3 },
    /** A boss arriving (Sci-Fi Sounds: lowFrequency_explosion_001). */
    bossRumble: { file: 'boss_rumble.mp3', volume: 0.6 },
} as const;

export type SoundName = keyof typeof SOUNDS;

export function soundKey(name: SoundName): string {
    return `sfx-${name}`;
}

/** The floor tracks, and the boss fight's. */
export type Track = MusicTrack | 'boss';

export const MUSIC: Record<Track, { readonly key: string; readonly file: string }> = {
    music1: { key: 'music-1', file: 'music/background1.mp3' },
    music2: { key: 'music-2', file: 'music/background2.mp3' },
    boss: { key: 'music-boss', file: 'music/boss.mp3' },
};
export const MUSIC_VOLUME = 0.4;

/** Everything Floor 1 needs: loaded behind the loading screen. */
export function loadCoreAssets(load: Phaser.Loader.LoaderPlugin): void {
    load.setPath(ASSET_BASE);
    load.image(backgroundKey(0), `backgrounds/${FLOORS[0]?.background ?? ''}`);
    load.image(TEXTURES.chestClosed, 'art/chest-closed.webp');
    load.image(TEXTURES.chestAjar, 'art/chest-ajar.webp');
    load.image(TEXTURES.chestOpen, 'art/chest-open.webp');
    loadArt(load);
    for (const [name, sound] of Object.entries(SOUNDS)) {
        load.audio(soundKey(name as SoundName), sound.file);
    }
    load.audio(MUSIC.music1.key, MUSIC.music1.file);
}

/**
 * Later floors' backgrounds, the second music track and the boss music, loaded in the
 * background once the game is running (inventory §5). Until a floor's
 * background arrives, the closest earlier floor's is shown.
 */
export function loadDeferredAssets(load: Phaser.Loader.LoaderPlugin): void {
    load.setPath(ASSET_BASE);
    FLOORS.forEach((floor, index) => {
        if (index > 0) {
            load.image(backgroundKey(index), `backgrounds/${floor.background}`);
        }
    });
    load.audio(MUSIC.music2.key, MUSIC.music2.file);
    load.audio(MUSIC.boss.key, MUSIC.boss.file);
    load.image(TEXTURES.apparition, 'ninefold_judgment.webp');
}

export function createAnimations(anims: Phaser.Animations.AnimationManager): void {
    createArtAnimations(anims);
}
