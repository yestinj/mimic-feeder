// Quarantined contrast study. Reuses accepted effect art without changing its renderers.
const $=id=>document.getElementById(id),images={},world=document.createElement('canvas');
world.width=1920;world.height=1080;
const wc=world.getContext('2d'),ctx=$('scene').getContext('2d'),paths={closed:'../frames/frame0000.png',ajar:'../frames/frame0001.png',boltCore:'../shadow-bolt/core-brighter-v3.png',boltTrail:'../shadow-bolt/components-v1/trail.png',boltCast:'../shadow-bolt/components-v1/cast.png',boltImpact:'../shadow-bolt/components-v1/impact.png'};
for(const item of window.combinedStaging)paths[item.key]=item.file;
for(const item of window.reviewFloors){const option=document.createElement('option');option.value=item.floor;option.textContent=item.floor+' · '+item.name;$('floor').append(option);paths['floor'+item.floor]='../backgrounds/'+item.key+'/'+item.key+'-source-v1.png';}
for(const key of ['core','tail','ember','splash'])paths['fire'+key]='../fireball/components-v1/'+key+'.png';
$('floor').value='7';
let rigs,fire,bolt,magnet,playing=false,lastTime=null,time=600;
function draw(ms=time){
 time=((Number(ms)%1800)+1800)%1800;$('time').value=String(time);
 const floor=Number($('floor').value),xp=Number($('xp').value),effect=$('effect').value,lane=$('lane').value,bg=images['floor'+floor],scale=Math.max(1920/bg.width,1080/bg.height),offsetY=1080-bg.height*scale;
 wc.clearRect(0,0,1920,1080);wc.drawImage(bg,(1920-bg.width*scale)/2,offsetY,bg.width*scale,bg.height*scale);
 const ground=wc.createLinearGradient(0,1014,0,1080);ground.addColorStop(0,'rgba(11,8,6,0)');ground.addColorStop(1,'rgba(11,8,6,.55)');wc.fillStyle=ground;wc.fillRect(0,1014,1920,66);
 if($('foreground').checked)for(const item of window.combinedStaging){const im=images[item.key],[l,t,r,b]=item.bounds;wc.drawImage(im,item.position[0]-(l+r)/2*item.factor,item.position[1]-(t+b)/2*item.factor,im.width*item.factor,im.height*item.factor);}
 const magnetic=effect==='all'||effect==='magnet';if(magnetic)magnet[xp].draw(time,false);
 rigs[xp].draw(wc,960,1054,rigs[xp].stateAt(0));
 if(magnetic)magnet[xp].draw(time,true);
 const x={left:190,centre:960,right:1730}[lane],boltX=effect==='all'?x+(lane==='right'?-150:150):x,fireY=-120+885.9375*time/1000,boltY=1020-590.625*time/1000;
 if((effect==='all'||effect==='fire')&&fireY<1200)fire.draw(wc,x,fireY,time);
 if((effect==='all'||effect==='shadow')&&boltY>-150)bolt.drawBolt(boltX,boltY,time);
 ctx.clearRect(0,0,1280,720);ctx.drawImage(world,0,0,1280,720);
 $('status').textContent='Floor '+floor+' · '+window.reviewFloors[floor-1].name+' · '+Math.round(time)+' ms · '+lane+' lane · 1920 × 1080 design / 1280 × 720 display';
 window.contrastState={floor,xp,effect,lane,time,playing,firePosition:[x,fireY],boltPosition:[boltX,boltY],fireWidth:window.fireballLayout.coreWidth,boltLength:70.3125,staging:window.combinedStaging,sourceSize:[bg.width,bg.height],scale,offsetY};
}
function setPlaying(value){playing=value;lastTime=null;$('play').textContent=playing?'Pause':'Play';draw();}
for(const key of ['floor','effect','lane','xp','foreground'])$(key).addEventListener('change',()=>draw());
$('play').onclick=()=>setPlaying(!playing);
$('time').oninput=()=>{const next=Number($('time').value);setPlaying(false);draw(next);};
document.addEventListener('keydown',event=>{if(event.code==='Space'&&!['INPUT','SELECT','BUTTON'].includes(event.target.tagName)){event.preventDefault();setPlaying(!playing);}});
document.addEventListener('visibilitychange',()=>{if(document.hidden)setPlaying(false);});
window.setContrastTime=ms=>{setPlaying(false);draw(ms);};
function tick(now){if(playing){if(lastTime!==null)draw(time+Math.min(50,now-lastTime));lastTime=now;}requestAnimationFrame(tick);}
Promise.all(Object.entries(paths).map(([key,path])=>new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>{images[key]=im;resolve();};im.onerror=()=>reject(Error('Could not load '+path));im.src=path;}))).then(()=>{
 rigs={1:window.createMimicGround(images,1),8:window.createMimicGround(images,8)};
 fire=window.createFireballArt(Object.fromEntries(['core','tail','ember','splash'].map(key=>[key,images['fire'+key]])),window.fireballLayout);
 bolt=window.createBossHitSpell(wc,{core:images.boltCore,trail:images.boltTrail,cast:images.boltCast,impact:images.boltImpact});
 magnet={};for(const xp of [1,8]){const rig=rigs[xp];magnet[xp]=window.createMagneticActivation(wc,{x:960,y:1054-rig.height*.5},rig.width,0);}
 draw();window.previewReady=true;requestAnimationFrame(tick);
}).catch(e=>{$('status').textContent=e.message;throw e;});
