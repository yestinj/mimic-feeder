// Standalone artwork proof. The hot nose stays registered; only trailing fire deforms.
window.createFireballArt = function createFireballArt(images, layout) {
    const clamp=v=>Math.max(0,Math.min(1,v));
    const sprite=document.createElement('canvas');sprite.width=384;sprite.height=560;
    const paint=sprite.getContext('2d'),origin={x:192,y:330};
    const core=layout.components.core,tail=layout.components.tail;
    const coreFactor=layout.coreWidth/core.width,coreHeight=core.height*coreFactor;
    const rootY=layout.noseOffsetY-coreHeight*0.7;
    let cachedMs=null;
    function stateAt(ms){
        return {phase:ms/1200*Math.PI*2,noseOffsetY:layout.noseOffsetY,coreWidth:layout.coreWidth,coreHeight,tailRootY:rootY,tailLength:layout.tailLength};
    }
    function component(ctx,key,x,y,width,alpha=1,rotation=0,bottom=false){
        if(alpha<=0||width<=0)return;
        const meta=layout.components[key],factor=width/meta.width,image=images[key];
        ctx.save();ctx.translate(x,y);ctx.rotate(rotation);ctx.globalAlpha*=alpha;
        ctx.drawImage(image,-meta.centre[0]*factor,-(bottom?meta.bounds[3]:meta.centre[1])*factor,image.width*factor,image.height*factor);ctx.restore();
    }
    function triangle(ctx,image,source,destination){
        const[s0,s1,s2]=source,[d0,d1,d2]=destination;
        const ux=s1.x-s0.x,uy=s1.y-s0.y,vx=s2.x-s0.x,vy=s2.y-s0.y,det=ux*vy-uy*vx;
        const dx1=d1.x-d0.x,dy1=d1.y-d0.y,dx2=d2.x-d0.x,dy2=d2.y-d0.y;
        const a=(dx1*vy-dx2*uy)/det,b=(dy1*vy-dy2*uy)/det,c=(ux*dx2-vx*dx1)/det,d=(ux*dy2-vx*dy1)/det;
        const centre={x:(d0.x+d1.x+d2.x)/3,y:(d0.y+d1.y+d2.y)/3};
        ctx.save();ctx.beginPath();
        destination.forEach((p,i)=>{const len=Math.hypot(p.x-centre.x,p.y-centre.y)||1,x=p.x+(p.x-centre.x)/len*0.35,y=p.y+(p.y-centre.y)/len*0.35;if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);});
        ctx.closePath();ctx.clip();ctx.transform(a,b,c,d,d0.x-a*s0.x-c*s0.y,d0.y-b*s0.x-d*s0.y);ctx.drawImage(image,0,0);ctx.restore();
    }
    function drawTail(ctx,state){
        const cols=4,rows=14,points=[],fx=layout.tailWidth/tail.width,fy=layout.tailLength/tail.height;
        for(let row=0;row<=rows;row++)for(let col=0;col<=cols;col++){
            const source={x:627*col/cols,y:627*row/rows},along=clamp((tail.bounds[3]-source.y)/tail.height);
            const wave=Math.sin(state.phase*2-along*7)*6*along**2+Math.sin(state.phase*3+along*4)*2*along**3;
            points.push({source,destination:{x:(source.x-tail.centre[0])*fx+wave,y:rootY+(source.y-tail.bounds[3])*fy+Math.sin(state.phase*2-along*5)*3*along**2}});
        }
        for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
            const n=row*(cols+1)+col,q=[points[n],points[n+1],points[n+cols+1],points[n+cols+2]];
            for(const ids of [[0,1,3],[0,3,2]])triangle(ctx,images.tail,ids.map(i=>q[i].source),ids.map(i=>q[i].destination));
        }
    }
    function spriteAt(ms){
        if(cachedMs===ms)return sprite;
        cachedMs=ms;const state=stateAt(ms);paint.clearRect(0,0,sprite.width,sprite.height);paint.save();paint.translate(origin.x,origin.y);paint.scale(2,2);
        for(let i=0;i<3;i++){
            const t=((ms/1200+i/3)%1+1)%1;
            component(paint,'ember',(i-1)*20+Math.sin(state.phase*2+i)*6,rootY-30-100*t,4*(1-0.55*t),0.55*Math.sin(t*Math.PI),-0.3+i*0.4);
        }
        drawTail(paint,state);
        component(paint,'core',0,layout.noseOffsetY,layout.coreWidth,1,0,true);
        paint.restore();return sprite;
    }
    function draw(ctx,x,y,ms,scale=1){
        ctx.drawImage(spriteAt(ms),x-origin.x/2*scale,y-origin.y/2*scale,sprite.width/2*scale,sprite.height/2*scale);
        return stateAt(ms);
    }
    function impactState(age){return {age,visible:age>=0&&age<layout.effectDurationMs,durationMs:layout.effectDurationMs};}
    function drawImpact(ctx,x,y,age,scale=1){
        if(!impactState(age).visible)return;
        ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
        if(age<125){
            const t=age/125;
            component(ctx,'core',0,0,layout.coreWidth*(0.7+0.45*(1-Math.exp(-age/22))),(1-t)**1.3,0,true);
        }
        if(age<320){
            const spread=1-Math.exp(-age/40),alpha=clamp(age/15)*(age<80?1:(1-(age-80)/240)**1.25);
            component(ctx,'splash',0,0,layout.splashWidth*(0.38+0.62*spread),alpha,0,true);
        }
        for(let i=0;i<7;i++){
            const t=(age-12-i*8)/(640+i*82);
            if(t<=0||t>=1)continue;
            const angle=-2.95+i*0.45,distance=(85+(i%3)*20)*(1-(1-t)**2);
            component(ctx,'ember',Math.cos(angle)*distance,Math.sin(angle)*distance+38*t*t,5*(1-0.55*t),clamp(t/0.08)*(1-t)**0.8,angle+Math.PI/2+t*0.6);
        }
        ctx.restore();
    }
    return {draw,stateAt,drawImpact,impactState};
};
