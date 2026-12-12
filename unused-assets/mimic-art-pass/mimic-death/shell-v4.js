// Ending revision: accepted rigid shell/supports with a relaxed ajar lid and new painted limp tongue.
window.createMimicDeathShellV4=function createMimicDeathShellV4(images,xp=1){
    const growth=Math.pow(1.05,xp-1),width=158.625*growth,height=119.25*growth,f=height/300,speed=675*growth,ground=1054;
    const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
    const boundary=[[0,0],[448,0],[448,338],[403,343],[386,345],[365,351],[348,357],[331,358],[317,366],[307,379],[270,384],[240,388],[200,385],[160,386],[112,380],[99,373],[88,366],[65,361],[53,359],[39,354],[0,354]];
    function woodPath(ctx){ctx.moveTo(...boundary[0]);for(const p of boundary.slice(1))ctx.lineTo(...p);ctx.closePath();}
    const body={};for(const key of ['closed','ajar']){const c=document.createElement('canvas');c.width=c.height=448;const ctx=c.getContext('2d');ctx.beginPath();woodPath(ctx);ctx.clip();ctx.drawImage(images[key],0,0);body[key]=c;}
    const specs=[{key:'frontLeft',x0:0,x1:114,root:[72,363],contact:[84.3,418]},{key:'backLeft',x0:114,x1:224,root:[141,379],contact:[140.884615,407]},{key:'frontRight',x0:224,x1:344,root:[309,365],contact:[308.588235,420]},{key:'backRight',x0:344,x1:448,root:[373,349],contact:[371.95,410]}];
    for(const part of specs){const c=document.createElement('canvas');c.width=part.x1-part.x0;c.height=100;const ctx=c.getContext('2d');ctx.translate(-part.x0,-330);ctx.beginPath();ctx.rect(0,0,448,448);woodPath(ctx);ctx.clip('evenodd');ctx.drawImage(images.closed,0,0);part.image=c;part.offset=(part.contact[0]-224)*f;part.floor=ground+(part.contact[1]-420)*f;}
    // Follow the painted bronze/wood edge, separating the flesh in its scalloped support sockets.
    const woodBoundary=[[0,0],[448,0],[448,330],[404,338],[396,344],[384,347],[376,347],[368,349],[360,353],[352,358],[344,367],[336,367],[328,364],[320,363],[312,363],[304,360],[296,360],[288,364],[280,367],[276,374],[272,380],[128,380],[120,378],[112,368],[104,363],[96,363],[88,363],[80,362],[72,361],[56,361],[49,352],[44,344],[0,344]];
    const wood=document.createElement('canvas');wood.width=wood.height=448;const wc=wood.getContext('2d');wc.beginPath();woodBoundary.forEach((p,i)=>i?wc.lineTo(...p):wc.moveTo(...p));wc.closePath();wc.clip();wc.drawImage(images.closed,0,0);
    const ajarWood=document.createElement('canvas');ajarWood.width=ajarWood.height=448;const aw=ajarWood.getContext('2d');aw.beginPath();woodBoundary.forEach((p,i)=>i?aw.lineTo(...p):aw.moveTo(...p));aw.closePath();aw.clip();aw.drawImage(images.ajar,0,0);
    // The upper lip overlaps the tongue root, so its attachment disappears inside the mouth.
    const lip=document.createElement('canvas');lip.width=lip.height=448;const lc=lip.getContext('2d');lc.beginPath();[[0,0],[448,0],[448,248],[408,253],[340,244],[240,247],[100,250],[39,253],[0,246]].forEach((p,i)=>i?lc.lineTo(...p):lc.moveTo(...p));lc.closePath();lc.clip();lc.drawImage(images.ajar,0,0);
    const tongue=document.createElement('canvas');tongue.width=128;tongue.height=300;tongue.getContext('2d').drawImage(images.tongue,30,350,720,1580,0,0,128,300);
    function tonguePoint(p,s){const v=p.y/300,u=s.tongueDrop||0;return{x:134+(p.x/128-.5)*60*(.86+.14*smooth(v/.18))-10*v+(s.tongueSwing||0)*v*v,y:238+98*Math.pow(v,.88)*(.18+.82*u)};}
    const underside=document.createElement('canvas');underside.width=underside.height=448;const uc=underside.getContext('2d');uc.drawImage(body.closed,0,0);uc.globalCompositeOperation='destination-out';uc.drawImage(wood,0,0);uc.globalCompositeOperation='source-over';
    function woodFloor(lean){const c=Math.cos(lean),n=Math.sin(lean);return Math.max(...woodBoundary.map(([x,y])=>((x-224)*n+(y-420)*c)*f));}
    function bodyPoint(p,s){const x=(p.x-224)*f,y=(p.y-420)*f,c=Math.cos(s.lean),n=Math.sin(s.lean);return{x:s.x+s.bodyX+x*c-y*n,y:s.bottomY+s.bodyY+x*n+y*c};}
    function limbPoint(i,p,s){const part=specs[i],q=bodyPoint({x:p.x+part.x0,y:p.y+330},s),contact=bodyPoint({x:part.contact[0],y:part.contact[1]},s),w=smooth((p.y+330-part.root[1])/(part.contact[1]-part.root[1])*(1+(s.curlPreserve||0))),toe=s.feet[i];return{x:q.x+(toe.x-contact.x)*w,y:q.y+(toe.y-contact.y)*w};}
    const canvas=document.createElement('canvas');canvas.width=800;canvas.height=500;const ctx=canvas.getContext('2d'),mesh=window.createBossDeathMesh(ctx),origin={x:400,y:420};let cached=null;
    function spriteAt(s){if(cached===s.ms)return canvas;cached=s.ms;ctx.clearRect(0,0,800,500);
        // Deformation varies only along y; extra horizontal subdivisions add no shape detail.
        for(const i of [1,3,0,2]){const part=specs[i];ctx.globalAlpha=s.limbAlpha[i];mesh(part.image,p=>{const q=limbPoint(i,p,s);return{x:origin.x+(q.x-s.x)*2,y:origin.y+(q.y-s.bottomY)*2};},[part.root[0]-part.x0,part.root[1]-330],1,16);ctx.globalAlpha=1;}
        ctx.save();ctx.translate(origin.x+s.bodyX*2,origin.y+s.bodyY*2);ctx.rotate(s.lean);ctx.scale(f*2,f*2);ctx.save();ctx.globalAlpha=1-smooth((s.stripWithdraw-.65)/.35);ctx.drawImage(underside,-224,-420-8*s.stripWithdraw);ctx.restore();const slack=s.slack||0;
        ctx.globalAlpha=1-slack;ctx.drawImage(wood,-224,-420);ctx.globalAlpha=slack;ctx.drawImage(ajarWood,-224,-420);ctx.globalAlpha=1;
        if(s.tongueDrop>0){ctx.globalAlpha=smooth(s.tongueDrop*5);mesh(tongue,p=>{const q=tonguePoint(p,s);return{x:q.x-224,y:q.y-420};},[64,0],2,20);ctx.globalAlpha=slack;ctx.drawImage(lip,-224,-420);ctx.globalAlpha=1;}
        ctx.restore();return canvas;
    }
    function draw(target,x,y,s,scale=1,guides=false){
        target.save();target.translate(x,y);target.scale(scale,scale);target.drawImage(spriteAt(s),-200,-210,400,250);
        if(guides){for(const foot of s.feet){target.fillStyle=foot.planted?'#d5bd7d':'#bb85d5';target.beginPath();target.arc(foot.x-s.x,foot.y-s.bottomY,1.8,0,Math.PI*2);target.fill();}}target.restore();
    }
    function measure(s){spriteAt(s);const a=ctx.getImageData(0,0,800,500).data;let left=800,top=500,right=0,bottom=0;for(let y=0;y<500;y++)for(let x=0;x<800;x++)if(a[(y*800+x)*4+3]>16){left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x+1);bottom=Math.max(bottom,y+1);}return{left:(left-origin.x)/2,top:(top-origin.y)/2,right:(right-origin.x)/2,bottom:(bottom-origin.y)/2,clipped:left===0||top===0||right===800||bottom===500};}
    return{draw,measure,bodyPoint,limbPoint,tonguePoint,woodFloor,specs,width,height,speed,growth,xp};
};
