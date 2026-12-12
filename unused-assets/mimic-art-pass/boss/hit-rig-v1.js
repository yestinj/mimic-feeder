// Standalone hit variant of the accepted flight rig; original rig remains unchanged.
// Standalone rig. Logical travel stays separate from decorative wing/limb motion.
window.createBossHitRig = function createBossHitRig(images,L,timeline){
    const clamp=v=>Math.max(0,Math.min(1,v)),smooth=v=>{v=clamp(v);return v*v*(3-2*v);};
    const canvas=document.createElement('canvas');canvas.width=960;canvas.height=720;const ctx=canvas.getContext('2d'),origin={x:480,y:240};let cached=null;
    const bf=L.bodyHeight/L.parts.body.height;
    function stateAt(ms,options={}){
        const realMs=ms,hit=timeline.stateAt(ms);ms=hit.travelMs;
        const initial=options.initialDirection||1,half=L.logicalFrameWidth/2,span=1920-2*half,t=Math.max(0,ms-L.hoverMs)/1000;
        const p=(((span/2+initial*L.speed*t)%(2*span))+2*span)%(2*span),hover=options.hover||ms<L.hoverMs;
        const x=hover?960:half+(p<=span?p:2*span-p),direction=p<span?initial:-initial;
        const firstTurn=L.hoverMs+span/2/L.speed*1000,turnPeriod=span/L.speed*1000;
        let soft=initial;for(let at=firstTurn;at<ms+L.turnBlendMs;at+=turnPeriod)soft*=1-2*smooth((ms-at+L.turnBlendMs/2)/L.turnBlendMs);
        const move=options.hover?0:smooth((ms-L.hoverMs)/180),phase=realMs/L.wingbeatMs*Math.PI*2;
        return{ms:realMs,travelMs:ms,hit,phase,x,direction,firstTurn,stage:hit.active?'hit':hover?'hover':Math.abs(ms-firstTurn)<150?'turn':'flight',bank:0.038*soft*move,legTrail:-soft*move*1.5,
            bob:3.2*Math.cos(phase-0.35)-4.5*hit.recoil,edgeLeft:clamp((x-59)/145),edgeRight:clamp((1920-x-68)/145),hover:!!options.hover,initialDirection:initial};
    }
    function triangle(image,source,destination){
        const[s0,s1,s2]=source,[d0,d1,d2]=destination,ux=s1.x-s0.x,uy=s1.y-s0.y,vx=s2.x-s0.x,vy=s2.y-s0.y,det=ux*vy-uy*vx;
        const dx1=d1.x-d0.x,dy1=d1.y-d0.y,dx2=d2.x-d0.x,dy2=d2.y-d0.y,a=(dx1*vy-dx2*uy)/det,b=(dy1*vy-dy2*uy)/det,c=(ux*dx2-vx*dx1)/det,d=(ux*dy2-vx*dy1)/det;
        const centre={x:(d0.x+d1.x+d2.x)/3,y:(d0.y+d1.y+d2.y)/3};ctx.save();ctx.beginPath();destination.forEach((p,i)=>{const len=Math.hypot(p.x-centre.x,p.y-centre.y)||1,x=p.x+(p.x-centre.x)/len*0.2,y=p.y+(p.y-centre.y)/len*0.2;if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);});ctx.closePath();ctx.clip();ctx.transform(a,b,c,d,d0.x-a*s0.x-c*s0.y,d0.y-b*s0.x-d*s0.y);ctx.drawImage(image,0,0);ctx.restore();
    }
    function mesh(image,deform,root,cols=8,rows=10){
        const xs=Array.from({length:cols+1},(_,i)=>image.width*i/cols),ys=Array.from({length:rows+1},(_,i)=>image.height*i/rows);
        if(root){xs.push(root[0]);ys.push(root[1]);xs.sort((a,b)=>a-b);ys.sort((a,b)=>a-b);}
        const points=[];for(const y of ys)for(const x of xs){const source={x,y};points.push({source,destination:deform(source)});}
        for(let row=0;row<ys.length-1;row++)for(let col=0;col<xs.length-1;col++){
            const n=row*xs.length+col,q=[points[n],points[n+1],points[n+xs.length],points[n+xs.length+1]];
            for(const ids of [[0,1,3],[0,3,2]])triangle(image,ids.map(i=>q[i].source),ids.map(i=>q[i].destination));
        }
    }
    function wingPoint(key,p,s){
        const m=L.parts[key],side=key==='leftWing'?-1:1,dx0=p.x-m.root[0],dy0=p.y-m.root[1];
        const reach=side<0?m.root[0]-m.bounds[0]:m.bounds[2]-m.root[0],f=L.wingSpan/reach;
        const span=clamp(Math.abs(dx0)/reach),theta=s.phase-L.wingtipLag*span,phi=theta+0.25*Math.sin(theta),stroke=(1-Math.cos(phi))/2;
        const recovery=Math.max(0,-Math.sin(theta)),fold=1-0.18*recovery*span,angle=side*0.43*stroke;
        const edge=side<0?s.edgeLeft:s.edgeRight,x=dx0*f*fold*edge,y=dy0*f*(1-0.07*recovery*span);
        const px=x*Math.cos(angle)-y*Math.sin(angle)*edge,py=x*Math.sin(angle)+y*Math.cos(angle)+Math.sin(theta-1.2*span)*1.8*span*span;
        const brace=-side*0.10*s.hit.recoil,c=Math.cos(brace),q=Math.sin(brace),narrow=1-0.06*s.hit.recoil*span;
        return{x:L.mounts[key][0]+(px*c-py*q)*narrow,y:L.mounts[key][1]+px*q+py*c};
    }
    function bodyPoint(p,s){
        const x=(p.x-L.bodyAnchor[0])*bf,y=(p.y-L.bodyAnchor[1])*bf;
        const leg=smooth((p.y-385)/185),arm=clamp((Math.abs(p.x-330)-80)/150)*smooth((p.y-200)/150)*(1-leg);
        const r=s.hit.recoil,hand=smooth((Math.abs(p.x-330)-92)/120)*smooth((p.y-210)/95)*(1-leg),side=Math.sign(p.x-330);
        const chest=(1-smooth(Math.abs(p.y-280)/150))*(1-smooth(Math.abs(p.x-330)/130));
        return{x:x+side*11*r*hand+x*0.025*r*chest+leg*(s.legTrail+Math.sin(s.phase-0.8)*1.8)+arm*Math.sin(s.phase-0.65)*1.1,
            y:y-3*r*hand-2*r*chest+leg*Math.sin(s.phase-0.55)*1.7+arm*Math.cos(s.phase-0.7)*1.1};
    }
    function spriteAt(s){
        const key=[s.ms,s.x,s.bank,s.hover,L.normalization].join(':');if(cached===key)return canvas;cached=key;
        ctx.clearRect(0,0,canvas.width,canvas.height);ctx.save();ctx.translate(origin.x,origin.y);ctx.scale(2*L.normalization,2*L.normalization);ctx.translate(0,s.bob);ctx.rotate(s.bank);
        for(const key of ['leftWing','rightWing'])mesh(images[key],p=>wingPoint(key,p,s),L.parts[key].root);
        mesh(images.body,p=>bodyPoint(p,s),null,10,14);ctx.restore();return canvas;
    }
    function draw(target,x,y,s,scale=1){target.drawImage(spriteAt(s),x-origin.x/2*scale,y-origin.y/2*scale,canvas.width/2*scale,canvas.height/2*scale);}
    function measure(s){const image=spriteAt(s),pixels=ctx.getImageData(0,0,image.width,image.height).data;let x0=image.width,y0=image.height,x1=0,y1=0;for(let y=0;y<image.height;y++)for(let x=0;x<image.width;x++)if(pixels[(y*image.width+x)*4+3]>16){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x+1);y1=Math.max(y1,y+1);}return{left:(x0-origin.x)/2,top:(y0-origin.y)/2,right:(x1-origin.x)/2,bottom:(y1-origin.y)/2,width:(x1-x0)/2,height:(y1-y0)/2,clipped:x0===0||y0===0||x1===image.width||y1===image.height};}
    return{stateAt,draw,measure,wingPoint,bodyPoint};
};
