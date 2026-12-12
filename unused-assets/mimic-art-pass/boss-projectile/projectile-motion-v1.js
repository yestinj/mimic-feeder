// Painted projectile proposal; current logical geometry and timing stay separate.
window.createBossProjectile=function createBossProjectile(images,L){
    const clamp=v=>Math.max(0,Math.min(1,v)),smooth=v=>{v=clamp(v);return v*v*(3-2*v);};
    function stateAt(age,head=L.defaultHead,held=false){
        const v=L.variants[String(head)],growth=held?0:smooth(age/L.headGrowMs),f=held?L.chargeFraction:L.chargeFraction+(1-L.chargeFraction)*growth;
        const fullHeight=L.components.core.height/L.components.core.width*v.headWidth;
        const centreOffset=held?L.cueOffsetY:L.cueOffsetY+(L.noseOffsetY-fullHeight/2-L.cueOffsetY)*growth;
        const headHeight=fullHeight*f,tailLength=held?0:v.tailLength*smooth(age/L.tailGrowMs);
        return{headWidth:v.headWidth*f,headHeight,centreOffset,nose:centreOffset+headHeight/2,rootY:centreOffset-headHeight*0.2,tailLength,tailWidth:v.tailWidth*(0.45+0.55*growth),growth,fullHeight,fullNose:L.noseOffsetY};
    }
    function component(ctx,key,x,y,width,alpha=1){if(width<=0||alpha<=0)return;const m=L.components[key],f=width/m.width;ctx.save();ctx.globalAlpha*=alpha;ctx.drawImage(images[key],x-m.centre[0]*f,y-m.centre[1]*f,m.size[0]*f,m.size[1]*f);ctx.restore();}
    function triangle(ctx,image,source,destination){
        const[s0,s1,s2]=source,[d0,d1,d2]=destination,ux=s1.x-s0.x,uy=s1.y-s0.y,vx=s2.x-s0.x,vy=s2.y-s0.y,det=ux*vy-uy*vx;
        const dx1=d1.x-d0.x,dy1=d1.y-d0.y,dx2=d2.x-d0.x,dy2=d2.y-d0.y,a=(dx1*vy-dx2*uy)/det,b=(dy1*vy-dy2*uy)/det,c=(ux*dx2-vx*dx1)/det,d=(ux*dy2-vx*dy1)/det;
        const mid={x:(d0.x+d1.x+d2.x)/3,y:(d0.y+d1.y+d2.y)/3};ctx.save();ctx.beginPath();destination.forEach((p,i)=>{const len=Math.hypot(p.x-mid.x,p.y-mid.y)||1,x=p.x+(p.x-mid.x)/len*0.25,y=p.y+(p.y-mid.y)/len*0.25;if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);});ctx.closePath();ctx.clip();ctx.transform(a,b,c,d,d0.x-a*s0.x-c*s0.y,d0.y-b*s0.x-d*s0.y);ctx.drawImage(image,0,0);ctx.restore();
    }
    function drawTail(ctx,x,y,age,head,phaseMs=age,scale=1){
        const s=stateAt(age,head);if(s.tailLength<0.1)return;const m=L.components.tail,phase=phaseMs/1200*Math.PI*2;
        ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);const cols=4,rows=12,points=[];
        for(let r=0;r<=rows;r++)for(let c=0;c<=cols;c++){
            const source={x:627*c/cols,y:627*r/rows},v=clamp((m.bounds[3]-source.y)/m.height);
            points.push({source,destination:{x:(source.x-m.centre[0])*s.tailWidth/m.width+Math.sin(phase*2-v*7)*4*v*v+Math.sin(phase*3+v*4)*1.4*v*v*v,y:s.rootY+(source.y-m.bounds[3])*s.tailLength/m.height+Math.sin(phase*2-v*5)*2*v*v}});
        }
        for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){const n=r*(cols+1)+c,q=[points[n],points[n+1],points[n+cols+1],points[n+cols+2]];for(const ids of [[0,1,3],[0,3,2]])triangle(ctx,images.tail,ids.map(i=>q[i].source),ids.map(i=>q[i].destination));}
        ctx.restore();
    }
    function drawHead(ctx,x,y,age,head,scale=1){const s=stateAt(age,head);component(ctx,'core',x,y+s.centreOffset*scale,s.headWidth*scale);}
    function drawCharge(ctx,x,logicalY,amount,head,scale=1){const width=(6+(head*L.chargeFraction-6)*amount)*scale;component(ctx,'core',x,logicalY+L.cueOffsetY*scale,width,amount);}
    function drawWhole(ctx,x,y,ms,head,scale=1){drawTail(ctx,x,y,500,head,ms,scale);drawHead(ctx,x,y,500,head,scale);}
    return{stateAt,drawTail,drawHead,drawCharge,drawWhole};
};
