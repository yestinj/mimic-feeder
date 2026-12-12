const canvas = document.querySelector('#motion'), ctx = canvas.getContext('2d');
const ids = ['human-male', 'human-female', 'elf-male', 'elf-female'];
const L = window.humanoidMotionLayout, rigs = {}, baked = {};
const background = new Image();
let mode = 'fall', paused = false, clock = 0, previous = null, zoom = 1;
window.humanoidRigs = rigs;
function text(value, x, y, size, colour = '#ecdfc9', align = 'left') {
    ctx.font = `${size}px system-ui,sans-serif`; ctx.fillStyle = colour; ctx.textAlign = align; ctx.fillText(value, x, y);
}
function drawFrame(id, x, y, scale, ms, pose) {
    const entry = baked[id][pose], index = Math.floor(((ms % entry.period) + entry.period) % entry.period * 30 / 1000) % entry.frames.length;
    const f = scale / 2 * (id.startsWith('human') ? 1.23 : 1.05);
    ctx.drawImage(entry.frames[index], x - 160 * f, y - 152 * f, 320 * f, 320 * f);
}
function draw(ms) {
    clock = ms;
    ctx.fillStyle = '#211d18'; ctx.fillRect(0, 0, 1280, 800);
    text('HUMANS & ELVES · ' + (mode === 'fall' ? 'FALLING' : 'GRABBED'), 30, 43, 29, '#f3dfb6');
    text(mode === 'fall' ? 'Calmer balancing · continuous complete loops' : 'Hands at the waist · contained struggle', 30, 76, 19, '#c9bba3');
    ids.forEach((id, i) => {
        const x = 160 + 320 * i;
        drawFrame(id, x, 260, 2.75, ms + i * 170, mode);
        text(id.split('-').map(s => s[0].toUpperCase() + s.slice(1)).join(' '), x, 480, 20, '#ecdfc9', 'center');
    });
    ctx.save(); ctx.beginPath(); ctx.rect(0, 515, 1280, 245); ctx.clip();
    const f = Math.max(1280 / background.width, 720 / background.height);
    ctx.drawImage(background, (1280 - background.width * f) / 2, 515 + 720 - background.height * f - 400, background.width * f, background.height * f);
    ctx.fillStyle = '#17130f33'; ctx.fillRect(0, 515, 1280, 245); ctx.restore();
    text('Small-size check · ' + (zoom === 1 ? '1280px-wide game' : '2× detail'), 30, 552, 21, '#f3dfb6');
    ids.forEach((id, i) => drawFrame(id, 160 + 320 * i, 650, 2 / 3 * zoom, ms + i * 170, mode));
    text('Armour and warm colours for humans · silver hair and green cloaks for elves', 30, 788, 18, '#c9bba3');
    window.motionPreviewState = { mode, ms, zoom };
}
window.drawHumanoidProof = draw;
for (const pose of ['fall', 'grabbed']) document.querySelector('#' + pose).onclick = () => {
    mode = pose;
    for (const key of ['fall', 'grabbed']) document.querySelector('#' + key).setAttribute('aria-pressed', String(key === mode));
    draw(clock);
};
document.querySelector('#pause').onclick = event => { paused = !paused; event.currentTarget.textContent = paused ? 'Play' : 'Pause'; };
document.querySelector('#scale').onclick = event => { zoom = zoom === 1 ? 2 : 1; event.currentTarget.setAttribute('aria-pressed', String(zoom === 2)); draw(clock); };
Promise.all([
    ...ids.map(id => new Promise((resolve, reject) => {
        const image = new Image(); image.onload = () => { rigs[id] = window.createHumanoidMotion(image, L[id], id.startsWith('elf')); resolve(); };
        image.onerror = reject; image.src = L[id].file;
    })),
    new Promise((resolve, reject) => { background.onload = resolve; background.onerror = reject; background.src = '../../../public/assets/backgrounds/upper-dungeon.webp'; }),
]).then(async () => {
    if (new URLSearchParams(location.search).has('export')) { window.previewReady = true; return; }
    // Bake once so the review itself does not run four dense meshes per frame.
    for (const id of ids) {
        baked[id] = {};
        for (const pose of ['fall', 'grabbed']) {
            const period = pose === 'fall' ? L[id].fallMs : L[id].grabbedMs, frames = [];
            for (let i = 0; i < Math.round(period * 30 / 1000); i++) {
                const frame = document.createElement('canvas'); frame.width = frame.height = 320;
                const c = frame.getContext('2d'); c.scale(2, 2);
                rigs[id].draw(c, 80, 76, i * 1000 / 30, pose); frames.push(frame);
            }
            baked[id][pose] = { period, frames };
        }
        await new Promise(resolve => setTimeout(resolve, 0));
    }
    window.humanoidBaked = baked; window.previewReady = true; draw(0);
    function tick(now) {
        const delta = previous === null ? 0 : now - previous; previous = now;
        if (!paused && !window.captureMode) draw(clock + delta);
        requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
}).catch(error => { document.querySelector('main').textContent = String(error); throw error; });
