// Standalone art proof. One complete illustration preserves the cat's anatomy.
window.createCompactCatRig = function createCompactCatRig(ctx, image) {
    const anchor = { x: 785, y: 575 };
    const scale = 84 / 1326;
    const contactBottom = 30.5859375;
    const sourceFloor = 960;
    const feet = [{ x: 449, y: 957 }, { x: 650, y: 929 }, { x: 990, y: 959 }, { x: 1100, y: 936 }];
    const clamp = value => Math.max(0, Math.min(1, value));
    const smooth = value => {
        const t = clamp(value);
        return t * t * (3 - 2 * t);
    };

    function triangle(source, destination, overlap) {
        const [s0, s1, s2] = source;
        const [d0, d1, d2] = destination;
        const ux = s1.x - s0.x, uy = s1.y - s0.y;
        const vx = s2.x - s0.x, vy = s2.y - s0.y;
        const determinant = ux * vy - uy * vx;
        const dx1 = d1.x - d0.x, dy1 = d1.y - d0.y;
        const dx2 = d2.x - d0.x, dy2 = d2.y - d0.y;
        const a = (dx1 * vy - dx2 * uy) / determinant;
        const b = (dy1 * vy - dy2 * uy) / determinant;
        const c = (ux * dx2 - vx * dx1) / determinant;
        const d = (ux * dy2 - vx * dy1) / determinant;
        const centre = { x: (d0.x + d1.x + d2.x) / 3, y: (d0.y + d1.y + d2.y) / 3 };
        ctx.save();
        ctx.beginPath();
        destination.forEach((point, index) => {
            const length = Math.hypot(point.x - centre.x, point.y - centre.y) || 1;
            const x = point.x + (point.x - centre.x) / length * overlap;
            const y = point.y + (point.y - centre.y) / length * overlap;
            if (index === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        });
        ctx.closePath();
        ctx.clip();
        ctx.transform(a, b, c, d, d0.x - a * s0.x - c * s0.y, d0.y - b * s0.x - d * s0.y);
        ctx.drawImage(image, 0, 0);
        ctx.restore();
    }

    function deform(point, state) {
        // Paws stay rigid and planted; the connected body absorbs the landing.
        const paw = smooth((point.y - 800) / 110);
        const leg = clamp((point.y - 720) / 240);
        const bend = Math.sin(leg * Math.PI);
        const tail = smooth((470 - point.x) / 300) * smooth((680 - point.y) / 350);
        const tailWave = Math.sin(state.phase - tail * 1.1) * state.tailAmplitude * tail;
        const flank = smooth((point.x - 380) / 200) * smooth((1170 - point.x) / 180)
            * smooth((point.y - 270) / 180) * (1 - paw);
        const breath = state.breath * flank;
        const ear = smooth((250 - point.y) / 130) * smooth((point.x - 1010) / 90);
        const earSide = point.x < 1230 ? -1 : 1;
        return {
            x: point.x - anchor.x + tailWave * 0.65
                + state.airborne * 9 * bend * (point.x < 780 ? -1 : 1)
                + ear * earSide * state.ear,
            y: point.y - anchor.y + state.compression * (1 - paw)
                - breath - state.airborne * 8 * bend + tailWave * 0.35,
        };
    }

    function stateAt(ms, phase) {
        const period = phase === 'fall' ? 1500 : 3000;
        const angle = ms / period * Math.PI * 2;
        const u = clamp(ms / 400);
        return {
            phase: angle,
            airborne: phase === 'fall' ? 1 : 0,
            compression: phase === 'land' ? 70 * Math.sin(Math.PI * u) * (1 - u) : 0,
            tailAmplitude: phase === 'fall' ? 18 : 26,
            breath: phase === 'wait' ? 5 * Math.sin(angle) : 0,
            ear: phase === 'wait' ? 3 * (1 - Math.cos(angle)) : 0,
        };
    }

    function draw(state, scale) {
        const columns = 22, rows = 14;
        const points = [];
        ctx.save();
        ctx.scale(scale, scale);
        // Clip edges need a real output-pixel overlap, not a source-pixel
        // overlap that vanishes when the large illustration is scaled down.
        const transform = ctx.getTransform();
        const overlap = 1 / Math.hypot(transform.a, transform.b);
        for (let row = 0; row <= rows; row++) {
            for (let column = 0; column <= columns; column++) {
                const source = { x: image.width * column / columns, y: image.height * row / rows };
                points.push({ source, destination: deform(source, state) });
            }
        }
        for (let row = 0; row < rows; row++) {
            for (let column = 0; column < columns; column++) {
                const index = row * (columns + 1) + column;
                const quad = [points[index], points[index + 1], points[index + columns + 1], points[index + columns + 2]];
                for (const indices of [[0, 1, 3], [0, 3, 2]]) triangle(indices.map(i => quad[i].source), indices.map(i => quad[i].destination), overlap);
            }
        }
        ctx.restore();
    }

    /** Draw at the existing sprite anchor, with painted paws at the contact bottom. */
    function drawPhase(ms, phase) {
        ctx.save();
        ctx.translate(0, contactBottom - (sourceFloor - anchor.y) * scale);
        draw(stateAt(ms, phase), scale);
        ctx.restore();
    }

    return { draw, drawPhase, stateAt, deform, anchor, feet, scale, contactBottom, sourceFloor };
};
