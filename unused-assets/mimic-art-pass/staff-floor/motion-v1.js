// Unused staff floor study. The lower fitting acts as a fulcrum while the heavier head tips down.
window.createStaffFloor=function(images,otherTilt=false){
    const g=window.staffFloorGeometry,f=g.factor,centre=g.centre,at=900,ground=1054,speed=210.9375,duration=950,phase=otherTilt?1600:0;
    const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x);},rotate=(p,a)=>({x:p[0]*Math.cos(a)-p[1]*Math.sin(a),y:p[0]*Math.sin(a)+p[1]*Math.cos(a)});
    const fallAngle=ms=>35*Math.PI/180+Math.sin((ms+phase)/3200*Math.PI*2)*Math.PI/20,impactAngle=fallAngle(at),extent=a=>Math.max(...g.edge.map(p=>rotate(p,a).y)),impactBottom=extent(impactAngle),registrationOffset=33.75-impactBottom;
    const pivot=g.edge.reduce((best,p)=>rotate(p,impactAngle).y>rotate(best,impactAngle).y?p:best,g.edge[0]),pivotX=rotate(pivot,impactAngle).x,fallMs=otherTilt?310:260,settleMs=fallMs+150;
    function stateAt(ms){const age=ms-at;if(age<0)return{ms,age,visible:true,remnant:false,x:0,y:ground-impactBottom+speed*age/1000,logicalY:ground-33.75+speed*age/1000,angle:fallAngle(ms),alpha:1,phase:'falling'};
        const u=clamp(age/fallMs),recoil=age>=fallMs&&age<settleMs?-.065*Math.sin(Math.PI*(age-fallMs)/150):0,angle=impactAngle+(g.restAngle-impactAngle)*u*u+recoil,x=pivotX-rotate(pivot,angle).x;
        return{ms,age,visible:age<duration,remnant:age<duration,x,y:ground-extent(angle),logicalY:ground-33.75,angle,alpha:1-smooth((age-500)/450),phase:age<fallMs?'end lands · head tips down':age<settleMs?'skull taps · small recoil':age<500?'staff settles':age<duration?'missed staff fades':'clear'};
    }
    function draw(ctx,x,ms,proposed=true){const s=stateAt(ms);if(!s.visible||s.remnant&&!proposed)return s;ctx.save();ctx.globalAlpha=s.alpha;ctx.translate(x+s.x,s.y);ctx.rotate(s.angle);ctx.scale(f,f);ctx.drawImage(images.staff,-centre[0],-centre[1]);if(!s.remnant){const glint=Math.exp(-(((ms+phase-2250)/100)**2));if(glint>.005){ctx.translate(510-centre[0],1425-centre[1]);ctx.globalAlpha=glint*.9;ctx.strokeStyle='#ffe5db';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(-23,0);ctx.lineTo(23,0);ctx.moveTo(0,-30);ctx.lineTo(0,30);ctx.stroke();ctx.fillStyle='#fff3e9';ctx.beginPath();ctx.arc(0,0,6,0,Math.PI*2);ctx.fill();}}ctx.restore();return s;}
    return{draw,stateAt,extent,edge:g.edge,paintEdge:g.paintEdge,pivot,pivotX,impactAngle,impactBottom,registrationOffset,fallMs,settleMs,restAngle:g.restAngle,at,duration,ground,speed,otherTilt};
};
