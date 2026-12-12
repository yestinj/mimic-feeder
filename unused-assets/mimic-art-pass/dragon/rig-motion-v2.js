// Standalone art proof only. The shipped game does not load this rig.
window.createDragonMotion = function createDragonMotion(ctx, images) {
    const TAU = Math.PI * 2;
    const clamp = value => Math.max(0, Math.min(1, value));
    const smooth = value => {
        const t = clamp(value);
        return t * t * (3 - 2 * t);
    };
    // Integral of smoothstep: continuous velocity at both ends of a blend.
    const integratedSmooth = value => {
        if (value <= 0) return 0;
        if (value >= 1) return value - 0.5;
        return value * value * value - value * value * value * value * 0.5;
    };
    const escapeAt = 850;
    const escapeEnd = 2350;
    const blendMs = 220;
    const fallRate = 1 / 1.12;

    function escapeAmount(ms) {
        return smooth((ms - escapeAt) / blendMs) - smooth((ms - escapeEnd + blendMs) / blendMs);
    }

    function escapeSeconds(ms) {
        return blendMs / 1000 * (integratedSmooth((ms - escapeAt) / blendMs) - integratedSmooth((ms - escapeEnd + blendMs) / blendMs));
    }

    function flightState(ms) {
        const boost = escapeAmount(ms);
        const poweredSeconds = escapeSeconds(ms);
        const drop = 66;
        const speed = drop * 2;
        const angle = -Math.PI / 6;
        return {
            ms,
            boost,
            phase: TAU * (ms / 1000 * fallRate + poweredSeconds * (1 / 0.48 - fallRate)),
            x: 400 + Math.cos(angle) * speed * poweredSeconds,
            y: 175 + drop * ms / 1000 + (Math.sin(angle) * speed - drop) * poweredSeconds,
            rotation: 0.36 * boost,
            stage: ms >= escapeAt && ms < escapeEnd ? 'escape' : 'flight',
            speed,
            flightMs: escapeEnd - escapeAt,
        };
    }

    function caughtState(ms, grabAt) {
        const transition = smooth((ms - grabAt) / 180);
        const struggleSeconds = 0.18 * integratedSmooth((ms - grabAt) / 180);
        return {
            boost: 0,
            tension: transition,
            phase: TAU * (ms / 1000 * fallRate + struggleSeconds * (1 / 0.38 - fallRate)),
        };
    }

    function triangle(image, source, destination) {
        const [s0, s1, s2] = source;
        const [d0, d1, d2] = destination;
        const ux = s1.x - s0.x;
        const uy = s1.y - s0.y;
        const vx = s2.x - s0.x;
        const vy = s2.y - s0.y;
        const determinant = ux * vy - uy * vx;
        const dx1 = d1.x - d0.x;
        const dy1 = d1.y - d0.y;
        const dx2 = d2.x - d0.x;
        const dy2 = d2.y - d0.y;
        const a = (dx1 * vy - dx2 * uy) / determinant;
        const b = (dy1 * vy - dy2 * uy) / determinant;
        const c = (ux * dx2 - vx * dx1) / determinant;
        const d = (ux * dy2 - vx * dy1) / determinant;
        const centre = { x: (d0.x + d1.x + d2.x) / 3, y: (d0.y + d1.y + d2.y) / 3 };
        ctx.save();
        ctx.beginPath();
        // Subpixel overlap closes rasterisation seams between mesh triangles.
        destination.forEach((point, index) => {
            const length = Math.hypot(point.x - centre.x, point.y - centre.y) || 1;
            const x = point.x + (point.x - centre.x) / length * 0.7;
            const y = point.y + (point.y - centre.y) / length * 0.7;
            if (index === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        });
        ctx.closePath();
        ctx.clip();
        ctx.transform(a, b, c, d, d0.x - a * s0.x - c * s0.y, d0.y - b * s0.x - d * s0.y);
        ctx.drawImage(image, 0, 0);
        ctx.restore();
    }

    function mesh(image, deform, columns = 10, rows = 10) {
        const points = [];
        for (let row = 0; row <= rows; row++) {
            for (let column = 0; column <= columns; column++) {
                const source = { x: image.width * column / columns, y: image.height * row / rows };
                points.push({ source, destination: deform(source) });
            }
        }
        for (let row = 0; row < rows; row++) {
            for (let column = 0; column < columns; column++) {
                const index = row * (columns + 1) + column;
                const quad = [points[index], points[index + 1], points[index + columns + 1], points[index + columns + 2]];
                for (const indices of [[0, 1, 3], [0, 3, 2]]) {
                    triangle(image, indices.map(i => quad[i].source), indices.map(i => quad[i].destination));
                }
            }
        }
    }

    function wing(image, side, phase, tension) {
        const root = side < 0 ? { x: 548, y: 350 } : { x: 112, y: 406 };
        const mount = side < 0 ? { x: -30, y: -48 } : { x: 45, y: -45 };
        mesh(image, point => {
            const dx = (point.x - root.x) * 0.68;
            const dy = (point.y - root.y) * 0.68;
            const span = clamp(Math.abs(point.x - root.x) / 490);
            const localPhase = phase - 0.48 * span + (side < 0 ? 0.07 : 0);
            // Shoulder leads; the membrane and fingertips follow a little later.
            const stroke = Math.sin(localPhase + 0.18 * Math.sin(localPhase));
            const angle = side * (0.10 + (0.49 + tension * 0.07) * stroke);
            const fold = 0.94 - 0.07 * Math.cos(localPhase);
            const x = dx * fold;
            const y = dy * (0.86 + 0.07 * Math.cos(localPhase));
            return {
                x: mount.x + x * Math.cos(angle) - y * Math.sin(angle),
                y: mount.y + x * Math.sin(angle) + y * Math.cos(angle),
            };
        });
    }

    function draw(state, width, height) {
        const { phase, boost = 0, tension = 0 } = state;
        ctx.save();
        ctx.scale(width * 0.84 / 640, height * 0.84 / 640);
        // Both roots sit beneath the stable torso, so there is no exposed hinge.
        wing(images.rigLeftWing, -1, phase, tension);
        wing(images.rigRightWing, 1, phase, tension);
        mesh(images.rigBody, point => {
            const tail = clamp((300 - point.x) / 180) * clamp((point.y - 300) / 220);
            const feet = clamp((point.y - 360) / 140) * clamp((point.x - 260) / 120);
            return {
                x: point.x - 386 + tail * Math.sin(phase - 0.7) * (14 + tension * 9),
                y: point.y - 290 + tail * Math.sin(phase - 1.1) * 10 - feet * boost * 18,
            };
        }, 10, 12);
        ctx.restore();
    }

    return { flightState, caughtState, draw };
};
