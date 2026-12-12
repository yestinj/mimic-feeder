// Ending-only visual study. The final loss ends the run immediately; this art fits its existing hold.
window.createMimicDeathV4=function(images,xp=1,prior=false,kind='contact',side=1,air=false){
    const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x);},at=900,offset=prior?180:0,base=window.createMimicHurt(images,xp,false,kind,side,air,prior),shell=window.createMimicDeathShellV4(images,xp),growth=shell.growth;
    function beforeAt(ms){return prior?base.stateAt(ms+offset):base.baseAt(ms);}
    const source=beforeAt(at),floorDrop=40*(shell.height/300),lags=[0,35,75,110];
    function stateAt(ms){if(ms<at)return{...beforeAt(ms),ms,age:ms-at,death:false,phase:prior&&ms>=720?'already hurt':'before the final loss',blur:0};
        const age=ms-at,shock=smooth(age/20)*(1-smooth((age-55)/125)),collapse=smooth((age-140)/480),decay=1-smooth(age/180),direct=kind==='contact';
        const lean=source.lean*decay-(direct?side*.03*shock:0)+side*.015*Math.sin(Math.PI*collapse),proposed=source.bodyY*decay+1.8*growth*shock+floorDrop*collapse;
        const s={...source,ms,age,death:true,x:source.x,bottomY:source.bottomY,bodyX:source.bodyX*decay-(direct?side*3.2*growth*shock:0),lean,bodyY:Math.min(proposed,1054-source.bottomY-shell.woodFloor(lean)),
            forceClosed:true,slack:smooth((age-140)/210),tongueDrop:smooth((age-230)/390),tongueSwing:age>320&&age<700?-10*Math.sin(Math.PI*(age-320)/380)**2*Math.sin(2*Math.PI*(age-320)/380):0,curlPreserve:.15+.4*collapse,stripWithdraw:smooth((age-150)/420),limbAlpha:[],withdraw:[],blur:Math.sin(Math.PI/2*clamp(age/900))*1.5,
            phase:age<140?'final lid snap and shudder':age<360?'supports give way':age<700?'lid relaxes · tongue drops':age<1800?'slack lid · limp tongue':'results boundary'};
        s.feet=shell.specs.map((part,i)=>{const u=smooth((age-170-lags[i])/380),relax=smooth(age/140),initial=source.feet[i],rest={x:source.x+part.offset,y:source.bottomY+part.floor-1054},root=shell.bodyPoint({x:part.root[0],y:part.root[1]},s),target={x:source.x+(root.x-source.x)*.83,y:root.y-6*growth};
            const x=initial.x+(rest.x-initial.x)*relax,y=initial.y+(rest.y-initial.y)*relax;s.withdraw[i]=u;s.limbAlpha[i]=1-smooth((u-.68)/.32);return{x:x+(target.x-x)*u,y:y+(target.y-y)*u,planted:false};});return s;
    }
    const contactY=kind==='contact'?source.bottomY-79*growth:1054-86.015625/2,surface=base.shell.bodyPoint({x:side>0?403:48,y:221.2578616352},source),contact={x:source.x+side*(kind==='contact'?shell.width/2+85.78125/2:360),y:contactY,rootX:surface.x,rootY:contactY};
    const sideArt=window.createSideImpact(images,window.sideImpactLayout),floorArt=window.createFloorSplat(images,window.splatLayout),gf=Math.min(85.78125/444,86.015625/476);
    function drawContext(ctx,ms,scale=1,ox=0,oy=0){if(prior)base.drawContext(ctx,ms+offset,scale,ox,oy);const age=ms-at;ctx.save();ctx.translate(ox,oy);ctx.scale(scale,scale);if(age<0&&age>=-300){const ptime=prior?base.gait.clock(ms+offset)-base.gait.clock(at+offset):ms-at,y=contact.y+185.625*ptime/1000;ctx.drawImage(images.goblin,contact.x-244*gf,y-296*gf,576*gf,576*gf);}else if(age>=0){if(kind==='contact')sideArt.draw(ctx,contact.rootX,contact.rootY,age,side,1054,85.78125);else floorArt.draw(ctx,contact.x,1054,age,85.78125);}ctx.restore();}
    function draw(ctx,ms,scale=1,ox=0,oy=0,context=true,guides=false){const s=stateAt(ms);ctx.save();ctx.translate(ox+s.x*scale,oy+1054*scale);ctx.scale(scale,scale);ctx.fillStyle='rgba(6,3,5,'+(.27/(1+(1054-s.bottomY)/150))+')';ctx.beginPath();ctx.ellipse(0,-2,shell.width*.45,5*growth,0,0,Math.PI*2);ctx.fill();ctx.restore();
        if(!s.death)base.shell.draw(ctx,ox+s.x*scale,oy+s.bottomY*scale,s,scale,guides);else if(s.age===0)base.shell.draw(ctx,ox+s.x*scale,oy+s.bottomY*scale,{...s,forceClosed:true},scale,guides);else shell.draw(ctx,ox+s.x*scale,oy+s.bottomY*scale,s,scale,guides);
        if(context)drawContext(ctx,ms,scale,ox,oy);return s;
    }
    return{stateAt,beforeAt,draw,drawContext,base,shell,source,contact,at,holdMs:1800,skipMs:400,completeMs:700,xp,prior,kind,side,air,floorDrop};
};
