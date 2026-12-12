// Art-only jump/landing choreography around the current ballistic movement.
window.createMimicJump=function createMimicJump(images,xp=1,double=false,running=true){
    const ground=1054,gravity=2531.25,impulse=1012.5*Math.pow(1.03,xp-1),takeoff=800,second=takeoff+340;
    const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
    const gait=window.createMimicGround(images,xp),shell=window.createMimicJumpShell(images,xp),growth=shell.growth;
    function grounded(ms){const s=gait.stateAt(ms);if(running)return s;return{...s,x:960,direction:0,velocity:0,lean:0,bodyX:0,bodyY:0,feet:shell.specs.map(p=>({x:960+p.offset,y:p.floor,planted:true,progress:0}))};}
    const launch=grounded(takeoff),firstT=(second-takeoff)/1000,secondY=-impulse*firstT+.5*gravity*firstT*firstT;
    const flightSeconds=double?firstT+(impulse+Math.sqrt(impulse*impulse-2*gravity*secondY))/gravity:2*impulse/gravity,landing=takeoff+flightSeconds*1000,landState=grounded(landing);
    function physics(ms){if(ms<takeoff||ms>=landing)return{bottomY:ground,vy:0,airborne:false};const t=(ms-(double&&ms>=second?second:takeoff))/1000,y0=double&&ms>=second?secondY:0;return{bottomY:ground+y0-impulse*t+.5*gravity*t*t,vy:-impulse+gravity*t,airborne:true};}
    function stateAt(ms){
        const g=grounded(ms),p=physics(ms),age=ms-takeoff,post=ms-landing,progress=clamp(age/(flightSeconds*1000)),boostAge=ms-second;
        const boost=double&&boostAge>=0?smooth(boostAge/18)*(1-smooth((boostAge-25)/85)):0,catchWeight=smooth((ms-landing+150)/150),tuck=smooth(age/110),dip=post>=0?3.8*growth*smooth(post/30)*(1-smooth((post-35)/145)):0;
        const s={...g,...p,ms,age,post,boost,landing,takeoff,second,impulse,gravity,double,running,bodyY:g.bodyY+dip,curlPreserve:p.airborne?.35*tuck*(1-catchWeight):0,lean:g.lean+(p.airborne?(g.direction||1)*.012*Math.sin(Math.PI*progress):0),
            phase:ms<takeoff?'approach':p.airborne?(double&&boostAge>=0&&boostAge<110?'second impulse':catchWeight>0?'spreading for landing':age<100?'push-off':p.vy<0?'rising · tendrils tucked':'falling · tendrils tucked'):post<180?'absorbing the landing':'ground movement'};
        if(p.airborne)s.feet=shell.specs.map((part,i)=>{
            const original={x:launch.feet[i].x-launch.x,y:launch.feet[i].y-ground},folded={x:part.offset*.92+Math.sin(age/95+i)*.7*growth*tuck,y:part.floor-ground-6.5*growth};
            let x=original.x+(folded.x-original.x)*tuck,y=original.y+(folded.y-original.y)*tuck;
            y+=10*growth*Math.pow(Math.sin(Math.PI*clamp(age/85)),2);x+=Math.sign(part.offset)*5*growth*boost;y+=5*growth*boost;
            x+=(g.feet[i].x-g.x-x)*catchWeight;y+=(g.feet[i].y-ground-y)*catchWeight;
            return{x:g.x+x,y:p.bottomY+y,planted:false,progress};
        });return s;
    }
    function drawDust(ctx,ms,scale=1,ox=0,oy=0){const age=ms-landing;if(age<0||age>=420)return;ctx.save();ctx.translate(ox+landState.x*scale,oy+ground*scale);ctx.scale(scale,scale);for(let i=0;i<4;i++){const side=i%2?-1:1,u=clamp((age-i*8)/(350+i*16));if(u<=0||u>=1)continue;const ease=1-Math.pow(1-u,3),x=side*shell.width*(.27+.27*ease),y=-2-8*growth*u,width=shell.width*(.19+.12*ease),f=width/486;ctx.save();ctx.translate(x,y);ctx.scale(1,.42);ctx.rotate(side*.13);ctx.globalAlpha=.2*smooth(u/.08)*Math.pow(1-u,1.4);ctx.drawImage(images.smoke,-334*f,-309*f,627*f,627*f);ctx.restore();}ctx.restore();}
    function drawShadow(ctx,s,scale=1,ox=0,oy=0){const h=ground-s.bottomY;ctx.save();ctx.translate(ox+s.x*scale,oy+ground*scale);ctx.scale(scale,scale);ctx.fillStyle='rgba(6,3,5,'+(.27/(1+h/150))+')';ctx.filter='blur(2px)';ctx.beginPath();ctx.ellipse(0,-2,shell.width*.45*(1+.16*clamp(h/350)),5*growth,0,0,Math.PI*2);ctx.fill();ctx.filter='none';ctx.restore();}
    function draw(ctx,ms,scale=1,ox=0,oy=0,guides=false,dust=true){const s=stateAt(ms);drawShadow(ctx,s,scale,ox,oy);if(dust)drawDust(ctx,ms,scale,ox,oy);shell.draw(ctx,ox+s.x*scale,oy+s.bottomY*scale,s,scale,guides);return s;}
    return{stateAt,physics,draw,drawDust,drawShadow,gait,shell,takeoff,second,landing,flightSeconds,impulse,gravity,xp,growth,double,running};
};
