// Approved brighter-v3 Shadow Bolt render routines, unchanged; no target choreography.
window.createBossHitSpell=function(ctx,images){
    const clamp=value=>Math.max(0,Math.min(1,value)),scale=1080/768,coreLength=70.3125;
    const core={x:616,y:617,length:1044},trail={x:284,y:63,length:529},impact={x:302,y:300,width:429};
    function sprite(image, x, y, sourceX, sourceY, factor) {
        ctx.drawImage(image, x - sourceX * factor, y - sourceY * factor, image.width * factor, image.height * factor);
    }

    function triangle(image, source, destination) {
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
            const x = point.x + (point.x - centre.x) / length;
            const y = point.y + (point.y - centre.y) / length;
            if (index === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        });
        ctx.closePath();
        ctx.clip();
        ctx.transform(a, b, c, d, d0.x - a * s0.x - c * s0.y, d0.y - b * s0.x - d * s0.y);
        ctx.drawImage(image, 0, 0);
        ctx.restore();
    }

    function drawTrail(x, y, age, length) {
        const columns = 4, rows = 12;
        const points = [];
        const factor = length / trail.length;
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(factor, factor);
        for (let row = 0; row <= rows; row++) {
            for (let column = 0; column <= columns; column++) {
                const source = { x: images.trail.width * column / columns, y: images.trail.height * row / rows };
                const along = clamp((source.y - trail.y) / trail.length);
                const wave = Math.sin(age / 95 - along * 5) * 32 * along * along;
                points.push({ source, destination: { x: source.x - trail.x + wave, y: source.y - trail.y } });
            }
        }
        for (let row = 0; row < rows; row++) {
            for (let column = 0; column < columns; column++) {
                const index = row * (columns + 1) + column;
                const quad = [points[index], points[index + 1], points[index + columns + 1], points[index + columns + 2]];
                for (const indices of [[0, 1, 3], [0, 3, 2]]) triangle(images.trail, indices.map(i => quad[i].source), indices.map(i => quad[i].destination));
            }
        }
        ctx.restore();
    }

    function drawBolt(x, y, age, length = coreLength, trailLength = 35 * scale) {
        drawTrail(x, y + length * 0.32, age, trailLength);
        ctx.save();
        ctx.globalAlpha *= 0.97 + 0.03 * Math.cos(age / 80);
        sprite(images.core, x, y, core.x, core.y, length / core.length);
        ctx.restore();
    }

    function drawCast(x, y, age, width = 70) {
        if (age < 0 || age >= 95) return;
        const t = age / 95;
        ctx.save();
        ctx.globalAlpha *= Math.pow(1 - t, 1.5);
        const size = width * (0.8 + 0.2 * Math.sin(t * Math.PI));
        sprite(images.cast, x, y, 322, 438, size / 430);
        ctx.restore();
    }

    function drawImpact(x, y, age, maxWidth = 130 * scale) {
        if (age < 0 || age >= 500) return;
        const t = age / 500;
        const snap = clamp(t / 0.25);
        ctx.save();
        ctx.globalAlpha *= Math.pow(1 - clamp(t / 0.64), 1.4);
        const width = maxWidth * (0.72 + 0.28 * Math.sin(snap * Math.PI / 2));
        sprite(images.impact, x, y, impact.x, impact.y, width / impact.width);
        ctx.restore();
        // A few fragments reuse the same core silhouette and stay inside the burst.
        const fragment = clamp((age - 24) / 450);
        if (age < 24) return;
        for (const [index, angle] of [-2.7, -1.3, -0.2, 1.4].entries()) {
            const distance = maxWidth * (0.04 + 0.28 * fragment);
            ctx.save();
            ctx.translate(x + Math.cos(angle) * distance, y + Math.sin(angle) * distance);
            ctx.rotate(angle + Math.PI / 2 + fragment * (index % 2 ? 0.7 : -0.7));
            ctx.globalAlpha *= 0.7 * Math.pow(1 - fragment, 1.6);
            sprite(images.core, 0, 0, core.x, core.y, maxWidth * 0.075 * (1 - 0.4 * fragment) / core.length);
            ctx.restore();
        }
    }

    return {drawBolt,drawCast,drawImpact};
};
