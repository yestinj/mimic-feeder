// Continuous offline animation rig. Production consumes baked frames, not this mesh.
window.createHumanoidMotion = function createHumanoidMotion(image, layout, elf) {
    const TAU = Math.PI * 2;
    const clamp = v => Math.max(0, Math.min(1, v));
    const smooth = v => { const t = clamp(v); return t * t * (3 - 2 * t); };
    const poses = {};
    for (const name of ['fall', 'grabbed']) {
        const spec = layout[name];
        if (!spec) continue;
        const [sx, sy, w, h] = spec.cell;
        const source = document.createElement('canvas'); source.width = w; source.height = h;
        source.getContext('2d').drawImage(image, sx, sy, w, h, 0, 0, w, h);
        const points = [], columns = 24, rows = 24;
        for (let j = 0; j <= rows; j++) for (let i = 0; i <= columns; i++) points.push({ x: i * w / columns, y: j * h / rows });
        poses[name] = { spec, source, points, columns, rows };
    }
    function segmentDistance(p, a, b) {
        const dx = b[0] - a[0], dy = b[1] - a[1];
        const t = clamp(((p.x - a[0]) * dx + (p.y - a[1]) * dy) / (dx * dx + dy * dy || 1));
        return Math.hypot(p.x - a[0] - dx * t, p.y - a[1] - dy * t);
    }
    function rotatedDelta(p, anchor, angle) {
        const x = p.x - anchor[0], y = p.y - anchor[1], c = Math.cos(angle), s = Math.sin(angle);
        return { x: x * c - y * s - x, y: x * s + y * c - y };
    }
    function deform(p, ms, name) {
        const spec = poses[name].spec, caught = name === 'grabbed';
        const period = caught ? layout.grabbedMs : layout.fallMs, phase = TAU * ms / period;
        if (spec.offsetAt) {
            const offset = spec.offsetAt(p, phase);
            return {
                x: (p.x - spec.waist[0] + offset.x) * layout.scale,
                y: (p.y - spec.waist[1] + offset.y) * layout.scale,
            };
        }
        const armRange = spec.armRange ?? (elf ? (caught ? 0.25 : 0.22) : (caught ? 0.20 : 0.18));
        const legRange = spec.legRange ?? (elf ? (caught ? 0.18 : 0.15) : (caught ? 0.16 : 0.12));
        const rollRange = spec.rollRange ?? (caught ? 0.055 : 0.04);
        let dx = 0, dy = 0;
        for (let i = 0; i < 2; i++) {
            const [shoulder, elbow, hand] = spec.arms[i];
            const distance = Math.min(segmentDistance(p, shoulder, elbow), segmentDistance(p, elbow, hand));
            const radius = caught ? 40 : 42;
            // Suppress deformation over the face, breastplate and belt centre.
            const outside = smooth((Math.abs(p.x - spec.waist[0]) - (spec.torsoHalfWidth ?? 55)) / 45);
            const influence = Math.exp(-((distance / radius) ** 4)) * outside;
            const angle = Math.sin(phase + i * Math.PI) * armRange;
            const delta = rotatedDelta(p, shoulder, angle);
            dx += delta.x * influence; dy += delta.y * influence;
        }
        for (let i = 0; i < 2; i++) {
            const [hip, knee, ankle] = spec.legs[i];
            const distance = Math.min(segmentDistance(p, hip, knee), segmentDistance(p, knee, ankle));
            const down = smooth((p.y - hip[1]) / (spec.legLength ?? 160));
            const influence = Math.exp(-((distance / 51) ** 4)) * down;
            const angle = Math.sin(phase + Math.PI / 2 + i * Math.PI) * legRange;
            const delta = rotatedDelta(p, hip, angle);
            dx += delta.x * influence; dy += delta.y * influence;
        }
        if (elf) {
            const cloth = smooth((Math.abs(p.x - spec.waist[0]) - 100) / 125) * smooth((p.y - 220) / 180);
            const lag = (p.y - 220) / 400;
            dx += Math.sin(phase - lag) * (caught ? 62 : 50) * cloth;
            dy += Math.cos(phase - lag) * (caught ? 32 : 24) * cloth;
        }
        const x = p.x - spec.waist[0] + dx, y = p.y - spec.waist[1] + dy;
        const roll = Math.sin(phase) * rollRange, c = Math.cos(roll), s = Math.sin(roll);
        return { x: (x * c - y * s) * layout.scale, y: (x * s + y * c) * layout.scale };
    }
    function triangle(ctx, image, source, destination) {
        const [a, b, c] = source, [d, e, f] = destination;
        const ux = b.x - a.x, uy = b.y - a.y, vx = c.x - a.x, vy = c.y - a.y;
        const determinant = ux * vy - uy * vx;
        const dx1 = e.x - d.x, dy1 = e.y - d.y, dx2 = f.x - d.x, dy2 = f.y - d.y;
        const m0 = (dx1 * vy - dx2 * uy) / determinant, m1 = (dy1 * vy - dy2 * uy) / determinant;
        const m2 = (ux * dx2 - vx * dx1) / determinant, m3 = (ux * dy2 - vx * dy1) / determinant;
        const centre = { x: (d.x + e.x + f.x) / 3, y: (d.y + e.y + f.y) / 3 };
        ctx.save(); ctx.beginPath();
        for (let i = 0; i < 3; i++) {
            const p = destination[i], length = Math.hypot(p.x - centre.x, p.y - centre.y) || 1;
            const overlap = layout.meshOverlap ?? 0.08;
            const x = p.x + (p.x - centre.x) / length * overlap, y = p.y + (p.y - centre.y) / length * overlap;
            if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.closePath(); ctx.clip();
        ctx.transform(m0, m1, m2, m3, d.x - m0 * a.x - m2 * a.y, d.y - m1 * a.x - m3 * a.y);
        ctx.drawImage(image, 0, 0); ctx.restore();
    }
    function draw(ctx, x, y, ms, name = 'fall', scale = 1) {
        const pose = poses[name], destinations = pose.points.map(p => deform(p, ms, name));
        ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
        // Overlapping triangles should replace, rather than darken, translucent fabric.
        if (layout.preserveAlpha) ctx.globalCompositeOperation = 'copy';
        for (let row = 0; row < pose.rows; row++) for (let column = 0; column < pose.columns; column++) {
            const i = row * (pose.columns + 1) + column;
            for (const indices of [[i, i + 1, i + pose.columns + 2], [i, i + pose.columns + 2, i + pose.columns + 1]]) {
                triangle(ctx, pose.source, indices.map(j => pose.points[j]), indices.map(j => destinations[j]));
            }
        }
        ctx.restore();
    }
    return { draw, deform, poses, layout };
};
