// Standalone art renderer. The glass is rigid; liquid moves inside a clipped cavity.
window.createPotionArt = function createPotionArt(images, layout) {
    const interior = new Path2D();
    interior.moveTo(344, 328); interior.lineTo(544, 328);
    interior.bezierCurveTo(544, 355, 563, 371, 610, 397);
    interior.bezierCurveTo(687, 442, 728, 506, 732, 602);
    interior.bezierCurveTo(738, 675, 695, 740, 639, 781);
    interior.bezierCurveTo(512, 794, 365, 794, 248, 781);
    interior.bezierCurveTo(184, 744, 145, 679, 148, 604);
    interior.bezierCurveTo(149, 512, 199, 438, 276, 397);
    interior.bezierCurveTo(325, 373, 344, 355, 344, 328);
    interior.closePath();

    function stateAt(ms) {
        const phase = ms / 2400 * Math.PI * 2;
        const angle = Math.sin(phase) * 8 * Math.PI / 180;
        // Counter-rotation keeps the surface near world level, with a smaller delayed slosh.
        const slope = -Math.tan(angle) + 0.045 * Math.sin(phase - 0.7);
        return { angle, slope, wave: 11 * Math.sin(phase - 0.9), phase, liquidBaseY: 510 };
    }

    function surface(x, state) {
        const along = (x - 140) / 605;
        return state.liquidBaseY + state.slope * (x - 443) + state.wave * Math.sin(along * Math.PI * 2 + state.phase);
    }

    function draw(ctx, x, y, ms, envelope = 96) {
        const state = stateAt(ms), factor = layout.artFactor * envelope / 96;
        ctx.save(); ctx.translate(x, y); ctx.rotate(state.angle); ctx.scale(factor, factor); ctx.translate(-layout.centre[0], -layout.centre[1]);
        ctx.drawImage(images.glass, 0, 0, 887, 887);
        ctx.save(); ctx.clip(interior);
        ctx.save();
        ctx.beginPath();
        for (let i = 0; i <= 80; i++) {
            const px = 135 + i / 80 * 615, py = surface(px, state);
            if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.lineTo(750, 850); ctx.lineTo(135, 850); ctx.closePath(); ctx.clip();
        const body = ctx.createLinearGradient(0, 480, 0, 800);
        body.addColorStop(0, '#ed1831'); body.addColorStop(0.45, '#bd102b'); body.addColorStop(1, '#650d22');
        ctx.fillStyle = body; ctx.fillRect(130, 400, 630, 450);
        // Reuse the generated painted liquid as a surface texture, independent of the glass.
        ctx.globalAlpha = 0.72;
        ctx.drawImage(images.filled, 300, 550, 280, 180, 135 + Math.sin(state.phase - 0.8) * 4, 420, 620, 410);
        ctx.globalAlpha = 1;
        const shade = ctx.createRadialGradient(430, 600, 120, 445, 620, 325);
        shade.addColorStop(0, 'rgba(55,0,16,0)'); shade.addColorStop(1, 'rgba(55,0,16,.62)');
        ctx.fillStyle = shade; ctx.fillRect(130, 400, 630, 450);
        ctx.restore();
        // A shallow curved top surface follows the same independently moving level.
        ctx.beginPath();
        for (let i = 0; i <= 80; i++) {
            const q = i / 80, px = 145 + q * 590;
            const py = surface(px, state) - 27 * Math.sin(q * Math.PI);
            if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        for (let i = 80; i >= 0; i--) {
            const q = i / 80, px = 145 + q * 590;
            ctx.lineTo(px, surface(px, state) + 9 * Math.sin(q * Math.PI));
        }
        ctx.closePath();
        const meniscus = ctx.createLinearGradient(0, 472, 0, 540);
        meniscus.addColorStop(0, '#c31430'); meniscus.addColorStop(1, '#f3424a');
        ctx.fillStyle = meniscus; ctx.fill();
        ctx.beginPath();
        for (let i = 0; i <= 80; i++) {
            const q = i / 80, px = 145 + q * 590, py = surface(px, state) + 9 * Math.sin(q * Math.PI);
            if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.strokeStyle = 'rgba(255,160,153,.85)'; ctx.lineWidth = 3.2; ctx.stroke();
        // Painted glass reflections overlay the fluid without changing the bottle silhouette.
        ctx.globalAlpha = 0.68; ctx.drawImage(images.glass, 0, 0, 887, 887); ctx.globalAlpha = 1;
        ctx.restore();
        ctx.restore();
        return state;
    }
    return { draw, stateAt, surface };
};
