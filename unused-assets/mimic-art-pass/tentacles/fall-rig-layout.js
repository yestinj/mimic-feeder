// Rig an approved pose for each creature. Coordinates are on the padded source
// frame. The waist stays registered as the shoulders and boots move around it.
function fallEase(value) {
    const t = Math.max(0, Math.min(1, value));
    return t * t * (3 - 2 * t);
}

window.soloFallRigs = {
    goblin: {
        scale: 85.78125 / 444,
        fallMs: 1200,
        meshOverlap: 0.65,
        fall: {
            cell: [0, 0, 576, 576],
            waist: [288, 310],
            arms: [
                [[170, 224], [117, 274], [75, 341]],
                [[295, 220], [350, 186], [402, 136]],
            ],
            legs: [
                [[233, 349], [211, 412], [266, 486]],
                [[319, 350], [360, 282], [358, 412]],
            ],
            torsoHalfWidth: 45,
            armRange: 0.32,
            legRange: 0.23,
            legLength: 105,
            rollRange: 0.065,
        },
    },
    dwarf: {
        scale: 92.8125 / 458,
        fallMs: 1600,
        meshOverlap: 0.65,
        fall: {
            cell: [0, 0, 576, 576],
            waist: [288, 310],
            arms: [
                [[183, 220], [157, 258], [125, 214]],
                [[376, 215], [424, 239], [473, 202]],
            ],
            legs: [
                [[227, 338], [226, 413], [236, 476]],
                [[336, 341], [385, 352], [456, 391]],
            ],
            torsoHalfWidth: 63,
            armRange: 0.3,
            legRange: 0.17,
            legLength: 68,
            rollRange: 0.045,
        },
    },
    wraith: {
        scale: 110.25 / 456,
        fallMs: 1800,
        meshOverlap: 0.65,
        preserveAlpha: true,
        fall: {
            cell: [0, 0, 576, 576],
            waist: [296, 280],
            offsetAt(point, phase) {
                // Hold the hood in place and let each fold lag behind the cloth above it.
                const across = point.x - 296;
                const hem = fallEase((point.y - 267) / 221);
                const sleeve = fallEase((Math.abs(across) - 65) / 118) * fallEase((point.y - 227) / 95) * (1 - hem);
                const wave = phase - hem * 1.55 + across / 220;
                return {
                    x: hem * 33 * Math.sin(wave),
                    y: hem * 14 * Math.cos(wave) + sleeve * 14 * Math.sin(phase - across / 125),
                };
            },
        },
    },
};
