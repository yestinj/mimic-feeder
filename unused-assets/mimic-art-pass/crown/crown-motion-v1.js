// Standalone painted-sprite motion. This code is not imported by the game.
window.createCrownArt = function createCrownArt(image, layout) {
    const shine = document.createElement('canvas'); shine.width = image.width; shine.height = image.height;
    const ctx = shine.getContext('2d');
    let cachedMs = null;
    const goldBand = new Path2D(); goldBand.rect(0, 690, 1254, 340);
    goldBand.ellipse(625, 806, 138, 178, 0, 0, Math.PI * 2);

    function stateAt(ms) {
        const localMs = ((ms % 3200) + 3200) % 3200;
        const glintProgress = (localMs - 2100) / 400;
        return { angle: Math.sin(ms / 3200 * Math.PI * 2) * 12 * Math.PI / 180, glintProgress, glintVisible: glintProgress > 0 && glintProgress < 1 };
    }

    function spriteAt(ms) {
        const state = stateAt(ms);
        if (!state.glintVisible) return image;
        if (cachedMs === ms) return shine;
        cachedMs = ms;
        ctx.clearRect(0, 0, shine.width, shine.height); ctx.drawImage(image, 0, 0);
        ctx.save(); ctx.clip(goldBand, 'evenodd'); ctx.globalCompositeOperation = 'source-atop';
        const x = 150 + 950 * state.glintProgress;
        const light = ctx.createLinearGradient(x - 65, 0, x + 65, 0);
        light.addColorStop(0, 'rgba(255,249,211,0)'); light.addColorStop(0.4, 'rgba(255,249,211,.12)');
        light.addColorStop(0.5, 'rgba(255,255,240,.72)'); light.addColorStop(0.6, 'rgba(255,249,211,.12)'); light.addColorStop(1, 'rgba(255,249,211,0)');
        ctx.fillStyle = light; ctx.globalAlpha = Math.sin(Math.PI * state.glintProgress);
        ctx.fillRect(x - 65, 690, 130, 340); ctx.restore();
        return shine;
    }

    function draw(target, x, y, ms, envelope = 90) {
        const state = stateAt(ms), factor = layout.artFactor * envelope / 90;
        target.save(); target.translate(x, y); target.rotate(state.angle); target.scale(factor, factor);
        target.drawImage(spriteAt(ms), -layout.centre[0], -layout.centre[1]); target.restore();
        return state;
    }
    return { draw, stateAt };
};
