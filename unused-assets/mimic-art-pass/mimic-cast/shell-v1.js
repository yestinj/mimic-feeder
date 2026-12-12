// Separate casting shell: rigid approved chest, flexible supports and a brief mouth-light spill. All painted pixels come from the accepted closed/ajar frames.
window.createMimicCastShell=function createMimicCastShell(images,xp=1){
    const growth=Math.pow(1.05,xp-1),width=158.625*growth,height=119.25*growth,f=height/300,speed=675*growth,ground=1054;
    const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
    const boundary=[[0,0],[448,0],[448,338],[403,343],[386,345],[365,351],[348,357],[331,358],[317,366],[307,379],[270,384],[240,388],[200,385],[160,386],[112,380],[99,373],[88,366],[65,361],[53,359],[39,354],[0,354]];
    function woodPath(ctx){ctx.moveTo(...boundary[0]);for(const p of boundary.slice(1))ctx.lineTo(...p);ctx.closePath();}
    const body={};for(const key of ['closed','ajar']){const c=document.createElement('canvas');c.width=c.height=448;const ctx=c.getContext('2d');ctx.beginPath();woodPath(ctx);ctx.clip();ctx.drawImage(images[key],0,0);body[key]=c;}
    const specs=[{key:'frontLeft',x0:0,x1:114,root:[72,363],contact:[84.3,418]},{key:'backLeft',x0:114,x1:224,root:[141,379],contact:[140.884615,407]},{key:'frontRight',x0:224,x1:344,root:[309,365],contact:[308.588235,420]},{key:'backRight',x0:344,x1:448,root:[373,349],contact:[371.95,410]}];
    for(const part of specs){const c=document.createElement('canvas');c.width=part.x1-part.x0;c.height=100;const ctx=c.getContext('2d');ctx.translate(-part.x0,-330);ctx.beginPath();ctx.rect(0,0,448,448);woodPath(ctx);ctx.clip('evenodd');ctx.drawImage(images.closed,0,0);part.image=c;part.offset=(part.contact[0]-224)*f;part.floor=ground+(part.contact[1]-420)*f;}
    const lit=document.createElement('canvas');lit.width=lit.height=448;const lc=lit.getContext('2d');
    function castBody(s){const image=s.castHeld||s.direction!==0||s.airborne?body.ajar:body.closed;if(!(s.castLight>0))return image;lc.clearRect(0,0,448,448);lc.drawImage(image,0,0);lc.save();lc.beginPath();lc.ellipse(224,266,166,25,0,0,Math.PI*2);lc.clip();lc.globalCompositeOperation='source-atop';const g=lc.createRadialGradient(224,266,4,224,266,150);g.addColorStop(0,'rgba(203,171,255,'+(.48*s.castLight)+')');g.addColorStop(.5,'rgba(149,103,202,'+(.28*s.castLight)+')');g.addColorStop(1,'rgba(91,53,137,0)');lc.fillStyle=g;lc.fillRect(45,240,360,55);lc.restore();return lit;}
    function bodyPoint(p,s){const x=(p.x-224)*f,y=(p.y-420)*f,c=Math.cos(s.lean),n=Math.sin(s.lean);return{x:s.x+s.bodyX+x*c-y*n,y:s.bottomY+s.bodyY+x*n+y*c};}
    function limbPoint(i,p,s){const part=specs[i],q=bodyPoint({x:p.x+part.x0,y:p.y+330},s),contact=bodyPoint({x:part.contact[0],y:part.contact[1]},s),w=smooth((p.y+330-part.root[1])/(part.contact[1]-part.root[1])*(1+(s.curlPreserve||0))),toe=s.feet[i];return{x:q.x+(toe.x-contact.x)*w,y:q.y+(toe.y-contact.y)*w};}
    const canvas=document.createElement('canvas');canvas.width=800;canvas.height=500;const ctx=canvas.getContext('2d'),mesh=window.createBossDeathMesh(ctx),origin={x:400,y:420};let cached=null;
    function spriteAt(s){if(cached===s.ms)return canvas;cached=s.ms;ctx.clearRect(0,0,800,500);
        // Deformation varies only along y; extra horizontal subdivisions add no shape detail.
        for(const i of [1,3,0,2]){const part=specs[i];mesh(part.image,p=>{const q=limbPoint(i,p,s);return{x:origin.x+(q.x-s.x)*2,y:origin.y+(q.y-s.bottomY)*2};},[part.root[0]-part.x0,part.root[1]-330],1,16);}
        ctx.save();ctx.translate(origin.x+s.bodyX*2,origin.y+s.bodyY*2);ctx.rotate(s.lean);ctx.scale(f*2,f*2);ctx.drawImage(castBody(s),-224,-420);ctx.restore();return canvas;
    }
    function draw(target,x,y,s,scale=1,guides=false){
        target.save();target.translate(x,y);target.scale(scale,scale);target.drawImage(spriteAt(s),-200,-210,400,250);
        if(guides){for(const foot of s.feet){target.fillStyle=foot.planted?'#d5bd7d':'#bb85d5';target.beginPath();target.arc(foot.x-s.x,foot.y-s.bottomY,1.8,0,Math.PI*2);target.fill();}}target.restore();
    }
    function measure(s){spriteAt(s);const a=ctx.getImageData(0,0,800,500).data;let left=800,top=500,right=0,bottom=0;for(let y=0;y<500;y++)for(let x=0;x<800;x++)if(a[(y*800+x)*4+3]>16){left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x+1);bottom=Math.max(bottom,y+1);}return{left:(left-origin.x)/2,top:(top-origin.y)/2,right:(right-origin.x)/2,bottom:(bottom-origin.y)/2,clipped:left===0||top===0||right===800||bottom===500};}
    return{draw,measure,bodyPoint,limbPoint,specs,width,height,speed,growth,xp};
};
