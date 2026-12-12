// Code-native decorative dissolve. Objects are logically removed at the cue.
window.createShadowDissolve=function createShadowDissolve(image,object,layout){
    const clamp=v=>Math.max(0,Math.min(1,v)),smooth=v=>{v=clamp(v);return v*v*(3-2*v);};
    const m=object.art,fit=Math.min(object.body[0]/m.width,object.body[1]/m.height),width=m.width*fit,height=m.height*fit;
    const size=256,res=2,centre=128,canvas=document.createElement('canvas');canvas.width=size;canvas.height=size;const ctx=canvas.getContext('2d');
    const base=document.createElement('canvas');base.width=size;base.height=size;const bc=base.getContext('2d');
    bc.drawImage(image,centre-m.centre[0]*fit*res,centre-m.centre[1]*fit*res,m.size[0]*fit*res,m.size[1]*fit*res);
    const tinted=document.createElement('canvas');tinted.width=size;tinted.height=size;const tc=tinted.getContext('2d');tc.drawImage(base,0,0);tc.globalCompositeOperation='source-atop';tc.fillStyle='rgba(93,82,109,.65)';tc.fillRect(0,0,size,size);
    const mask=document.createElement('canvas');mask.width=size;mask.height=size;const mc=mask.getContext('2d');
    function hash(x,y){const v=Math.sin(x*127.1+y*311.7+object.seed*19.19)*43758.5453;return v-Math.floor(v);}
    const tiles=[];
    function noise(x,y){const ix=Math.floor(x),iy=Math.floor(y),fx=smooth(x-ix),fy=smooth(y-iy),a=hash(ix,iy)*(1-fx)+hash(ix+1,iy)*fx,b=hash(ix,iy+1)*(1-fx)+hash(ix+1,iy+1)*fx;return a*(1-fy)+b*fy;}
    for(let y=0;y<size;y+=4)for(let x=0;x<size;x+=4)tiles.push({x,y,start:65+noise(x/18,y/18)*160+(1-y/size)*45});
    let cached=null;
    function stateAt(age){return{age,visible:age<layout.durationMs,coreVisible:age<layout.coreClearMs,coreAlpha:age<0?1:1-smooth((age-185)/145),shade:age<0?0:0.72*smooth(age/65),width,height};}
    function texture(age){
        if(cached===age)return canvas;cached=age;ctx.clearRect(0,0,size,size);ctx.drawImage(base,0,0);
        const s=stateAt(age);if(age<0)return canvas;
        ctx.globalCompositeOperation='source-atop';ctx.fillStyle='rgba(34,25,47,'+s.shade+')';ctx.fillRect(0,0,size,size);
        mc.clearRect(0,0,size,size);mc.fillStyle='#fff';
        for(const tile of tiles){mc.globalAlpha=smooth((age-tile.start)/55);mc.fillRect(tile.x,tile.y,4,4);}
        ctx.globalCompositeOperation='destination-out';ctx.filter='blur(2px)';ctx.drawImage(mask,0,0);ctx.filter='none';
        ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';return canvas;
    }
    function draw(target,x,y,age,scale=1){
        const s=stateAt(age);if(!s.visible)return s;
        target.save();target.translate(x,y);target.scale(scale,scale);
        if(s.coreVisible){target.globalAlpha=s.coreAlpha;target.drawImage(texture(age),-centre/res,-centre/res,size/res,size/res);target.globalAlpha=1;}
        if(age>=0){
            for(let i=0;i<7;i++){
                const start=65+i*9,t=(age-start)/(350+i*12);if(t<=0||t>=1)continue;
                const ox=(hash(i,1)-0.5)*width*0.65,oy=(hash(i,2)-0.5)*height*0.65;
                const vx=(hash(i,3)-0.5)*34,vy=12+hash(i,4)*20,r=4+hash(i,5)*4;
                target.save();target.translate(ox+vx*t,oy-vy*t);target.rotate((hash(i,6)-0.5)*1.2*t);target.globalAlpha=(1-smooth((t-0.38)/0.62))*smooth(t/0.12)*0.72;
                target.beginPath();target.moveTo(-r,-r*0.5);target.lineTo(-r*0.15,-r);target.lineTo(r*0.75,-r*0.2);target.lineTo(r,r*0.6);target.lineTo(-r*0.4,r*0.9);target.closePath();target.clip();
                const sx=centre+ox*res-r*res,sy=centre+oy*res-r*res;
                target.drawImage(tinted,sx,sy,r*res*2,r*res*2,-r,-r,r*2,r*2);target.restore();
            }
        }
        target.restore();return s;
    }
    return{draw,stateAt,width,height};
};
