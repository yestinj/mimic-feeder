// The glow is painted into the lid. Only contact starts the burst.
window.createKegArt = function createKegArt(images) {
    const centre = [622.5, 643.5];
    const artScale = 88 / 615;
    const fragmentScale = artScale * 0.765;
    const periodMs = 1200;
    const fragmentLifeMs = 390;
    const clamp = value => Math.max(0, Math.min(1, value));
    // The left and right halves of the lid follow the painted split.
    const fragments = [
        { origin: [510, 434], path: [[300, 280], [557, 280], [556, 356], [606, 433], [709, 531], [300, 531]], velocity: [-110, -205], spin: -2.8 },
        { origin: [725, 407], path: [[557, 280], [949, 280], [949, 531], [709, 531], [606, 433], [556, 356]], velocity: [96, -261], spin: 3.5 },
        { origin: [421, 714], path: [[300, 531], [509, 531], [498, 664], [550, 742], [481, 1002], [300, 1002]], velocity: [-190, -52], spin: -4 },
        { origin: [624, 781], path: [[509, 531], [741, 531], [694, 676], [747, 759], [701, 1002], [481, 1002], [550, 742], [498, 664]], velocity: [-27, 48], spin: 2.1 },
        { origin: [810, 746], path: [[741, 531], [949, 531], [949, 1002], [701, 1002], [747, 759], [694, 676]], velocity: [182, -30], spin: 4.3 },
    ];
    const smoke = [
        { offset: -22, delay: 26, angle: -0.34 },
        { offset: 2, delay: 47, angle: 0.31 },
        { offset: 24, delay: 69, angle: -0.57 },
    ];

    function draw(ctx, x, y, ms) {
        const angle = Math.sin(ms * 2 * Math.PI / periodMs) * 7 * Math.PI / 180;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle);
        ctx.scale(artScale, artScale);
        ctx.drawImage(images.keg, -centre[0], -centre[1]);
        ctx.restore();
    }

    function drawComponent(ctx, image, sourceWidth, x, y, width, alpha, angle = 0) {
        const scale = width / sourceWidth;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle);
        ctx.globalAlpha *= alpha;
        ctx.drawImage(image, -image.width * scale / 2, -image.height * scale / 2,
            image.width * scale, image.height * scale);
        ctx.restore();
    }

    function drawFragment(ctx, fragment, age) {
        const seconds = age / 1000;
        const travel = (1 - Math.exp(-4 * seconds)) / 4;
        const [ox, oy] = fragment.origin;
        const [vx, vy] = fragment.velocity;
        ctx.save();
        ctx.translate((ox - centre[0]) * fragmentScale + vx * travel,
            (oy - centre[1]) * fragmentScale + vy * travel + 275 * seconds * seconds);
        ctx.rotate(fragment.spin * seconds);
        ctx.scale(fragmentScale, fragmentScale);
        ctx.globalAlpha *= 1 - clamp((age - 155) / (fragmentLifeMs - 155));
        ctx.beginPath();
        fragment.path.forEach(([x, y], index) => {
            if (index === 0) ctx.moveTo(x - ox, y - oy);
            else ctx.lineTo(x - ox, y - oy);
        });
        ctx.closePath();
        ctx.clip();
        ctx.drawImage(images.keg, -ox, -oy);
        ctx.restore();
    }

    function drawExplosion(ctx, x, y, age) {
        if (age < 0 || age >= 600) return;
        ctx.save();
        ctx.translate(x, y);
        for (const layer of smoke) {
            const progress = (age - layer.delay) / 480;
            if (progress <= 0 || progress >= 1) continue;
            const spread = 1 - (1 - progress) ** 2;
            drawComponent(ctx, images.smoke, 486, layer.offset * spread, -7 - 32 * progress,
                44 + 44 * spread, 0.69 * clamp(progress / 0.15) * (1 - progress) ** 1.2, layer.angle);
        }
        if (age < fragmentLifeMs) {
            for (const fragment of fragments) drawFragment(ctx, fragment, age);
        }
        if (age < 140) {
            const expansion = 1 - Math.exp(-age / 22);
            const alpha = 1 - clamp((age - 24) / 116);
            drawComponent(ctx, images.flash, 468, 0, -5, 61 + 78 * expansion, alpha ** 1.3, -0.12);
        }
        ctx.restore();
    }

    return { draw, drawExplosion };
};
