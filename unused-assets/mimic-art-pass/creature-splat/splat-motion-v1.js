// Standalone art choreography; no production rendering or collision changes.
window.createFloorSplat = function createFloorSplat(images, layout) {
    const clamp = v => Math.max(0, Math.min(1, v));
    const smooth = v => { v = clamp(v); return v * v * (3 - 2 * v); };
    const drops = [
        [-0.1, -142, -205, 8, 7], [0.08, 137, -220, 14, 8],
        [-0.04, -88, -265, 20, 7.5], [0.04, 76, -245, 28, 6.5],
        [-0.16, -115, -155, 36, 5.5], [0.16, 118, -165, 44, 6],
    ];
    function component(ctx, key, x, y, width, heightFactor = 1, alpha = 1, rotation = 0, bottom = false) {
        if (width <= 0 || alpha <= 0) return;
        const m = layout.components[key], factor = width / m.width;
        ctx.save(); ctx.translate(x, y); ctx.rotate(rotation); ctx.scale(1, heightFactor); ctx.globalAlpha *= alpha;
        ctx.drawImage(images[key], -m.centre[0] * factor, -(bottom ? m.bounds[3] : m.centre[1]) * factor, m.size[0] * factor, m.size[1] * factor);
        ctx.restore();
    }
    function stateAt(age, bodyWidth = layout.bodySize[0]) {
        return { age, visible: age >= 0 && age < layout.durationMs, width: bodyWidth * 1.5, durationMs: layout.durationMs,
            splashVisible: age >= 0 && age < 270, stainAlpha: smooth(age / 55) * (1 - smooth((age - 360) / 440)) };
    }
    function dropletState(age, index, width) {
        const [origin, vx, vy, delay, size] = drops[index], t = (age - delay) / 1000, gravity = 1450;
        const flight = -2 * vy / gravity, factor = width / (layout.bodySize[0] * 1.5);
        return { t, flight, x: (origin * 128.671875 + vx * Math.min(Math.max(t, 0), flight)) * factor,
            y: (vy * t + 0.5 * gravity * t * t) * factor, vx, vy: vy + gravity * t, width: size * factor,
            airborne: t >= 0 && t < flight, landingAge: (t - flight) * 1000 };
    }
    function draw(ctx, x, y, age, bodyWidth = layout.bodySize[0], scale = 1) {
        const s = stateAt(age, bodyWidth); if (!s.visible) return s;
        ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
        const spread = 1 - Math.exp(-Math.max(0, age) / 30);
        component(ctx, 'stain', 0, -1, s.width * (0.48 + 0.3 * spread), 0.52, s.stainAlpha * 0.94);
        if (s.splashVisible) {
            const rise = 1 - Math.exp(-age / 16), settle = smooth((age - 65) / 190);
            component(ctx, 'splash', 0, 0, s.width * (0.22 + 0.78 * spread), (0.25 + 0.75 * rise) * (1 - 0.84 * settle),
                clamp(age / 12) * (1 - smooth((age - 115) / 155)), 0, true);
        }
        for (let i = 0; i < drops.length; i++) {
            const d = dropletState(age, i, s.width);
            if (d.airborne) {
                const rotation = Math.atan2(d.vx, -d.vy);
                component(ctx, 'drop', d.x, d.y - d.width * 0.55, d.width, 0.9, clamp(d.t * 1000 / 12), rotation);
            } else if (d.landingAge >= 0 && d.landingAge < 115) {
                const t = d.landingAge / 115;
                component(ctx, 'landing', d.x, 0, d.width * (1.5 + 0.9 * smooth(t)), 1 - 0.75 * t, 1 - smooth(t), 0, true);
            }
        }
        ctx.restore(); return s;
    }
    return { draw, stateAt, dropletState };
};
