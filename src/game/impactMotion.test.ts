import { describe, expect, it } from 'vitest';
import { hazardImpactPoint, sideDropAt, SIDE_DROP_COUNT, SIDE_IMPACT_MS } from './impactMotion';

it('anchors hazard bursts to the painted lid or side when the hazard first overlaps the hitbox', () => {
    const chest = { x: 100, y: 200, width: 160, height: 120 };
    const paint = { x: 103, y: 193, width: 154, height: 127 };
    const bomb = { x: 137, y: 118, width: 78, height: 86 };
    const fireball = { x: 252, y: 219, width: 84, height: 84 };
    expect(hazardImpactPoint(bomb, chest, paint)).toEqual({ x: 176, y: 193 });
    expect(hazardImpactPoint(fireball, chest, paint)).toEqual({ x: 257, y: 261 });
    const lidCorner = hazardImpactPoint({ ...fireball, y: 117 }, chest, paint);
    expect(lidCorner.y).toBe(paint.y);
    expect(lidCorner.x).toBeLessThan(245);
});

describe('world-registered side-hit droplets', () => {
    it('places every landing on the actual floor for ground, air and grown-size impacts', () => {
        let landings = 0;
        for (const root of [1050, 975, 800, 500]) for (const width of [52.734375, 85.78125, 109.6875]) {
            for (let age = 0; age < SIDE_IMPACT_MS; age += 5) for (let i = 0; i < SIDE_DROP_COUNT; i++) {
                const drop = sideDropAt(age, i, root, 1054, width);
                if (!drop) continue;
                expect(drop.y).toBeLessThanOrEqual(1054);
                if (drop.landed) { expect(drop.y).toBe(1054); landings++; }
            }
        }
        expect(landings).toBeGreaterThan(0);
    });
    it('keeps a high impact airborne instead of splashing 120 pixels below the contact', () => {
        const drop = sideDropAt(500, 3, 500, 1054, 85.78125);
        expect(drop?.landed).toBe(false);
        expect(drop?.y).toBeLessThan(1054);
    });
    it('clears all decorative work within the existing effect lifetime', () => {
        for (let i = 0; i < SIDE_DROP_COUNT; i++) {
            expect(sideDropAt(SIDE_IMPACT_MS, i, 500, 1054, 85.78125)).toBeNull();
            expect(sideDropAt(-1, i, 500, 1054, 85.78125)).toBeNull();
        }
    });
});
