// Standalone illustrated-sprite animation. Facet lighting stays inside the gem.
window.createDiamondArt = function createDiamondArt(image, layout) {
    const lit = document.createElement('canvas'); lit.width = image.width; lit.height = image.height;
    const ctx = lit.getContext('2d');
    let cachedMs = null;
    const definitions = [
        { points: [[398,246],[850,246],[947,329],[813,425],[417,425],[288,329]], direction: -1.1, strength: 0.08 },
        { points: [[279,337],[415,434],[332,600],[83,520]], direction: -2.2, strength: 0.16 },
        { points: [[423,438],[808,438],[883,602],[345,603]], direction: -0.4, strength: 0.08 },
        { points: [[950,337],[1152,520],[897,600],[818,434]], direction: 0.9, strength: 0.18 },
        { points: [[83,534],[329,612],[186,641]], direction: -2.7, strength: 0.14 },
        { points: [[194,651],[332,623],[602,1063]], direction: -2.0, strength: 0.26 },
        { points: [[350,622],[872,622],[606,1062]], direction: -0.5, strength: 0.12 },
        { points: [[892,624],[1044,649],[622,1064]], direction: 0.8, strength: 0.26 },
        { points: [[903,612],[1152,534],[1053,641]], direction: 1.4, strength: 0.15 },
    ];
    const facets = definitions.map(definition => {
        const path = new Path2D();
        definition.points.forEach(([x,y],i) => i ? path.lineTo(x,y) : path.moveTo(x,y)); path.closePath();
        return { ...definition, path };
    });

    function stateAt(ms) {
        const phase = ms / 4000 * Math.PI * 2;
        return { angle: Math.sin(phase) * 9 * Math.PI / 180, facetLights: facets.map(facet => Math.cos(phase - facet.direction)) };
    }

    function spriteAt(ms) {
        if (cachedMs === ms) return lit;
        cachedMs = ms;
        const state = stateAt(ms);
        ctx.clearRect(0, 0, lit.width, lit.height); ctx.drawImage(image, 0, 0);
        ctx.save(); ctx.globalCompositeOperation = 'source-atop';
        facets.forEach((facet, i) => {
            const light = state.facetLights[i];
            ctx.fillStyle = light >= 0 ? '#f7fdff' : '#457594';
            ctx.globalAlpha = Math.abs(light) * facet.strength * (light < 0 ? 0.42 : 1);
            ctx.fill(facet.path);
        });
        ctx.restore();
        return lit;
    }

    function draw(target, x, y, ms, envelope = 84) {
        const state = stateAt(ms), factor = layout.artFactor * envelope / 84;
        target.save(); target.translate(x, y); target.rotate(state.angle); target.scale(factor, factor);
        target.drawImage(spriteAt(ms), -layout.centre[0], -layout.centre[1]); target.restore();
        return state;
    }
    return { draw, stateAt };
};
