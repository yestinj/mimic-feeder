// Standalone directional art proof. Coordinates are fixed to the world contact.
window.createSideImpact = function createSideImpact(images, layout) {
    const clamp=v=>Math.max(0,Math.min(1,v));
    const smooth=v=>{v=clamp(v);return v*v*(3-2*v);};
    const drops=[
        [2,-7,205,-145,8,7], [5,-2,245,-75,14,8], [3,2,215,20,20,6],
        [2,7,165,105,26,7.5], [7,-3,165,-35,32,5.5], [6,4,235,65,38,6.5],
    ];
    function component(ctx,key,x,y,width,alpha=1,rotation=0,squash=1,bottom=false){
        if(alpha<=0||width<=0)return;
        const m=layout.components[key],f=width/m.width;
        ctx.save();ctx.translate(x,y);ctx.rotate(rotation);ctx.scale(1,squash);ctx.globalAlpha*=alpha;
        ctx.drawImage(images[key],-m.centre[0]*f,-(bottom?m.bounds[3]:m.centre[1])*f,m.size[0]*f,m.size[1]*f);ctx.restore();
    }
    function stateAt(age,bodyWidth=layout.bodySize[0]){
        return{age,visible:age>=0&&age<layout.durationMs,fanVisible:age>=0&&age<layout.splashDurationMs,
            fanWidth:bodyWidth*layout.fanWidthMultiplier,widthReference:bodyWidth*layout.widthReferenceMultiplier,durationMs:layout.durationMs};
    }
    function dropletState(age,index,distanceToFloor,bodyWidth=layout.bodySize[0]){
        const [ox,oy,vx,vy,delay,size]=drops[index],f=bodyWidth/layout.bodySize[0],g=1450;
        const t=(age-delay)/1000,flight=(-vy+Math.sqrt(vy*vy+2*g*Math.max(0,distanceToFloor/f-oy)))/g;
        const used=Math.max(0,Math.min(t,flight));
        return{t,flight,x:(ox+vx*used)*f,y:(oy+vy*used+g*used*used/2)*f,vx,vy:vy+g*used,
            width:size*f,airborne:t>=0&&t<flight,landingAge:(t-flight)*1000};
    }
    function draw(ctx,x,y,age,direction,groundY,bodyWidth=layout.bodySize[0],scale=1){
        const s=stateAt(age,bodyWidth);if(!s.visible)return s;
        ctx.save();ctx.translate(x,y);ctx.scale(direction*scale,scale);
        if(s.fanVisible){
            const spread=1-Math.exp(-age/22),late=smooth((age-70)/170),m=layout.fan;
            const fx=s.fanWidth*(0.18+0.82*spread)/m.width,fy=fx*(0.35+0.65*spread)*(1-0.44*late);
            ctx.save();ctx.globalAlpha=clamp(age/10)*(1-smooth((age-75)/165));
            ctx.drawImage(images.fan,-m.root[0]*fx,-m.root[1]*fy,m.size[0]*fx,m.size[1]*fy);ctx.restore();
        }
        for(let i=0;i<drops.length;i++){
            const d=dropletState(age,i,groundY-y,bodyWidth);
            if(d.airborne)component(ctx,'drop',d.x,d.y,d.width,clamp(d.t*1000/10),Math.atan2(d.vx,-d.vy),0.85);
            else if(d.landingAge>=0&&d.landingAge<115){
                const t=d.landingAge/115;
                component(ctx,'landing',d.x,groundY-y,d.width*(1.4+smooth(t)),1-smooth(t),0,1-0.7*t,true);
            }
        }
        ctx.restore();return s;
    }
    return{draw,stateAt,dropletState};
};
