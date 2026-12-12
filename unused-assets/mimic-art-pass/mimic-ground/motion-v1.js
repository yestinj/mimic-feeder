// Standalone ground-motion study. All painted pixels come from the accepted closed/ajar frames.
window.createMimicGround=function createMimicGround(images,xp=1,steady=false){
    const growth=Math.pow(1.05,xp-1),width=158.625*growth,height=119.25*growth,f=height/300,speed=675*growth,ground=1054;
    const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
    const commands=steady?[[0,5000,1]]:[[0,500,0],[500,1300,1],[1300,2100,-1],[2100,2550,0],[2550,3150,-1],[3150,3750,1],[3750,5000,0]];
    function path(ms){let x=960,direction=0;for(const[a,b,d]of commands){x+=Math.max(0,Math.min(ms,b)-a)*speed*d/1000;if(ms>=a&&ms<b)direction=d;}return{x,direction,velocity:direction*speed};}
    const boundary=[[0,0],[448,0],[448,338],[403,343],[386,345],[365,351],[348,357],[331,358],[317,366],[307,379],[270,384],[240,388],[200,385],[160,386],[112,380],[99,373],[88,366],[65,361],[53,359],[39,354],[0,354]];
    function woodPath(ctx){ctx.moveTo(...boundary[0]);for(const p of boundary.slice(1))ctx.lineTo(...p);ctx.closePath();}
    const body={};for(const key of ['closed','ajar']){const c=document.createElement('canvas');c.width=c.height=448;const ctx=c.getContext('2d');ctx.beginPath();woodPath(ctx);ctx.clip();ctx.drawImage(images[key],0,0);body[key]=c;}
    const specs=[{key:'frontLeft',x0:0,x1:114,root:[72,363],contact:[84.3,418]},{key:'backLeft',x0:114,x1:224,root:[141,379],contact:[140.884615,407]},{key:'frontRight',x0:224,x1:344,root:[309,365],contact:[308.588235,420]},{key:'backRight',x0:344,x1:448,root:[373,349],contact:[371.95,410]}];
    for(const part of specs){const c=document.createElement('canvas');c.width=part.x1-part.x0;c.height=100;const ctx=c.getContext('2d');ctx.translate(-part.x0,-330);ctx.beginPath();ctx.rect(0,0,448,448);woodPath(ctx);ctx.clip('evenodd');ctx.drawImage(images.closed,0,0);part.image=c;part.offset=(part.contact[0]-224)*f;part.floor=ground+(part.contact[1]-420)*f;}
    const dt=2,frames=[],feet=specs.map(p=>({x:960+p.offset,y:p.floor,step:null})),reach=28*growth,duration=70,lift=7*growth;let lean=0,open=0,move=0,previousDirection=0;
    function toeAt(foot,t){if(!foot.step)return{x:foot.x,y:foot.y,planted:true,progress:0};const q=foot.step,u=clamp((t-q.at)/duration);return{x:q.from+(q.to-q.from)*smooth(u),y:foot.y-lift*Math.pow(Math.sin(Math.PI*u),2),planted:false,progress:u};}
    for(let ms=0;ms<=5000;ms+=dt){const p=path(ms),starting=p.direction!==0&&previousDirection===0;
        for(const foot of feet)if(foot.step&&ms>=foot.step.at+duration){foot.x=foot.step.to;foot.step=null;}
        let active=feet.filter(v=>v.step).length;
        for(const i of [0,3,1,2]){const foot=feet[i],rest=p.x+specs[i].offset,error=(rest-foot.x)*p.direction,home=Math.abs(rest-foot.x)>2*growth;
            if(!foot.step&&active<2&&((starting&&(i===0||i===3))||(p.direction!==0&&error>reach)||(p.direction===0&&home))){const future=path(ms+duration);foot.step={at:ms,from:foot.x,to:future.x+specs[i].offset+future.direction*reach*.85};active++;}}
        lean+=(p.direction*.012-lean)*(1-Math.exp(-dt/55));open+=((p.direction?1:0)-open)*(1-Math.exp(-dt/65));move+=((p.direction?1:0)-move)*(1-Math.exp(-dt/65));
        frames.push({...p,ms,lean,open,bodyX:-lean*85,bodyY:-.35*growth*move,feet:feet.map(v=>toeAt(v,ms)),xp,growth,width,height});previousDirection=p.direction;
    }
    function stateAt(ms){ms=Math.max(0,Math.min(5000,ms));const n=Math.floor(ms/dt),a=frames[n],b=frames[Math.min(n+1,frames.length-1)],u=(ms-a.ms)/dt,s={...a,ms};for(const key of ['x','lean','open','bodyX','bodyY'])s[key]=a[key]+(b[key]-a[key])*u;s.feet=a.feet.map((p,i)=>({...p,x:p.x+(b.feet[i].x-p.x)*u,y:p.y+(b.feet[i].y-p.y)*u}));return s;}
    function bodyPoint(p,s){const x=(p.x-224)*f,y=(p.y-420)*f,c=Math.cos(s.lean),n=Math.sin(s.lean);return{x:s.x+s.bodyX+x*c-y*n,y:ground+s.bodyY+x*n+y*c};}
    function limbPoint(i,p,s){const part=specs[i],q=bodyPoint({x:p.x+part.x0,y:p.y+330},s),contact=bodyPoint({x:part.contact[0],y:part.contact[1]},s),w=smooth((p.y+330-part.root[1])/(part.contact[1]-part.root[1])),toe=s.feet[i];return{x:q.x+(toe.x-contact.x)*w,y:q.y+(toe.y-contact.y)*w};}
    const canvas=document.createElement('canvas');canvas.width=800;canvas.height=500;const ctx=canvas.getContext('2d'),mesh=window.createBossDeathMesh(ctx),origin={x:400,y:420};let cached=null;
    function spriteAt(s){if(cached===s.ms)return canvas;cached=s.ms;ctx.clearRect(0,0,800,500);
        // Deformation varies only along y; extra horizontal subdivisions add no shape detail.
        for(const i of [1,3,0,2]){const part=specs[i];mesh(part.image,p=>{const q=limbPoint(i,p,s);return{x:origin.x+(q.x-s.x)*2,y:origin.y+(q.y-ground)*2};},[part.root[0]-part.x0,part.root[1]-330],1,16);}
        ctx.save();ctx.translate(origin.x+s.bodyX*2,origin.y+s.bodyY*2);ctx.rotate(s.lean);ctx.scale(f*2,f*2);ctx.drawImage(s.direction===0?body.closed:body.ajar,-224,-420);ctx.restore();return canvas;
    }
    function draw(target,x,y,s,scale=1,guides=false){
        target.save();target.translate(x,y);target.scale(scale,scale);target.fillStyle='rgba(6,3,5,.28)';target.beginPath();target.ellipse(0,-2,width*.46,5*growth,0,0,Math.PI*2);target.fill();for(let i=0;i<4;i++){const foot=s.feet[i];target.globalAlpha=.22*(1-clamp((specs[i].floor-foot.y)/(lift||1)));target.beginPath();target.ellipse(foot.x-s.x,specs[i].floor-ground+1,6*growth,1.5*growth,0,0,Math.PI*2);target.fill();}target.globalAlpha=1;target.drawImage(spriteAt(s),-200,-210,400,250);
        if(guides){target.lineWidth=.8;for(let i=0;i<4;i++){const foot=s.feet[i];target.fillStyle=foot.planted?'#d5bd7d':'#bb85d5';target.beginPath();target.arc(foot.x-s.x,foot.y-ground,1.8,0,Math.PI*2);target.fill();}}
        target.restore();
    }
    function measure(s){spriteAt(s);const a=ctx.getImageData(0,0,800,500).data;let left=800,top=500,right=0,bottom=0;for(let y=0;y<500;y++)for(let x=0;x<800;x++)if(a[(y*800+x)*4+3]>16){left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x+1);bottom=Math.max(bottom,y+1);}return{left:(left-origin.x)/2,top:(top-origin.y)/2,right:(right-origin.x)/2,bottom:(bottom-origin.y)/2,clipped:left===0||top===0||right===800||bottom===500};}
    return{stateAt,path,draw,measure,bodyPoint,limbPoint,specs,frames,width,height,speed,growth,xp,steady};
};
