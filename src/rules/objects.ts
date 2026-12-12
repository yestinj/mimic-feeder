// Everything that falls into the dungeon, as data (inventory §4).

export type CreatureKind = 'goblin' | 'dwarf' | 'wraith' | 'human' | 'elf' | 'dragon';
export type ShinyKind = 'crown' | 'diamond';
/** Existing saves use the bomb key for the powder keg. */
export type HazardKind = 'bomb' | 'fireball';
export type PowerUpKind = 'potion' | 'staff' | 'magnet';
export type ObjectKind = CreatureKind | 'cat' | ShinyKind | HazardKind | PowerUpKind;
/** What the mimic can eat: creatures and cats. */
export type EdibleKind = CreatureKind | 'cat';

/**
 * - creature: eaten from above for points; costs a life if it hits the side
 *   of the chest or the floor.
 * - cat: eaten from above for no points; lands safely and is rescued after
 *   3 s for 100; dies if the mimic touches it any other way (no life lost).
 * - shiny: collected on any contact; breaks harmlessly on the floor.
 * - hazard: costs a life on contact; explodes harmlessly on the floor.
 * - powerUp: collected on any contact for its effect; breaks harmlessly on the floor.
 */
export type ObjectCategory = 'creature' | 'cat' | 'shiny' | 'hazard' | 'powerUp';

export interface ObjectDef {
    readonly kind: ObjectKind;
    readonly category: ObjectCategory;
    /** Score and XP when eaten or collected. */
    readonly points: number;
    /** Relative chance in the normal spawn roll. Hazards roll separately (spawner.ts). */
    readonly weight: number;
    /** Display scale relative to the source image, at the reference size. */
    readonly scale: number;
    /** Fall speed relative to the current drop speed. */
    readonly fallSpeed: number;
    /** Magnetism pulls it in (shinies and kegs). */
    readonly magnetic?: boolean;
    /** What a Shadow Bolt does to it: destroys it (default), sets it off, or passes through. */
    readonly bolt?: 'destroy' | 'detonate' | 'pass';
    /** First floor it can appear on (default 1). */
    readonly fromFloor?: number;
}

// The p5 spawn table's probabilities, kept as they were: only their ratios
// matter, and later additions (dragons at 0.05) rely on the same scale.
const P5 = 1.111;

export const OBJECTS: Readonly<Record<ObjectKind, ObjectDef>> = {
    goblin: { kind: 'goblin', category: 'creature', points: 1, weight: 0.25 * P5, scale: 1 / 6, fallSpeed: 1 },
    dwarf: { kind: 'dwarf', category: 'creature', points: 3, weight: 0.2 * P5, scale: 3, fallSpeed: 1 },
    wraith: { kind: 'wraith', category: 'creature', points: 7, weight: 0.1 * P5, scale: 1.4, fallSpeed: 1 },
    human: { kind: 'human', category: 'creature', points: 10, weight: 0.2 * P5, scale: 1.5, fallSpeed: 1 },
    elf: { kind: 'elf', category: 'creature', points: 20, weight: 0.1 * P5, scale: 1.5, fallSpeed: 1 },
    // Dragons fly off when the mimic gets close (dragon.ts).
    dragon: { kind: 'dragon', category: 'creature', points: 25, weight: 0.05, scale: 1, fallSpeed: 1, fromFloor: 3 },
    cat: { kind: 'cat', category: 'cat', points: 0, weight: 0.05 * P5, scale: 1.5, fallSpeed: 1, fromFloor: 2 },
    // Drawn 45 and 35 px wide (the source images are 126 and 186 px wide).
    crown: { kind: 'crown', category: 'shiny', points: 50, weight: 0.03 * P5, scale: 45 / 126, fallSpeed: 1, magnetic: true },
    diamond: { kind: 'diamond', category: 'shiny', points: 100, weight: 0.02 * P5, scale: 35 / 186, fallSpeed: 1, magnetic: true },
    bomb: { kind: 'bomb', category: 'hazard', points: 0, weight: 0, scale: 1 / 2.5, fallSpeed: 1, magnetic: true, bolt: 'detonate' },
    fireball: { kind: 'fireball', category: 'hazard', points: 0, weight: 0, scale: 2.5, fallSpeed: 3, bolt: 'pass' },
    // Power-ups never come up in the normal roll; offers.ts decides when they appear.
    potion: { kind: 'potion', category: 'powerUp', points: 0, weight: 0, scale: 2, fallSpeed: 1 },
    staff: { kind: 'staff', category: 'powerUp', points: 0, weight: 0, scale: 1.5, fallSpeed: 1 },
    magnet: { kind: 'magnet', category: 'powerUp', points: 0, weight: 0, scale: 1.75, fallSpeed: 1 },
};

export const CREATURE_KINDS: readonly CreatureKind[] = ['goblin', 'dwarf', 'wraith', 'human', 'elf', 'dragon'];
export const EDIBLE_KINDS: readonly EdibleKind[] = [...CREATURE_KINDS, 'cat'];
export const SHINY_KINDS: readonly ShinyKind[] = ['crown', 'diamond'];
export const HAZARD_KINDS: readonly HazardKind[] = ['bomb', 'fireball'];
export const POWER_UP_KINDS: readonly PowerUpKind[] = ['potion', 'staff', 'magnet'];

export function isCreature(kind: ObjectKind): kind is CreatureKind {
    return OBJECTS[kind].category === 'creature';
}

/** Creatures and cats: what the mimic eats and the tentacles grab. */
export function isEdible(kind: ObjectKind): kind is EdibleKind {
    return isCreature(kind) || kind === 'cat';
}

export function isShiny(kind: ObjectKind): kind is ShinyKind {
    return OBJECTS[kind].category === 'shiny';
}

export function isHazard(kind: ObjectKind): kind is HazardKind {
    return OBJECTS[kind].category === 'hazard';
}

export function isPowerUp(kind: ObjectKind): kind is PowerUpKind {
    return OBJECTS[kind].category === 'powerUp';
}

/** Legacy logical footprints, in design pixels; deliberately independent of new textures. */
export const OBJECT_BODIES = {
    goblin: [85.78125, 86.015625], dwarf: [109.6875, 92.8125], wraith: [127.96875, 110.25],
    human: [92.8125, 97.03125], elf: [67.5, 111.796875], dragon: [180, 125.15625], cat: [52.734375, 61.171875],
    crown: [63.28125, 66.796875], diamond: [49.21875, 165 * 35 / 186 * 1080 / 768], bomb: [77.625, 86.0625],
    fireball: [175.78125, 175.78125], potion: [45, 67.5], staff: [67.5, 67.5], magnet: [78.75, 78.75],
} as const;
