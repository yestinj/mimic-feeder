import type { Rect } from '../rules/contact';

/** Pick the hitbox face that was touched and place the burst on the painted face. */
export function hazardImpactPoint(hazard: Rect, chest: Rect, paint: Rect): { x: number; y: number } {
    const x = hazard.x + hazard.width / 2;
    const y = hazard.y + hazard.height / 2;
    const fromLeft = x < chest.x + chest.width / 2;
    const fromAbove = y <= chest.y + chest.height / 2;
    const across = fromLeft ? hazard.x + hazard.width - chest.x : chest.x + chest.width - hazard.x;
    const down = fromAbove ? hazard.y + hazard.height - chest.y : chest.y + chest.height - hazard.y;
    // The chest's rounded lid leaves transparent corners in its painted bounds.
    const corner = Math.min(paint.width, paint.height) * 0.15;
    if (down <= across) {
        return { x: Math.max(paint.x + corner, Math.min(x, paint.x + paint.width - corner)), y: fromAbove ? paint.y : paint.y + paint.height };
    }
    return { x: fromLeft ? paint.x : paint.x + paint.width, y: Math.max(paint.y + corner, Math.min(y, paint.y + paint.height - corner)) };
}

// Decorative droplets, in world coordinates. They never create physics bodies
// or affect damage. Their ground is the playfield's floor, even for an air hit.
const DROPS = [
    [2, -7, 205, -145, 8, 7], [5, -2, 245, -75, 14, 8],
    [3, 2, 215, 20, 20, 6], [2, 7, 165, 105, 26, 7.5],
    [7, -3, 165, -35, 32, 5.5], [6, 4, 235, 65, 38, 6],
] as const;
export const SIDE_DROP_COUNT = DROPS.length;
export const SIDE_IMPACT_MS = 800;
const clamp = (v: number): number => Math.max(0, Math.min(1, v));
export const smoothImpact = (v: number): number => { const t = clamp(v); return t * t * (3 - 2 * t); };

export function sideDropAt(age: number, index: number, rootY: number, groundY: number, bodyWidth: number) {
    const spec = DROPS[index];
    if (!spec || age < 0 || age >= SIDE_IMPACT_MS) return null;
    const [ox, oy, vx, vy, delay, size] = spec;
    const f = bodyWidth / 85.78125, t = (age - delay) / 1000;
    if (t < 0) return null;
    const gravity = 1450 * f, velocityY = vy * f;
    const startY = Math.min(groundY, rootY + oy * f);
    const flight = (-velocityY + Math.sqrt(velocityY ** 2 + 2 * gravity * (groundY - startY))) / gravity;
    const used = Math.min(t, flight), landed = t >= flight, landingAge = (t - flight) * 1000;
    if (landed && landingAge >= 115) return null;
    return {
        x: (ox + vx * used) * f,
        y: landed ? groundY : startY + velocityY * used + gravity * used * used / 2,
        rotation: Math.atan2(vx * f, -(velocityY + gravity * used)),
        width: size * f,
        alpha: landed ? 1 - smoothImpact(landingAge / 115) : clamp(t * 100) * (1 - smoothImpact((age - 650) / 150)),
        landed,
        landingAge,
    };
}
