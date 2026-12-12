/* global window, document, Image -- page.evaluate callbacks run inside Chromium. */
// Reproduce runtime atlases from the selected, quarantined art proofs.
// Uses project Playwright Chromium only; no installed browser or external service.
const fs = require('node:fs/promises');
const path = require('node:path');
const http = require('node:http');
const { chromium } = require('playwright');
const recipes = require('./art/clips.js');
const root = path.resolve(__dirname, '..');
const output = path.join(root, 'public/assets/art');
const atlasDir = path.join(root, 'src/art-atlases');
const stills = path.join(root, 'unused-assets/mimic-art-pass/runtime-stills');
const filter = process.argv[2];
const selected = filter === '--compact' || filter === '--static' ? [] : filter ? recipes.filter(recipe => filter.split(',').some(prefix => recipe.id.startsWith(prefix))) : recipes;
const server = http.createServer(async (req, res) => {
    try {
        const { pathname } = new URL(req.url, 'http://localhost');
        if (pathname === '/') {
            res.writeHead(200, { 'Content-Type': 'text/html' }).end('<!doctype html><title>Mimic Feeder art export</title>');
            return;
        }
        const file = path.resolve(root, '.' + pathname);
        if (!file.startsWith(root + path.sep)) { res.writeHead(403); res.end(); return; }
        const data = await fs.readFile(file);
        res.setHeader('Content-Type', ({ '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml' })[path.extname(file)] || 'application/octet-stream');
        res.end(data);
    } catch { res.writeHead(404); res.end(); }
});
async function main() {
    await fs.mkdir(output, { recursive: true });
    await fs.mkdir(atlasDir, { recursive: true });
    await fs.mkdir(stills, { recursive: true });
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const browser = await chromium.launch({ channel: 'chromium', headless: true });
    const manifestPath = path.join(output, 'manifest.json');
    let manifest = {};
    try { manifest = JSON.parse(await fs.readFile(manifestPath, 'utf8')); } catch { /* First export. */ }
    manifest = Object.fromEntries(Object.entries(manifest).filter(([clip]) => recipes.some(r => r.id === clip)));
    try {
        const page = await browser.newPage();
        await page.goto(`http://127.0.0.1:${server.address().port}/`);
        await page.addInitScript(() => { window.captureMode = true; });
        let current = '';
        for (const recipe of selected) {
            if (current !== recipe.page) {
                await page.goto(`http://127.0.0.1:${server.address().port}/unused-assets/mimic-art-pass/${recipe.page}`);
                await page.waitForFunction(() => window.previewReady);
                current = recipe.page;
            }
            const result = await page.evaluate(async recipe => {
                const pixels = recipe.pixels || 1.5, [width, height] = recipe.world;
                const frame = document.createElement('canvas');
                frame.width = Math.ceil(width * pixels); frame.height = Math.ceil(height * pixels);
                const c = frame.getContext('2d', { willReadFrequently: true }), extra = {};
                for (const [key, file] of Object.entries(recipe.extra || {})) {
                    const im = new Image(); await new Promise((resolve, reject) => { im.onload = resolve; im.onerror = reject; im.src = file; }); extra[key] = im;
                }
                // Study globals supply the original, selected image objects and renderers.
                const paint = (0, eval)(`(c,extra)=>{const rig=${recipe.init};return t=>{${recipe.paint}};}`)(c, extra);
                const pages = [], textures = [], unique = new Map();
                let atlas, ac, x = 2, y = 2, row = 0, entries;
                function sheet() {
                    atlas = document.createElement('canvas'); atlas.width = atlas.height = 2048;
                    ac = atlas.getContext('2d'); pages.push(atlas); entries = [];
                    textures.push({ image: `${recipe.id}-${pages.length - 1}.webp`, format: 'RGBA8888', size: { w: 2048, h: 2048 }, scale: 1, frames: entries });
                    x = y = 2; row = 0;
                }
                sheet();
                let first;
                for (let i = 0; i < recipe.count; i++) {
                    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, frame.width, frame.height);
                    c.scale(pixels, pixels); c.translate(...recipe.origin);
                    if (recipe.originalContext) {
                        // Dragon's selected mesh closes over its proof canvas context.
                        (0, eval)('ctx.clearRect(0,0,800,600);ctx.save();ctx.translate(400,300);');
                        paint(recipe.start + i * 1000 / recipe.fps);
                        (0, eval)('ctx.restore();');
                        const source = (0, eval)('canvas');
                        c.drawImage(source, 400 - width / 2, 300 - height / 2, width, height, -width / 2, -height / 2, width, height);
                    } else paint(recipe.start + i * 1000 / recipe.fps);
                    c.setTransform(1, 0, 0, 1, 0, 0);
                    if (i === 0) first = frame.toDataURL('image/webp', 0.94).split(',')[1];
                    const data = c.getImageData(0, 0, frame.width, frame.height).data;
                    const digest = await crypto.subtle.digest('SHA-256', data);
                    const signature = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
                    const previous = unique.get(signature);
                    if (previous) {
                        textures[previous.page].frames.push({ ...previous.entry, filename: String(i) });
                        continue;
                    }
                    let left = frame.width, top = frame.height, right = 0, bottom = 0;
                    for (let py = 0; py < frame.height; py++) for (let px = 0; px < frame.width; px++) if (data[(py * frame.width + px) * 4 + 3] > 0) { left = Math.min(left, px); top = Math.min(top, py); right = Math.max(right, px + 1); bottom = Math.max(bottom, py + 1); }
                    if (!right) { left = top = 0; right = bottom = 1; }
                    const w = right - left, h = bottom - top;
                    if (x + w + 2 > 2048) { x = 2; y += row + 4; row = 0; }
                    if (y + h + 2 > 2048) sheet();
                    ac.drawImage(frame, left, top, w, h, x, y, w, h);
                    const entry = { filename: String(i), frame: { x, y, w, h }, rotated: false, trimmed: true, spriteSourceSize: { x: left, y: top, w, h }, sourceSize: { w: frame.width, h: frame.height } };
                    entries.push(entry);
                    unique.set(signature, { page: textures.length - 1, entry });
                    x += w + 4; row = Math.max(row, h);
                }
                return { first, textures, images: pages.map(p => p.toDataURL('image/webp', 0.94).split(',')[1]), meta: { uniqueFrames: unique.size, count: recipe.count, fps: recipe.fps, repeat: recipe.repeat, width, height, origin: recipe.origin, pixels, source: recipe.page } };
            }, recipe);
            for (let i = 0; i < result.images.length; i++) await fs.writeFile(path.join(output, `${recipe.id}-${i}.webp`), Buffer.from(result.images[i], 'base64'));
            await fs.writeFile(path.join(stills, `${recipe.id}-first.webp`), Buffer.from(result.first, 'base64'));
            await fs.writeFile(path.join(atlasDir, `${recipe.id}.json`), JSON.stringify({ textures: result.textures, meta: { app: 'Mimic Feeder art export', scale: 1 } }));
            manifest[recipe.id] = result.meta;
            await fs.writeFile(manifestPath, JSON.stringify(manifest, null, 4) + '\n');
            console.log(`${recipe.id}: ${recipe.count} frames, ${result.images.length} atlas page(s)`);
        }
        // Trim unused atlas space; texture memory follows occupied pixels rather than 2048² per clip.
        for (const recipe of recipes) {
            let atlas;
            try { atlas = JSON.parse(await fs.readFile(path.join(atlasDir, recipe.id + '.json'), 'utf8')); } catch { continue; }
            for (const texture of atlas.textures) {
                const width = Math.max(...texture.frames.map(f => f.frame.x + f.frame.w)) + 2;
                const height = Math.max(...texture.frames.map(f => f.frame.y + f.frame.h)) + 2;
                if (texture.size.w === width && texture.size.h === height) continue;
                const data = await page.evaluate(async ({ url, width, height }) => {
                    const im = new Image(); await new Promise((resolve, reject) => { im.onload = resolve; im.onerror = reject; im.src = url; });
                    const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
                    canvas.getContext('2d').drawImage(im, 0, 0);
                    return canvas.toDataURL('image/webp', 0.96).split(',')[1];
                }, { url: `http://127.0.0.1:${server.address().port}/public/assets/art/${texture.image}`, width, height });
                await fs.writeFile(path.join(output, texture.image), Buffer.from(data, 'base64'));
                texture.size = { w: width, h: height };
            }
            await fs.writeFile(path.join(atlasDir, recipe.id + '.json'), JSON.stringify(atlas));
            manifest[recipe.id] = { ...manifest[recipe.id], count: recipe.count, fps: recipe.fps, repeat: recipe.repeat, width: recipe.world[0], height: recipe.world[1], origin: recipe.origin, pixels: recipe.pixels || 1.5, source: recipe.page };
        }
        if (!filter || filter === '--static') {
            const backgrounds = ['upper-dungeon','ageing-lower-halls','lower-undercroft','buried-crypts','ancient-catacombs','root-choked-necropolis','underworld-depths','infernal-ruins','void-threshold','abyss'];
            const legacy = path.join(root, 'unused-assets/legacy-art/backgrounds'); await fs.mkdir(legacy, { recursive: true });
            for (const key of backgrounds) {
                const target = path.join(root, 'public/assets/backgrounds', key + '.webp');
                try { await fs.copyFile(target, path.join(legacy, key + '.webp'), require('node:fs').constants.COPYFILE_EXCL); } catch (error) { if (error.code !== 'EEXIST') throw error; }
                const data = await page.evaluate(async url => { const im = new Image(); await new Promise((r,j) => { im.onload=r; im.onerror=j; im.src=url; }); const c=document.createElement('canvas'); c.width=im.width;c.height=im.height;c.getContext('2d').drawImage(im,0,0);return c.toDataURL('image/webp',.96).split(',')[1]; }, `http://127.0.0.1:${server.address().port}/unused-assets/mimic-art-pass/backgrounds/${key}/${key}-source-v1.png`);
                await fs.writeFile(target, Buffer.from(data, 'base64'));
            }
            for (const pose of ['closed','ajar','open']) {
                const data=await page.evaluate(async url=>{const im=new Image();await new Promise((r,j)=>{im.onload=r;im.onerror=j;im.src=url;});const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const x=c.getContext('2d');x.drawImage(im,0,0);const p=x.getImageData(0,0,c.width,c.height).data;let l=c.width,t=c.height,r=0,b=0;for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++)if(p[(y*c.width+x)*4+3]>16){l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x+1);b=Math.max(b,y+1);}const out=document.createElement('canvas');out.width=r-l+4;out.height=b-t+4;out.getContext('2d').drawImage(im,l,t,r-l,b-t,2,2,r-l,b-t);return out.toDataURL('image/webp',.96).split(',')[1];},`http://127.0.0.1:${server.address().port}/unused-assets/mimic-art-pass/runtime-stills/mimic-${pose}-first.webp`);
                await fs.writeFile(path.join(output,'chest-'+pose+'.webp'),Buffer.from(data,'base64'));
            }
            for (const [name, source] of [['shadow-bolt','shadow-bolt/icon-shadow-bolt-v3.png'], ['magnetism','magnetism/icon-magnetism-v2.png'], ['staff','staff/pickup-v2.png']]) {
                const data=await page.evaluate(async url=>{const im=new Image();await new Promise((r,j)=>{im.onload=r;im.onerror=j;im.src=url;});const tmp=document.createElement('canvas');tmp.width=im.width;tmp.height=im.height;const t=tmp.getContext('2d');t.drawImage(im,0,0);const p=t.getImageData(0,0,im.width,im.height).data;let l=im.width,r=0,top=im.height,b=0;for(let y=0;y<im.height;y++)for(let x=0;x<im.width;x++)if(p[(y*im.width+x)*4+3]>16){l=Math.min(l,x);r=Math.max(r,x+1);top=Math.min(top,y);b=Math.max(b,y+1);}const c=document.createElement('canvas');c.width=c.height=96;const f=88/Math.max(r-l,b-top);c.getContext('2d').drawImage(im,l,top,r-l,b-top,48-(r-l)*f/2,48-(b-top)*f/2,(r-l)*f,(b-top)*f);return c.toDataURL('image/png').split(',')[1];},`http://127.0.0.1:${server.address().port}/unused-assets/mimic-art-pass/${source}`);
                await fs.writeFile(path.join(output,'icon-'+name+'.png'),Buffer.from(data,'base64'));
            }
        }
        for (const [clip, info] of Object.entries(manifest)) {
            info.inkBounds = await page.evaluate(async ({url,pixels})=>{const im=new Image();await new Promise((r,j)=>{im.onload=r;im.onerror=j;im.src=url;});const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const x=c.getContext('2d');x.drawImage(im,0,0);const data=x.getImageData(0,0,c.width,c.height).data;let l=c.width,t=c.height,r=0,b=0;for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++)if(data[(y*c.width+x)*4+3]>16){l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x+1);b=Math.max(b,y+1);}return r?[l/pixels,t/pixels,r/pixels,b/pixels]:[0,0,1,1];},{url:`http://127.0.0.1:${server.address().port}/unused-assets/mimic-art-pass/runtime-stills/${clip}-first.webp`,pixels:info.pixels});
        }
        for (const [clip, info] of Object.entries(manifest)) {
            const atlas = JSON.parse(await fs.readFile(path.join(atlasDir, clip + '.json'), 'utf8'));
            info.edgeClippedFrames = await page.evaluate(async ({textures,origin}) => {
                const hits=[];
                for(const texture of textures){const im=new Image();await new Promise((r,j)=>{im.onload=r;im.onerror=j;im.src=origin+texture.image;});const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const x=c.getContext('2d');x.drawImage(im,0,0);const d=x.getImageData(0,0,c.width,c.height).data;for(const e of texture.frames){const s=e.spriteSourceSize,f=e.frame,z=e.sourceSize;let hit=false;for(let y=0;y<f.h&&!hit;y++)for(let x=0;x<f.w;x++){if((s.x+x===0||s.y+y===0||s.x+x===z.w-1||s.y+y===z.h-1)&&d[((f.y+y)*c.width+f.x+x)*4+3]>16){hit=true;break;}}if(hit)hits.push(e.filename);}}
                return hits;
            },{textures:atlas.textures,origin:`http://127.0.0.1:${server.address().port}/public/assets/art/`});
            if(info.edgeClippedFrames.length) console.log('Edge check: '+clip+' '+info.edgeClippedFrames.length+' frame(s)');
        }
        manifest = Object.fromEntries(Object.entries(manifest).filter(([clip]) => recipes.some(r => r.id === clip)));
        await fs.writeFile(manifestPath, JSON.stringify(manifest, null, 4) + '\n');
        await fs.writeFile(path.join(root, 'src/artManifest.ts'), '// Generated by scripts/export-art.js from approved art studies.\nexport const ART_CLIPS = ' + JSON.stringify(manifest, null, 4) + ' as const;\n');
    } finally { await browser.close(); server.close(); }
}
main().catch(error => { console.error(error); server.close(); process.exitCode = 1; });
