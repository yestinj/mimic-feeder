// Standalone missed-pickup study. No magnetic field, activation cue or collectible remnant is created.
window.createMagnetFloor=function(images,left=false){
    const g=window.magnetFloorGeometry,f=g.factor,centre=g.centre,at=900,ground=1054,speed=253.125,duration=850,direction=left?-1:1,impactAngle=direction*12*Math.PI/180,restAngle=g.restAngles[+left];
    const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x);},rotate=(p,a)=>({x:p[0]*Math.cos(a)-p[1]*Math.sin(a),y:p[0]*Math.sin(a)+p[1]*Math.cos(a)}),extent=a=>Math.max(...g.edge.map(p=>rotate(p,a).y)),impactBottom=extent(impactAngle),registrationOffset=39.375-impactBottom;
    const pivot=g.edge.reduce((best,p)=>rotate(p,impactAngle).y>rotate(best,impactAngle).y?p:best,g.edge[0]),pivotX=rotate(pivot,impactAngle).x;
    function stateAt(ms){const age=ms-at;if(age<0)return{ms,age,visible:true,remnant:false,x:0,y:ground-impactBottom+speed*age/1000,logicalY:ground-39.375+speed*age/1000,angle:impactAngle,alpha:1,hop:0,skid:0,phase:'falling'};
        const u=clamp(age/260),recoil=age>=260&&age<410?-direction*.045*Math.sin(Math.PI*(age-260)/150):0,angle=impactAngle+(restAngle-impactAngle)*u**1.7+recoil,bounce=clamp(age/140),hop=age<140?3*4*bounce*(1-bounce):0,skid=direction*4*smooth(age/360),x=pivotX-rotate(pivot,angle).x+skid;
        return{ms,age,visible:age<duration,remnant:age<duration,x,y:ground-extent(angle)-hop,logicalY:ground-39.375,angle,alpha:1-smooth((age-450)/400),hop,skid,phase:age<140?'low metal bounce':age<260?'rolls onto outer edge':age<410?'small final rock':age<450?'magnet settles':age<duration?'missed magnet fades':'clear'};
    }
    function draw(ctx,x,ms,proposed=true){const s=stateAt(ms);if(!s.visible||s.remnant&&!proposed)return s;ctx.save();ctx.globalAlpha=s.alpha;ctx.translate(x+s.x,s.y);ctx.rotate(s.angle);ctx.scale(f,f);ctx.drawImage(images.magnet,-centre[0],-centre[1]);ctx.restore();return s;}
    return{draw,stateAt,extent,edge:g.edge,paintEdge:g.paintEdge,pivot,pivotX,impactAngle,impactBottom,registrationOffset,restAngle,at,duration,ground,speed,left};
};
