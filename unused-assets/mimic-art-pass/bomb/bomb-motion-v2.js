// Standalone illustrated game-art proof; no gameplay objects or damage are created here.
window.createBombArt = function createBombArt(images, layout) {
    const lit = document.createElement('canvas'); lit.width = images.bomb.width; lit.height = images.bomb.height;
    const glow = lit.getContext('2d');
    const clamp = value => Math.max(0, Math.min(1, value));
    let cachedMs = null;
    function stateAt(ms) {
        const phase = ms / 3000 * Math.PI * 2;
        return { angle: Math.sin(phase) * 12 * Math.PI / 180, ember: 0.75 + 0.12 * Math.sin(phase * 7) + 0.08 * Math.sin(phase * 13) };
    }
    function draw(target, x, y, ms, envelope = 128) {
        const state = stateAt(ms), factor = layout.artFactor * envelope / 128;
        if (cachedMs !== ms) {
            cachedMs = ms; glow.clearRect(0,0,lit.width,lit.height); glow.drawImage(images.bomb,0,0);
            glow.save(); glow.globalCompositeOperation = 'source-atop';
            const [ex,ey] = layout.emberAnchor;
            const light = glow.createRadialGradient(ex,ey,3,ex,ey,35);
            light.addColorStop(0,'rgba(255,249,180,.9)'); light.addColorStop(0.45,'rgba(255,211,74,.55)'); light.addColorStop(1,'rgba(255,130,20,0)');
            glow.fillStyle = light; glow.globalAlpha = state.ember; glow.fillRect(ex-37,ey-37,74,74); glow.restore();
        }
        target.save(); target.translate(x,y+layout.drawOffsetY*envelope/128); target.rotate(state.angle); target.scale(factor,factor);
        target.drawImage(lit,-layout.centre[0],-layout.centre[1]); target.restore();
        return state;
    }
    function component(ctx,key,x,y,width,alpha,rotation=0) {
        if (alpha<=0 || width<=0) return;
        const meta=layout.components[key],image=images[key],factor=width/meta.width;
        ctx.save(); ctx.translate(x,y); ctx.rotate(rotation); ctx.globalAlpha*=alpha;
        ctx.drawImage(image,-meta.centre[0]*factor,-meta.centre[1]*factor,image.width*factor,image.height*factor); ctx.restore();
    }
    function explosionState(age) {
        return { age, visible: age>=0 && age<layout.effectDurationMs, durationMs: layout.effectDurationMs };
    }
    function drawExplosion(ctx,x,y,age,scale=1) {
        if (!explosionState(age).visible) return;
        const size=layout.effectPeakWidth;
        ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
        // A quick local pop lights the smoke, followed by an irregular dusty plume.
        const smokeLayers=[
            {start:24,life:490,side:-0.18,rotation:-0.3},
            {start:48,life:500,side:0.02,rotation:0.38},
            {start:72,life:500,side:0.18,rotation:-0.65},
        ];
        for(const layer of smokeLayers){
            const t=(age-layer.start)/layer.life;
            if(t<=0||t>=1)continue;
            const ease=1-(1-t)**2;
            component(ctx,'smoke',size*layer.side*ease,-size*(0.025+0.24*t),size*(0.33+0.27*ease),0.78*clamp(t/0.16)*(1-t)**1.15,layer.rotation+t*0.1);
        }
        // The same ragged flash supplies a small warm afterglow; no curling flame sprite.
        if(age>=25&&age<170){
            const t=(age-25)/145;
            component(ctx,'flash',0,-size*0.035,size*(0.48+0.12*t),0.38*(1-t)**1.5,0.34);
        }
        if(age<135){
            const expand=1-Math.exp(-age/18);
            const alpha=age<=28?1:(1-(age-28)/107)**1.4;
            component(ctx,'flash',0,0,size*(0.5+0.52*expand),alpha,-0.1);
        }
        for(const[i,angle]of[-2.8,-1.8,-0.8,0.25].entries()){
            const t=(age-12-i*5)/340;
            if(t<=0||t>=1)continue;
            const distance=size*(0.035+0.4*(1-(1-t)**3));
            component(ctx,'shard',Math.cos(angle)*distance,Math.sin(angle)*distance+18*t*t,size*(0.045+(i%2)*0.018)*(1-0.3*t),(1-t)**1.35,angle+t*(i%2?2.2:-1.8));
        }
        ctx.restore();
    }
    return { draw,stateAt,drawExplosion,explosionState };
};
