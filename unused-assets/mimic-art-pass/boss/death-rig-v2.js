// V2: contained ember flare and outward ash eruption, retaining the V1 collapse. Reuses the accepted hit/flight geometry and painted layers.
window.createBossDeathRig=function createBossDeathRig(images,L,profile){
    const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x);},at=1100,offset=profile.offset;
    const timeline=window.createBossHitTimeline(profile.priorHit?[at+offset-250]:[]),base=window.createBossHitRig(images,L,timeline);
    const canvas=document.createElement('canvas');canvas.width=960;canvas.height=840;const ctx=canvas.getContext('2d'),origin={x:480,y:240},mesh=window.createBossDeathMesh(ctx);
    const mask=document.createElement('canvas');mask.width=960;mask.height=840;const mc=mask.getContext('2d');let cached='';
    const litBody=document.createElement('canvas');litBody.width=litBody.height=627;const lc=litBody.getContext('2d');
    const charred=document.createElement('canvas');charred.width=charred.height=627;const cc=charred.getContext('2d');cc.drawImage(images.body,0,0);cc.globalCompositeOperation='source-atop';cc.fillStyle='rgba(44,37,31,.72)';cc.fillRect(0,0,627,627);
    const hash=(x,y)=>{const n=Math.sin(x*127.1+y*311.7+78.15)*43758.5453;return n-Math.floor(n);};
    function noise(x,y){const ix=Math.floor(x),iy=Math.floor(y),fx=smooth(x-ix),fy=smooth(y-iy);return(hash(ix,iy)*(1-fx)+hash(ix+1,iy)*fx)*(1-fy)+(hash(ix,iy+1)*(1-fx)+hash(ix+1,iy+1)*fx)*fy;}
    const tiles=[];for(let y=0;y<840;y+=4)for(let x=0;x<960;x+=4){const central=1-smooth((Math.abs(x-origin.x)/2-24)/90);tiles.push({x,y,start:360+noise(x/28,y/28)*420+central*330});}
    function stateAt(ms,options={}){
        const age=ms-at,source=base.stateAt(Math.min(ms,at)+offset,options),live=timeline.stateAt(ms+offset),a=Math.max(0,age),t=Math.min(a,240);
        const pulse=smooth(a/50)*(1-smooth((a-95)/540)),fold=smooth((a-150)/750),phaseAge=t-t*t*t/(240*240)+t*t*t*t/(2*240*240*240);
        const phase=age<0?source.phase:(at+offset+phaseAge)/L.wingbeatMs*Math.PI*2,recoil=age<0?source.hit.recoil:live.recoil+1.4*pulse;
        const drop=58*smooth((a-180)/1120),s={...source,ms,age,phase,fold,pulse,hit:{...source.hit,recoil},drop,visible:age<2000,coreVisible:age<1100,
            bank:source.bank+0.14*smooth((a-170)/800),bob:3.2*Math.cos(phase-.35)-4.5*recoil-2.5*pulse+drop,
            leftCollapse:smooth((a-125)/520),rightCollapse:smooth((a-235)/620),heat:smooth((a-380)/190)*(1-smooth((a-650)/90)),flare:smooth((a-610)/25)*(1-smooth((a-655)/85)),stage:age<0?'flight':age<180?'final recoil':age<550?'wings buckle':age<670?'ember flare':age<1100?'ash eruption':age<2000?'last embers':'gone'};
        return s;
    }
    function wingPoint(key,p,s){
        const q=base.wingPoint(key,p,s),mount=L.mounts[key],m=L.parts[key],side=key==='leftWing'?-1:1,reach=side<0?m.root[0]-m.bounds[0]:m.bounds[2]-m.root[0];
        const span=clamp(Math.abs(p.x-m.root[0])/reach),fold=key==='leftWing'?s.leftCollapse:s.rightCollapse,angle=side*.85*fold*(.45+.55*span),x=q.x-mount[0],y=q.y-mount[1],c=Math.cos(angle),n=Math.sin(angle);
        if(fold===0)return q;
        return{x:mount[0]+(x*c-y*n)*(1-.55*fold*span),y:mount[1]+x*n+y*c+5*fold*span*span};
    }
    function bodyPoint(p,s){const q=base.bodyPoint(p,s),leg=smooth((p.y-385)/185),hand=smooth((Math.abs(p.x-330)-92)/120)*smooth((p.y-210)/95)*(1-leg);return{x:q.x-Math.sign(p.x-330)*16*s.fold*hand,y:q.y+s.fold*(5*leg+5*hand+3*(1-smooth((p.y-180)/60)))};}
    function transform(p,s){const c=Math.cos(s.bank),n=Math.sin(s.bank);return{x:(p.x*c-p.y*n)*L.normalization,y:(p.x*n+p.y*c+s.bob)*L.normalization};}
    function heatedBody(s){
        if(s.heat===0&&s.flare===0)return images.body;
        lc.clearRect(0,0,627,627);lc.drawImage(images.body,0,0);lc.globalCompositeOperation='source-atop';
        const strength=.72*s.heat+.28*s.flare,g=lc.createRadialGradient(340,245,10,340,245,125);
        g.addColorStop(0,'rgba(255,201,105,'+(.72*strength)+')');g.addColorStop(.35,'rgba(231,100,29,'+(.6*strength)+')');g.addColorStop(1,'rgba(190,49,10,0)');lc.fillStyle=g;lc.fillRect(200,100,280,300);
        for(const [width,alpha]of [[14,.22],[5,.9]]){lc.lineWidth=width;lc.lineJoin='round';lc.strokeStyle='rgba(255,190,85,'+(alpha*strength)+')';lc.beginPath();lc.moveTo(345,211);lc.lineTo(336,238);lc.lineTo(343,258);lc.lineTo(333,290);lc.moveTo(336,238);lc.lineTo(310,228);lc.lineTo(293,238);lc.moveTo(343,258);lc.lineTo(370,249);lc.lineTo(384,222);lc.moveTo(338,273);lc.lineTo(312,283);lc.stroke();}
        const eye=lc.createRadialGradient(405,127,1,405,127,10);eye.addColorStop(0,'rgba(255,238,171,'+strength+')');eye.addColorStop(.3,'rgba(255,147,45,'+(.9*strength)+')');eye.addColorStop(1,'rgba(248,80,10,0)');lc.fillStyle=eye;lc.fillRect(394,116,22,22);lc.globalCompositeOperation='source-over';return litBody;
    }
    const debris=[];
    for(const key of ['leftWing','rightWing'])for(let i=0;i<13;i++){
        const left=key==='leftWing',u=i/12,x=left?125+u*365:500-u*365,y=230+hash(i,left?2:3)*130;
        debris.push({key,p:{x,y},born:470+i*24+(left?0:95),life:650+hash(i,4)*210,size:2+hash(i,5)*3.2,seed:i+(left?0:30)});
    }
    for(let i=0;i<12;i++)debris.push({key:'body',p:{x:250+hash(i,6)*170,y:90+hash(i,7)*415},born:880+i*23,life:490+hash(i,8)*200,size:2.2+hash(i,9)*3.5,seed:i+60});
    const eruption=Array.from({length:18},(_,i)=>({key:'body',p:{x:255+hash(i,24)*150,y:155+hash(i,25)*310},born:670+i*3,life:750+hash(i,26)*260,size:2.8+hash(i,27)*3,seed:i+100,angle:i/18*Math.PI*2+.17}));
    function eruptionState(d,age,options){
        const u=(age-d.born)/d.life;if(u<=0||u>=1)return null;
        const birth=stateAt(at+d.born,options),q=transform(bodyPoint(d.p,birth),birth),dx=Math.cos(d.angle)*(70+hash(d.seed,28)*45),dy=Math.sin(d.angle)*(45+hash(d.seed,29)*40);
        const available=dx<0?birth.x+q.x-14:1906-birth.x-q.x,rx=Math.sign(dx)*Math.min(Math.abs(dx),Math.max(0,available)),ry=dy<0?-Math.min(-dy,Math.max(0,L.visualAnchorY+q.y-80)):dy;
        const travel=1-Math.exp(-4*u);return{x:q.x+rx*travel,y:q.y+ry*travel+24*u*u,size:d.size*(1-.55*u),alpha:smooth(u/.025)*(1-smooth((u-.35)/.65)),angle:(hash(d.seed,30)-.5)*8*u,heat:1-smooth(u/.24),u};
    }
    function drawEruption(s,options){
        for(const d of eruption){const f=eruptionState(d,s.age,options);if(!f)continue;ctx.save();ctx.translate(origin.x+f.x*2,origin.y+f.y*2);ctx.rotate(f.angle);ctx.scale(f.size*2*(.55+hash(d.seed,38)*.55),f.size*2);ctx.globalAlpha=f.alpha;ctx.beginPath();ctx.moveTo(-.9,-.25);ctx.lineTo(-.2,-.75);ctx.lineTo(.8,-.3);ctx.lineTo(.6,.45);ctx.lineTo(-.35,.7);ctx.closePath();ctx.clip();ctx.drawImage(charred,d.p.x-25,d.p.y-25,50,50,-1,-1,2,2);ctx.globalCompositeOperation='source-atop';const edge=ctx.createLinearGradient(-1,-1,.5,.5);edge.addColorStop(0,'rgba(242,132,49,'+(.3*f.heat)+')');edge.addColorStop(.45,'rgba(202,85,26,'+(.06*f.heat)+')');edge.addColorStop(1,'rgba(202,85,26,0)');ctx.fillStyle=edge;ctx.fillRect(-1,-1,2,2);ctx.globalCompositeOperation='source-over';ctx.strokeStyle='rgba(255,166,75,'+(.55*f.heat)+')';ctx.lineWidth=.09;ctx.beginPath();ctx.moveTo(-.9,-.25);ctx.lineTo(-.2,-.75);ctx.lineTo(.8,-.3);ctx.stroke();ctx.restore();}
        for(let i=0;i<8;i++){const born=675+i*9,life=780+hash(i,32)*280,u=(s.age-born)/life;if(u<=0||u>=1)continue;const birth=stateAt(at+born,options),q=transform(bodyPoint({x:300+hash(i,33)*80,y:210+hash(i,34)*110},birth),birth),angle=i/8*Math.PI*2+.3,travel=1-Math.exp(-3*u),dx=Math.cos(angle)*(55+hash(i,35)*35),dy=Math.sin(angle)*42,available=dx<0?birth.x+q.x-14:1906-birth.x-q.x,x=q.x+Math.sign(dx)*Math.min(Math.abs(dx),Math.max(0,available))*travel,y=q.y+dy*travel+30*u*u,size=(3.4+hash(i,36)*1.2)*(1-.75*u);ctx.save();ctx.globalAlpha=smooth(u/.02)*Math.pow(1-u,1.2);ctx.translate(origin.x+x*2,origin.y+y*2);ctx.rotate(angle+u*2);const f=size*2/78;ctx.drawImage(images.ember,-312*f,-301*f,627*f,627*f);ctx.restore();}
    }
    function fragmentState(d,age,options){const u=(age-d.born)/d.life;if(u<=0||u>=1)return null;const birth=stateAt(at+d.born,options),p=d.key==='body'?bodyPoint(d.p,birth):wingPoint(d.key,d.p,birth),q=transform(p,birth),seed=d.seed;return{x:q.x+(hash(seed,11)-.5)*48*u+Math.sin(u*5+seed)*4*u,y:q.y+18*u+32*u*u,size:d.size*(1-.48*u),alpha:smooth(u/.1)*(1-smooth((u-.3)/.7))*.85,angle:(hash(seed,12)-.5)*6*u};}
    function drawDebris(s,options){
        for(const d of debris){const f=fragmentState(d,s.age,options);if(!f)continue;ctx.save();ctx.translate(origin.x+f.x*2,origin.y+f.y*2);ctx.rotate(f.angle);ctx.scale(f.size*2,f.size*2);ctx.globalAlpha=f.alpha;ctx.fillStyle=d.seed%3===0?'#817466':'#49413b';ctx.beginPath();ctx.moveTo(-.8,-.25);ctx.lineTo(-.2,-.7);ctx.lineTo(.85,-.25);ctx.lineTo(.4,.6);ctx.lineTo(-.5,.4);ctx.closePath();ctx.fill();ctx.restore();}
        for(let i=0;i<7;i++){const born=760+i*83,life=590+hash(i,14)*80,u=(s.age-born)/life;if(u<=0||u>=1)continue;const birth=stateAt(at+born,options),p=transform(bodyPoint({x:270+hash(i,15)*120,y:190+hash(i,16)*190},birth),birth),x=p.x+(hash(i,17)-.5)*48*u,y=p.y-12*u+28*u*u,size=(3.3-i*.18)*(1-.65*u);ctx.save();ctx.globalAlpha=smooth(u/.08)*Math.pow(1-u,1.1);ctx.translate(origin.x+x*2,origin.y+y*2);ctx.rotate(i+u*2);const f=size*2/78;ctx.drawImage(images.ember,-312*f,-301*f,627*f,627*f);ctx.restore();}
    }
    function spriteAt(s,options={}){
        options={...options,initialDirection:s.initialDirection};
        const key=[s.ms,s.initialDirection,options.dissolve!==false].join(':');if(key===cached)return canvas;cached=key;ctx.clearRect(0,0,960,840);if(!s.visible)return canvas;
        if(s.coreVisible||options.dissolve===false){ctx.save();ctx.translate(origin.x,origin.y);ctx.scale(2*L.normalization,2*L.normalization);ctx.translate(0,s.bob);ctx.rotate(s.bank);for(const key of ['leftWing','rightWing'])mesh(images[key],p=>wingPoint(key,p,s),L.parts[key].root);mesh(options.dissolve===false?images.body:heatedBody(s),p=>bodyPoint(p,s),null,10,14);ctx.restore();
            if(s.age>=360&&options.dissolve!==false){ctx.globalCompositeOperation='source-atop';ctx.fillStyle='rgba(35,30,27,'+(.65*smooth((s.age-350)/500)*(1-.65*s.heat))+')';ctx.fillRect(0,0,960,840);mc.clearRect(0,0,960,840);mc.fillStyle='#fff';const centre=transform(bodyPoint({x:340,y:245},s),s);for(const tile of tiles){const distance=Math.hypot((tile.x-origin.x)/2-centre.x,(tile.y-origin.y)/2-centre.y),ruptureStart=670+distance/195*220+noise(tile.x/28,tile.y/28)*60;mc.globalAlpha=Math.max(smooth((s.age-tile.start)/180),smooth((s.age-ruptureStart)/65));mc.fillRect(tile.x,tile.y,4,4);}ctx.globalCompositeOperation='destination-out';ctx.filter='blur(2px)';ctx.drawImage(mask,0,0);ctx.filter='none';ctx.globalCompositeOperation='source-over';}
        }
        if(s.age>=0&&options.dissolve!==false){drawDebris(s,options);drawEruption(s,options);}return canvas;
    }
    function draw(target,x,y,s,scale=1,options={}){
        if(s.age<=0){base.draw(target,x,y,{...s,ms:s.ms+offset},scale);return;}
        target.drawImage(spriteAt(s,options),x-origin.x/2*scale,y-origin.y/2*scale,480*scale,420*scale);
    }
    function measure(s,options={}){spriteAt(s,options);const a=ctx.getImageData(0,0,960,840).data;let left=960,top=840,right=0,bottom=0,count=0;for(let y=0;y<840;y++)for(let x=0;x<960;x++)if(a[(y*960+x)*4+3]>16){left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x+1);bottom=Math.max(bottom,y+1);count++;}return{left:(left-origin.x)/2,top:(top-origin.y)/2,right:(right-origin.x)/2,bottom:(bottom-origin.y)/2,count,clipped:count>0&&(left===0||top===0||right===960||bottom===840)};}
    return{stateAt,draw,measure,wingPoint,bodyPoint,base,at,offset,debris,fragmentState,eruption,eruptionState,duration:2000};
};
