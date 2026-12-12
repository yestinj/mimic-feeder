// Standalone missed-crown choreography; the visible remnant is never a collectible.
window.createCrownFloor=function(images,opposite=false){
    const layout=window.crownLayout,f=layout.artFactor,art=window.createCrownArt(images.crown,layout),at=900,ground=1054,speed=168.75,duration=800,phase=opposite?1600:0;
    const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
    const edge=window.crownFloorGeometry[+opposite].edge,points=edge;
    function extent(angle){return Math.max(...edge.map(([x,y])=>x*Math.sin(angle)+y*Math.cos(angle)));}
    const impactAngle=art.stateAt(at+phase).angle,direction=impactAngle<0?-1:1,impactBottom=extent(impactAngle),registrationOffset=layout.currentContactSize[1]/2-impactBottom;
    function stateAt(ms){const age=ms-at;if(age<0)return{ms,age,visible:true,remnant:false,x:0,y:ground-impactBottom+speed*age/1000,logicalY:ground-layout.currentContactSize[1]/2+speed*age/1000,angle:art.stateAt(ms+phase).angle,alpha:1,hop:0,phase:'falling'};
        let hop=0;if(age<210){const u=age/210;hop=6*4*u*(1-u);}else if(age<320){const u=(age-210)/110;hop=1.5*4*u*(1-u);}
        const angle=impactAngle*Math.exp(-age/150)*Math.cos(Math.PI*age/150)*(1-smooth((age-350)/150)),u=clamp(age/500),x=direction*18*(1-(1-u)**3),alpha=1-smooth((age-450)/350);
        return{ms,age,visible:age<duration,remnant:age<duration,x,y:ground-extent(angle)-hop,logicalY:ground-layout.currentContactSize[1]/2,angle,alpha,hop,phase:age<210?'first rim bounce':age<320?'small second tap':age<500?'metal settles':age<duration?'missed crown fades':'clear'};
    }
    function draw(ctx,x,ms,proposed=true){const s=stateAt(ms);if(!s.visible||s.remnant&&!proposed)return s;if(!s.remnant)art.draw(ctx,x,s.y,ms+phase);else{ctx.save();ctx.globalAlpha=s.alpha;ctx.translate(x+s.x,s.y);ctx.rotate(s.angle);ctx.scale(f,f);ctx.drawImage(images.crown,-layout.centre[0],-layout.centre[1]);ctx.restore();}return s;}
    return{draw,stateAt,extent,points,edge,impactAngle,impactBottom,registrationOffset,at,duration,ground,speed,opposite};
};
