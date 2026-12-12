// Standalone side-impact choreography using the approved wraith and torn wisps.
window.createWraithSide = function createWraithSide(images, layout, centreOffset) {
    const clamp=v=>Math.max(0,Math.min(1,v));
    const smooth=v=>{v=clamp(v);return v*v*(3-2*v);};
    const m=layout.wraith,fit=Math.min(layout.bodySize[0]/m.width,layout.bodySize[1]/m.height);
    const nearest=centreOffset-m.width*fit/2,origin={x:96,y:200};
    const sprite=document.createElement('canvas');sprite.width=512;sprite.height=400;const paint=sprite.getContext('2d');
    const mesh=document.createElement('canvas');mesh.width=512;mesh.height=400;const mc=mesh.getContext('2d');let cached=null;
    function stateAt(age){
        return{age,visible:age<layout.durationMs,falling:age<0,fold:smooth(age/layout.foldMs),peel:smooth((age-80)/130),
            shroudAlpha:age<0?1:1-smooth((age-70)/170),
            eyePulse:age>=100&&age<170?Math.sin((age-100)/70*Math.PI)**2:0,
            bodyWidth:layout.bodySize[0],bodyHeight:layout.bodySize[1],centreOffset,nearest,durationMs:layout.durationMs};
    }
    function point(sx,sy,ms,age){
        const s=stateAt(age),v=clamp((sy-m.bounds[1])/m.height),phase=ms/1600*Math.PI*2;
        const x=centreOffset+(sx-m.centre[0])*fit,y=(sy-m.bounds[3])*fit+layout.bodySize[1]/2;
        const wave=Math.sin(phase-v*6)*1.6*v*v;
        const lower=smooth((v-0.22)/0.65),compression=1-s.fold*(0.18+0.4*lower);
        const u=(x-nearest)*compression+nearest*(1-s.fold)+wave;
        return{x:u+s.peel*(8+v*9),y:y*(1-0.08*s.fold*lower)+Math.sin(v*11+phase)*3*s.fold*v*(1-v)};
    }
    function triangle(ctx,source,destination){
        const[s0,s1,s2]=source,[d0,d1,d2]=destination;
        const ux=s1.x-s0.x,uy=s1.y-s0.y,vx=s2.x-s0.x,vy=s2.y-s0.y,det=ux*vy-uy*vx;
        const dx1=d1.x-d0.x,dy1=d1.y-d0.y,dx2=d2.x-d0.x,dy2=d2.y-d0.y;
        const a=(dx1*vy-dx2*uy)/det,b=(dy1*vy-dy2*uy)/det,c=(ux*dx2-vx*dx1)/det,d=(ux*dy2-vx*dy1)/det;
        const centre={x:(d0.x+d1.x+d2.x)/3,y:(d0.y+d1.y+d2.y)/3};
        ctx.save();ctx.beginPath();destination.forEach((p,i)=>{const len=Math.hypot(p.x-centre.x,p.y-centre.y)||1,x=p.x+(p.x-centre.x)/len*0.18,y=p.y+(p.y-centre.y)/len*0.18;if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);});
        ctx.closePath();ctx.clip();ctx.transform(a,b,c,d,d0.x-a*s0.x-c*s0.y,d0.y-b*s0.x-d*s0.y);ctx.drawImage(images.wraith,0,0);ctx.restore();
    }
    function drawShroud(ctx,ms,age,s){
        if(s.shroudAlpha<=0)return;
        mc.setTransform(1,0,0,1,0,0);mc.clearRect(0,0,512,400);mc.translate(origin.x,origin.y);mc.scale(2,2);
        const cols=8,rows=14,vertices=[];
        for(let row=0;row<=rows;row++)for(let col=0;col<=cols;col++){
            const source={x:576*col/cols,y:576*row/rows};vertices.push({source,destination:point(source.x,source.y,ms,age)});
        }
        for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
            const n=row*(cols+1)+col,q=[vertices[n],vertices[n+1],vertices[n+cols+1],vertices[n+cols+2]];
            for(const ids of [[0,1,3],[0,3,2]])triangle(mc,ids.map(i=>q[i].source),ids.map(i=>q[i].destination));
        }
        ctx.save();ctx.globalAlpha=s.shroudAlpha;ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(mesh,0,0);ctx.restore();
        if(s.eyePulse>0){
            ctx.save();ctx.globalAlpha=s.eyePulse*0.9;ctx.fillStyle='#c7f9ff';ctx.shadowColor='#82d8ea';ctx.shadowBlur=3;
            for(const[x,y]of layout.eyes){const p=point(x,y,ms,age);ctx.beginPath();ctx.ellipse(p.x,p.y,1.2,0.9,0,0,Math.PI*2);ctx.fill();}ctx.restore();
        }
    }
    function component(ctx,key,x,y,width,alpha,rotation=0,squash=1,flip=1){
        if(alpha<=0||width<=0)return;const c=layout.components[key],f=width/c.width;
        ctx.save();ctx.translate(x,y);ctx.rotate(rotation);ctx.scale(flip,squash);ctx.globalAlpha*=alpha;
        ctx.drawImage(images[key],-c.centre[0]*f,-c.centre[1]*f,c.size[0]*f,c.size[1]*f);ctx.restore();
    }
    function envelope(age,start,end){return smooth((age-start)/60)*(1-smooth((age-(end-180))/180));}
    function drawWisps(ctx,age){
        const width=layout.bodySize[0],q=clamp((age-70)/550);
        component(ctx,'ribbon',22+65*q,-5-9*q,width*(0.48+0.55*q),envelope(age,75,650)*0.8,-0.17-0.1*q,0.7);
        component(ctx,'hook',22+38*q,-14-17*q,width*0.22,envelope(age,95,610)*0.72,-0.3-0.22*q);
        component(ctx,'scrap',34+51*q,12-15*q,width*(0.28+0.04*q),envelope(age,110,660)*0.82,0.18+0.35*q);
        for(let i=0;i<5;i++){
            const t=(age-110-i*17)/(350+i*30);if(t<=0||t>=1)continue;
            component(ctx,'fleck',22+i*12+32*t,-26+i*11-15*t,(10+i%3*2)*(1-0.45*t),Math.sin(t*Math.PI)**1.2*0.6,-0.25+t*0.6+i*0.2);
        }
    }
    function spriteAt(ms,age){
        const key=ms+':'+age;if(cached===key)return sprite;cached=key;
        const s=stateAt(age);paint.clearRect(0,0,512,400);if(!s.visible)return sprite;
        paint.save();paint.translate(origin.x,origin.y);paint.scale(2,2);drawShroud(paint,ms,age,s);if(age>=0)drawWisps(paint,age);paint.restore();return sprite;
    }
    function draw(ctx,x,centreY,ms,age,direction,scale=1){
        ctx.save();ctx.translate(x,centreY);ctx.scale(direction,1);
        ctx.drawImage(spriteAt(ms,age),-origin.x/2*scale,-origin.y/2*scale,256*scale,200*scale);ctx.restore();return stateAt(age);
    }
    return{draw,stateAt,point,envelope};
};
