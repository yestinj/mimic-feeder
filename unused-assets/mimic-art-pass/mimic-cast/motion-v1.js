// Body-casting proof. Spell artwork, immediate release, length and speed stay unchanged.
window.createMimicCast=function createMimicCast(images,xp=1,rapid=false,running=false,air=false){
    const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x);},shell=window.createMimicCastShell(images,xp),gait=window.createMimicGround(images,xp),jump=air?window.createMimicJump(images,xp,false,running):null;
    const events=rapid?[900,1150,1400,1650]:[900],length=70.3125,speed=590.625,holdMs=250;
    function baseAt(ms){if(air)return jump.stateAt(ms);const g=gait.stateAt(ms);if(running)return{...g,bottomY:1054,airborne:false,curlPreserve:0};return{...g,x:960,direction:0,velocity:0,lean:0,bodyX:0,bodyY:0,bottomY:1054,airborne:false,curlPreserve:0,feet:shell.specs.map(p=>({x:960+p.offset,y:p.floor,planted:true,progress:0}))};}
    const origins=events.map(at=>{const s=baseAt(at);return{at,x:s.x,y:s.bottomY-shell.height/2};});
    function shotsAt(ms){return origins.map(o=>({...o,originY:o.y,age:ms-o.at,y:o.y-speed*(ms-o.at)/1000,alive:ms>=o.at&&o.y-speed*(ms-o.at)/1000>=-length}));}
    function stateAt(ms){const base=baseAt(ms);let recoil=0,light=0;for(const at of events){const age=ms-at;if(age>=0){recoil+=smooth(age/22)*(1-smooth((age-40)/130));light=Math.max(light,Math.pow(1-clamp(age/95),1.2));}}
        const latest=events.filter(at=>at<=ms).at(-1),castAge=latest===undefined?-1:ms-latest,castHeld=castAge>=0&&castAge<holdMs,amount=base.airborne?.5:1;
        const s={...base,ms,castAge,castHeld,castLight:light,recoil,bodyY:base.bodyY+2.2*shell.growth*recoil*amount,lean:base.lean-.006*recoil*amount,xp,rapid,running,air,
            phase:latest===undefined?'ready':castAge<95?'release and recoil':castAge<170?'settling into the supports':castHeld?'mouth held ajar':'ready again'};
        if(base.airborne&&recoil>0)s.feet=base.feet.map((p,i)=>({...p,x:p.x+Math.sign(shell.specs[i].offset)*1.4*shell.growth*recoil,y:p.y+shell.growth*recoil}));return s;
    }
    const shotCanvas=document.createElement('canvas');shotCanvas.width=512;shotCanvas.height=768;const sc=shotCanvas.getContext('2d'),shotSpell=window.createBossHitSpell(sc,images);
    function drawShots(ctx,ms){for(const shot of shotsAt(ms))if(shot.alive){
        sc.clearRect(0,0,512,768);sc.save();sc.translate(256,192);sc.scale(4,4);shotSpell.drawBolt(0,0,shot.age);sc.restore();
        const plane=192+(shot.originY+length*.15-shot.y)*4,fade=sc.createLinearGradient(0,plane-24,0,plane);fade.addColorStop(0,'rgba(255,255,255,1)');fade.addColorStop(1,'rgba(255,255,255,0)');sc.globalCompositeOperation='destination-in';sc.fillStyle=fade;sc.fillRect(0,0,512,768);sc.globalCompositeOperation='source-over';
        ctx.save();ctx.beginPath();ctx.rect(0,-2048,1920,2048+shot.originY+length*.15);ctx.clip();ctx.drawImage(shotCanvas,shot.x-64,shot.y-48,128,192);ctx.restore();
    }}
    function draw(ctx,ms,scale=1,ox=0,oy=0,effects=true,guides=false){const s=stateAt(ms),altitude=1054-s.bottomY;ctx.save();ctx.translate(ox+s.x*scale,oy+1054*scale);ctx.scale(scale,scale);ctx.fillStyle='rgba(6,3,5,'+(.25/(1+altitude/150))+')';ctx.beginPath();ctx.ellipse(0,-2,shell.width*.45,5*shell.growth,0,0,Math.PI*2);ctx.fill();ctx.restore();shell.draw(ctx,ox+s.x*scale,oy+s.bottomY*scale,s,scale,guides);
        if(effects){ctx.save();ctx.translate(ox,oy);ctx.scale(scale,scale);drawShots(ctx,ms);const spell=window.createBossHitSpell(ctx,images),mouth=shell.bodyPoint({x:224,y:266},s);for(const at of events)spell.drawCast(mouth.x,mouth.y,ms-at,shell.width*.45);ctx.restore();}return s;
    }
    return{stateAt,baseAt,shotsAt,origins,events,draw,drawShots,shell,xp,rapid,running,air,length,speed,holdMs};
};
