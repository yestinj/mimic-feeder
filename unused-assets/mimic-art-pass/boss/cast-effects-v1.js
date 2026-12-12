window.createBossCastEffects=function createBossCastEffects(images,meta,L){
    const clamp=v=>Math.max(0,Math.min(1,v));
    function component(ctx,key,x,y,width,alpha){if(width<=0||alpha<=0)return;const m=meta[key],f=width/m.width;ctx.save();ctx.globalAlpha*=alpha;ctx.drawImage(images[key],x-m.centre[0]*f,y-m.centre[1]*f,m.size[0]*f,m.size[1]*f);ctx.restore();}
    function drawCue(ctx,ms,state,timeline,rig,scale=1,offsetX=0,offsetY=0){
        const c=state.cast,pointY=offsetY+(L.projectileY+L.cueOffsetY)*scale;
        if(c.event&&ms<c.event.at&&c.gather>0)component(ctx,'core',offsetX+state.x*scale,pointY,(5+17*c.gather)*scale,c.gather*0.9);
        for(const event of timeline.events){const age=ms-event.at,life=Math.min(65,event.nextGap*0.4);if(age<0||age>=life)continue;const t=age/life;component(ctx,'core',offsetX+rig.stateAt(event.at).x*scale,pointY,(26+10*clamp(age/16))*scale,(1-t)**1.3*0.8);}
    }
    function drawProjectiles(ctx,ms,timeline,rig,scale=1,offsetX=0,offsetY=0,impacts=true){
        const size=L.projectileLogicalSize*scale;
        if(impacts)for(const hit of timeline.impacts(ms,rig)){const frame=images['burst'+Math.min(15,Math.floor(hit.age/1000*12))],w=2*size,h=w*frame.height/frame.width;ctx.drawImage(frame,offsetX+hit.x*scale-w/2,offsetY+hit.y*scale-h/2,w,h);}
        for(const shot of timeline.projectiles(ms,rig)){const frame=images['shot'+Math.floor(shot.age/50)%30],h=size*frame.height/frame.width;ctx.save();ctx.translate(offsetX+shot.x*scale,offsetY+shot.y*scale);ctx.rotate(Math.PI/2);ctx.drawImage(frame,-size/2,-h/2,size,h);ctx.restore();}
    }
    return{drawCue,drawProjectiles};
};
