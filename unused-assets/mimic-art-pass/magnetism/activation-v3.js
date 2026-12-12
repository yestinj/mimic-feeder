// Standalone, continuous Canvas VFX. No changes to object motion or game rules.
window.createMagneticActivation = function createMagneticActivation(ctx, origin, chestWidth, castAt) {
    const clamp = value => Math.max(0, Math.min(1, value));
    const strands = [
        { angle: -2.7, span: 1.5, turn: 0.68, radius: 1.17, delay: 0, life: 540, width: 8, front: false },
        { angle: -0.28, span: 1.2, turn: 0.85, radius: 1.06, delay: 22, life: 570, width: 6.5, front: false },
        { angle: -1.42, span: 0.8, turn: 0.56, radius: 1.02, delay: 60, life: 490, width: 4.5, front: false },
        { angle: 0.5, span: 1.55, turn: 0.8, radius: 1.13, delay: 12, life: 610, width: 7.5, front: true },
        { angle: 2.42, span: 1.0, turn: 0.72, radius: 1.0, delay: 75, life: 535, width: 5, front: true },
    ];

    function ribbon(strand, age) {
        const t = (age - strand.delay) / strand.life;
        if (t <= 0 || t >= 1) return null;
        const approach = 1 - (1 - t) ** 2;
        const radius = chestWidth * strand.radius * (1 - approach * 0.65);
        const head = strand.angle + strand.turn * approach;
        const opacity = clamp(t / 0.09) * (1 - Math.pow(t, 2.5));
        const points = [];
        for (let i = 0; i <= 48; i++) {
            const q = i / 48;
            const angle = head - strand.span * (1 - q) * (1 - t * 0.3);
            const r = radius + (1 - q) * chestWidth * 0.12;
            const flutter = Math.sin(q * Math.PI * 2 + t * 5 + strand.angle) * Math.sin(q * Math.PI) * 4;
            points.push({
                x: origin.x + Math.cos(angle) * r,
                y: origin.y + Math.sin(angle) * r * 0.43 + flutter - 10 * Math.sin(q * Math.PI),
                width: strand.width * Math.pow(Math.sin(q * Math.PI), 0.8) * (1 - t * 0.5),
            });
        }
        const left = [], right = [];
        points.forEach((point, index) => {
            const a = points[Math.max(0, index - 1)], b = points[Math.min(points.length - 1, index + 1)];
            const length = Math.hypot(b.x - a.x, b.y - a.y) || 1;
            const nx = -(b.y - a.y) / length, ny = (b.x - a.x) / length;
            left.push({ x: point.x + nx * point.width / 2, y: point.y + ny * point.width / 2 });
            right.push({ x: point.x - nx * point.width / 2, y: point.y - ny * point.width / 2 });
        });
        return { points, outline: [...left, ...right.reverse()], opacity };
    }

    function drawRibbon(shape) {
        const { points, outline, opacity } = shape;
        const tail = points[0], head = points[points.length - 1];
        const colour = ctx.createLinearGradient(tail.x, tail.y, head.x, head.y);
        colour.addColorStop(0, 'rgba(95,167,216,0)');
        colour.addColorStop(0.3, 'rgba(133,204,241,.6)');
        colour.addColorStop(0.68, 'rgba(210,241,255,.96)');
        colour.addColorStop(1, 'rgba(250,253,255,0)');
        ctx.save();
        ctx.beginPath();
        outline.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
        ctx.closePath();
        ctx.fillStyle = colour;
        ctx.globalAlpha = opacity * 0.55;
        ctx.filter = 'blur(7px)';
        ctx.fill();
        ctx.filter = 'none';
        ctx.globalAlpha = opacity;
        ctx.fill();
        // A narrow broken highlight gives the ribbon a lit edge rather than a wire outline.
        ctx.beginPath();
        points.slice(20, 42).forEach((p, i) => i ? ctx.lineTo(p.x, p.y - p.width * 0.22) : ctx.moveTo(p.x, p.y - p.width * 0.22));
        ctx.strokeStyle = '#effbff'; ctx.lineWidth = 0.85; ctx.globalAlpha = opacity * 0.75;
        ctx.stroke();
        ctx.restore();
    }

    function drawDust(age, front) {
        for (let i = front ? 1 : 0; i < 12; i += 2) {
            const t = (age - 20 - i * 8) / (450 + i * 9);
            if (t <= 0 || t >= 1) continue;
            const angle = i * 2.39996 + t * 0.6;
            const radius = chestWidth * (0.9 + (i % 3) * 0.12) * (1 - t * 0.65);
            const x = origin.x + Math.cos(angle) * radius;
            const y = origin.y + Math.sin(angle) * radius * 0.43;
            ctx.save(); ctx.globalAlpha = Math.sin(t * Math.PI) * 0.7;
            ctx.strokeStyle = '#d7f2ff'; ctx.lineWidth = 1.5; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(angle - 0.4) * 4, y + Math.sin(angle - 0.4) * 2); ctx.stroke();
            ctx.restore();
        }
    }

    function draw(ms, front) {
        const age = ms - castAt;
        if (age < 0 || age >= 650) return;
        ctx.save();
        ctx.beginPath(); ctx.rect(0, 0, 1920, 1056); ctx.clip();
        for (const strand of strands) {
            if (strand.front !== front) continue;
            const shape = ribbon(strand, age);
            if (shape) drawRibbon(shape);
        }
        drawDust(age, front);
        ctx.restore();
    }
    return { draw, durationMs: 650 };
};
