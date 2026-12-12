// Export recipes for the selected art studies. Coordinates are design pixels;
// choreography is removed so physics and gameplay remain in charge at runtime.
const clips=[];
function add(id,page,init,paint,options={}){clips.push({id,page,init,paint,world:[256,200],origin:[128,170],count:1,fps:30,repeat:-1,start:0,...options});}
const mimicPage='mimic-death/study-v4.html';
add('mimic-closed',mimicPage,'window.createMimicGround(images,1)','rig.draw(c,0,0,rig.stateAt(0));');
add('mimic-walk',mimicPage,'window.createMimicGround(images,1)','rig.draw(c,0,0,rig.stateAt(t));',{start:850,count:9,fps:9/.148});
add('mimic-ajar',mimicPage,'null','c.drawImage(images.ajar,-224*.3975,-420*.3975,448*.3975,448*.3975);');
add('mimic-open',mimicPage,'null',"c.drawImage(extra.open,-224*.3975,-420*.3975,448*.3975,448*.3975);",{extra:{open:'../frames/frame0003.png'}});
add('mimic-bite',mimicPage,'null',"const index=Math.min(7,Math.floor(t/40)),pose=[images.closed,images.closed,images.closed,images.closed,images.ajar,images.closed,images.closed,images.closed][index];c.drawImage(pose,-224*.3975,-420*.3975,448*.3975,448*.3975);",{count:8,fps:25,repeat:0});
add('mimic-rise',mimicPage,'window.createMimicJump(images,1,false,false)','const s=rig.stateAt(800+t);rig.shell.draw(c,0,0,s);',{count:12,fps:60});
add('mimic-air',mimicPage,'window.createMimicJump(images,1,false,false)','const s=rig.stateAt(1100);rig.shell.draw(c,0,0,s);');
add('mimic-land',mimicPage,'window.createMimicJump(images,1,false,false)','const s=rig.stateAt(rig.landing+t);rig.shell.draw(c,0,0,s);',{count:12,fps:60,repeat:0});
add('mimic-hurt',mimicPage,"window.createMimicHurt(images,1,false,'contact',1,false,false)",'const s=rig.stateAt(900+t);rig.shell.draw(c,0,0,s);',{count:12,fps:30,repeat:0});
add('mimic-death',mimicPage,'window.createMimicDeathV4(images,1)', 'const s=rig.stateAt(900+t);rig.shell.draw(c,0,0,s);',{count:25,fps:30,repeat:0});
add('mimic-cast','mimic-cast/study-v1.html','window.createMimicCast(images,1,false,false,false)','const s=rig.stateAt(900+t);rig.shell.draw(c,0,0,s);',{count:8,fps:30,repeat:0});
add('mimic-dash','mimic-dash/study-v1.html','window.createMimicDash(images,1,1,false,false)','const s=rig.stateAt(rig.at+t);rig.shell.draw(c,0,0,s);',{count:9,fps:30,repeat:0});
const actors=[['goblin',null,85.78125/444],['dwarf',null,92.8125/458],['wraith',null,110.25/456],['human-male','human',97.03125/476],['human-female','human',97.03125/467],['elf-male','elf',111.796875/489],['elf-female','elf',111.796875/489]];
for(const[id,paired,factor]of actors){const kind=paired||id,variant=paired?id.split('-')[1]:null;
 for(const grabbed of [false,true]) {
  if (paired) {
   const period = kind === 'human' ? grabbed ? 1000 : 1600 : grabbed ? 1200 : 2000;
   add(id+(grabbed?'-grabbed':'-fall'),'humanoid-readability/motion-study-v1.html?export',`window.humanoidRigs[${JSON.stringify(id)}]`,`rig.draw(c,0,0,t,${JSON.stringify(grabbed?'grabbed':'fall')});`,{world:[192,192],origin:[96,96],count:period*.03,fps:30});
  } else if (!grabbed) {
   const rig = kind === 'wraith' ? 'wraithFall' : `window.createHumanoidMotion(images.fallingA,window.soloFallRigs.${kind},false)`;
   const fallMs = kind === 'goblin' ? 1200 : kind === 'dwarf' ? 1600 : 1800;
   const fps = kind === 'wraith' ? 30 : 25;
   add(id+'-fall',`tentacles/study.html?${kind}-study`,
    rig,'rig.draw(c,0,0,t);',{world:[192,192],origin:[96,96],count:fallMs*fps/1000,fps,pixels:1.25});
  } else {
   add(id+'-grabbed',`tentacles/study.html?${kind}-study`,'null',
    `ctx.clearRect(0,0,800,600);drawCreature({width:${512*factor},height:${512*factor},side:1,variant:${JSON.stringify(variant)}},{x:400,y:300,pull:0},830+t);c.drawImage(canvas,304,204,192,192,-96,-96,192,192);`,
    {world:[192,192],origin:[96,96],count:8,fps:12});
  }
 }
}
// The upright illustrations read more clearly when framed at the waist on menu plates.
for (const [kind, crop] of [['human', [383, 52, 516, 695]], ['elf', [280, 77, 607, 685]]]) {
    const [x, y, width, height] = crop;
    const displayWidth = width / height * 112;
    add(kind + '-portrait', 'humanoid-readability/motion-study-v1.html?export', 'null', `
        c.drawImage(extra.pose, ${x}, ${y}, ${width}, ${height}, ${-displayWidth / 2}, -56, ${displayWidth}, 112);
        const fade = c.createLinearGradient(0, 42, 0, 56);
        fade.addColorStop(0, 'transparent');
        fade.addColorStop(1, '#000');
        c.save();
        c.globalCompositeOperation = 'destination-out';
        c.fillStyle = fade;
        c.fillRect(-64, 42, 128, 14);
        c.restore();`,
    { world: [128, 144], origin: [64, 72], extra: { pose: kind + '-male-v1.png' } });
}
add('dragon-fall','tentacles/study.html?dragon-study&dragon-smooth','dragonMotion','rig.draw({phase:t/1120*Math.PI*2},180,180);',{world:[256,256],origin:[128,128],count:25,fps:25/1.12,originalContext:true});
add('dragon-escape','tentacles/study.html?dragon-study&dragon-smooth','dragonMotion','rig.draw({phase:t/480*Math.PI*2,boost:1},180,180);',{world:[256,256],origin:[128,128],count:15,fps:15/.48,originalContext:true});
add('dragon-grabbed','tentacles/study.html?dragon-study&dragon-smooth','dragonMotion','rig.draw({phase:t/380*Math.PI*2,tension:1},180,180);',{world:[256,256],origin:[128,128],count:12,fps:12/.38,originalContext:true});
for(const phase of ['fall','land','wait'])add('cat-'+phase,'cat/readability-v3/motion-study.html','window.createCompactCatRig(c,images.cat)',`rig.drawPhase(t,${JSON.stringify(phase)});`,{world:[160,112],origin:[80,56],count:phase==='fall'?45:phase==='land'?12:90,fps:30,repeat:phase==='land'?0:-1});
add('crown','crown/study-v1.html','window.crownArt','rig.draw(c,0,0,t);',{world:[144,144],origin:[72,72],count:48,fps:15});
add('diamond','diamond/study-v1.html','window.diamondArt','rig.draw(c,0,0,t);',{world:[144,144],origin:[72,72],count:40,fps:10});
add('potion','potion/study-v1.html','window.potionArt','rig.draw(c,0,0,t);',{world:[160,160],origin:[80,80],count:24,fps:20});
add('keg-fall','contact-keg/study.html','window.kegArt','rig.draw(c,0,0,t);',{world:[192,192],origin:[96,96],count:24,fps:20});
add('staff','staff-floor/study-v1.html','window.createStaffFloor(images)','const g=window.staffFloorGeometry;c.rotate(Math.sin(t/3200*Math.PI*2)*.1);c.drawImage(images.staff,-g.centre[0]*g.factor,-g.centre[1]*g.factor,images.staff.width*g.factor,images.staff.height*g.factor);',{world:[192,240],origin:[96,120],count:24,fps:7.5});
add('staff-portrait', 'staff-floor/study-v1.html', 'null', `
    const height = 940;
    const width = images.staff.width;
    const scaledWidth = width * 112 / height;
    c.drawImage(images.staff, 0, 0, width, height, -scaledWidth / 2, -56, scaledWidth, 112);
    const fade = c.createLinearGradient(0, 36, 0, 56);
    fade.addColorStop(0, 'transparent');
    fade.addColorStop(1, '#000');
    c.save();
    c.globalCompositeOperation = 'destination-out';
    c.fillStyle = fade;
    c.fillRect(-64, 36, 128, 20);
    c.restore();`,
    { world: [128, 144], origin: [64, 72] });
add('magnet','magnet-floor/study-v1.html','window.createMagnetFloor(images)','const g=window.magnetFloorGeometry;c.rotate(Math.sin(t/2400*Math.PI*2)*.08);c.drawImage(images.magnet,-g.centre[0]*g.factor,-g.centre[1]*g.factor,images.magnet.width*g.factor,images.magnet.height*g.factor);',{world:[144,144],origin:[72,72],count:24,fps:10});
add('fireball','fireball/study-v1.html','window.createFireballArt(images,window.fireballLayout)','rig.draw(c,0,0,t);',{world:[192,280],origin:[96,170],count:36,fps:30});
add('fireball-portrait', 'fireball/study-v1.html', 'null', `
    const core = window.fireballLayout.components.core;
    const factor = 108 / core.height;
    c.drawImage(images.core, -core.centre[0] * factor, -core.centre[1] * factor,
        images.core.width * factor, images.core.height * factor);`,
    { world: [128, 144], origin: [64, 72] });
add('fireballBurst','fireball/study-v1.html','window.createFireballArt(images,window.fireballLayout)','rig.drawImpact(c,0,0,t);',{world:[384,384],origin:[192,280],count:40,fps:30,repeat:0});
add('keg-burst','contact-keg/study.html','window.kegArt','rig.drawExplosion(c,0,0,t);',{world:[512,512],origin:[256,256],count:25,fps:30,repeat:0,pixels:1});
add('shadowBolt','combined-readability/study-v1.html','window.createBossHitSpell(c,{core:images.boltCore,trail:images.boltTrail,cast:images.boltCast,impact:images.boltImpact})','rig.drawBolt(0,0,t);',{world:[128,160],origin:[64,64],count:24,fps:30});
add('boltHit','combined-readability/study-v1.html','window.createBossHitSpell(c,{core:images.boltCore,trail:images.boltTrail,cast:images.boltCast,impact:images.boltImpact})','rig.drawImpact(0,0,t);',{world:[256,256],origin:[128,128],count:15,fps:30,repeat:0});
add('cast-flash','combined-readability/study-v1.html','window.createBossHitSpell(c,{core:images.boltCore,trail:images.boltTrail,cast:images.boltCast,impact:images.boltImpact})','rig.drawCast(0,0,t);',{world:[160,160],origin:[80,80],count:6,fps:60,repeat:0});
add('magnet-activation','combined-readability/study-v1.html','window.createMagneticActivation(c,{x:960,y:994},158.625,0)','c.save();c.translate(-960,-994);rig.draw(t,false);c.restore();',{world:[480,220],origin:[240,110],count:20,fps:30,repeat:0});
add('groundSplat','creature-splat/study-v1.html','window.createFloorSplat(images,window.splatLayout)','rig.draw(c,0,0,t);',{world:[384,256],origin:[192,240],count:24,fps:30,repeat:0});
add('wraithFloor','wraith-floor/study-v1.html','window.wraithFloorArt','rig.draw(c,0,0,900+t,t);',{world:[320,256],origin:[160,240],count:24,fps:30,repeat:0});
add('wraithSide','wraith-side/study-v1.html',"window.wraithSideArts.right",'rig.draw(c,0,0,900+t,t,1);',{world:[320,320],origin:[120,160],count:24,fps:30,repeat:0});
for(const[kind,duration]of [['crown',800],['diamond',850],['staff',950],['magnet',850]])add(kind+'Floor',kind+'-floor/study-v1.html','window.create'+kind[0].toUpperCase()+kind.slice(1)+'Floor(images)','c.save();c.translate(0,-1054);rig.draw(c,0,900+t);c.restore();',{world:[384,256],origin:[192,240],count:Math.ceil(duration*.03),fps:30,repeat:0});
add('potionFloor','potion-floor/study-v1.html','window.potionFloor','rig.drawEffect(c,0,0,t);',{world:[384,256],origin:[192,240],count:33,fps:30,repeat:0});
for(const phase of ['bossIdle'])add(phase,'boss/motion-study-v1.html','window.createBossFlight(images,window.bossMotionLayout)','const s=rig.stateAt(t,{hover:true});rig.draw(c,0,33.375,s);',{world:[512,384],origin:[256,140],count:36,fps:30,pixels:1});
add('bossHit','boss/hit-study-v1.html','window.createBossHitRig(images,window.bossMotionLayout,window.createBossHitTimeline([0]))','const s=rig.stateAt(t,{hover:true});rig.draw(c,0,33.375,s);',{world:[512,384],origin:[256,140],count:18,fps:30,repeat:0,pixels:1});
add('bossDie','boss/death-study-v2.html','window.createBossDeathRig(images,window.bossMotionLayout,{offset:100})','const s=rig.stateAt(1100+t,{hover:true});rig.draw(c,0,33.375,s);',{world:[512,480],origin:[256,140],count:60,fps:30,repeat:0,pixels:1});
add('bossFireball','boss-projectile/study-v1.html','window.bossProjectileArt','rig.drawWhole(c,0,0,t,88);',{world:[192,280],origin:[96,180],count:36,fps:30});
for(const[kind]of [...actors,['cat'],['dragon']]){const key=kind.split('-')[0],body=key==='dragon'?[180,125.15625]:null;add('dissolve-'+kind,'boss-clear/study-v1.html',`(()=>{const L=window.bossClearLayout,o=L.objects.find(o=>o.key===${JSON.stringify(key)})||{body:${JSON.stringify(body)},seed:17},im=extra.actor,m={size:[im.width,im.height],centre:[im.width/2,im.height/2],width:o.body[0]*1.5,height:o.body[1]*1.5};const create=(0,eval)('('+window.createShadowDissolve.toString().replace('size=256,res=2,centre=128','size=512,res=2,centre=256')+')');return create(im,{...o,art:m},L);})()`,'rig.draw(c,0,0,t);',{world:[320,320],origin:[160,160],count:21,fps:30,repeat:0,extra:{actor:'../runtime-stills/'+kind+'-fall-first.webp'}});}
for(const layer of ['Body','Wings'])add('boss'+layer,'boss/motion-study-v1.html',`(()=>{const blank=document.createElement('canvas');blank.width=blank.height=627;return window.createBossFlight({...images,...${layer==='Body'?'{leftWing:blank,rightWing:blank}':'{body:blank}'}},window.bossMotionLayout);})()`,'rig.draw(c,0,33.375,rig.stateAt(t,{hover:true}));',{world:[512,384],origin:[256,140],count:36,fps:30,pixels:1});
add('bossBodyCast','boss/casting-study-v1.html',"(()=>{const blank=document.createElement('canvas');blank.width=blank.height=627;return window.createBossCastRig({...images,leftWing:blank,rightWing:blank},window.bossCastLayout,window.createBossCastTimeline(window.bossCastLayout,'normal').stateAt);})()",'rig.draw(c,0,33.375,rig.stateAt(820+t,{hover:true}));',{world:[512,384],origin:[256,140],count:24,fps:60,repeat:0,pixels:1});
add('mimic-walk-left','mimic-death/study-v4.html','window.createMimicGround(images,1)','rig.draw(c,0,0,rig.stateAt(t));',{start:1700,count:9,fps:9/.148});
for(const left of [false,true])add('mimic-walk-open'+(left?'-left':''),'mimic-death/study-v4.html','window.createMimicGround({...images,ajar:extra.open},1)','rig.draw(c,0,0,rig.stateAt(t));',{start:left?1700:850,count:9,fps:9/.148,extra:{open:'../frames/frame0003.png'}});
add('mimic-double','mimic-death/study-v4.html','window.createMimicJump(images,1,true,false)','const s=rig.stateAt(1140+t);rig.shell.draw(c,0,0,s);',{count:8,fps:60,repeat:0});
add('mimic-dash-air','mimic-dash/study-v1.html','window.createMimicDash(images,1,1,true,false)','const s=rig.stateAt(rig.at+t);rig.shell.draw(c,0,0,s);',{count:9,fps:30,repeat:0});
add('magnet-activation-front','combined-readability/study-v1.html','window.createMagneticActivation(c,{x:960,y:994},158.625,0)','c.save();c.translate(-960,-994);rig.draw(t,true);c.restore();',{world:[480,220],origin:[240,110],count:20,fps:30,repeat:0});
add('mimic-flinch','mimic-death/study-v4.html',"window.createMimicHurt(images,1,false,'floor',1,false,false)",'const s=rig.stateAt(900+t);rig.shell.draw(c,0,0,s);',{count:12,fps:30,repeat:0});
add('bossFireballBirth','boss-projectile/study-v1.html','window.bossProjectileArt','rig.drawHead(c,0,0,t,88);',{world:[192,280],origin:[96,180],count:7,fps:60,repeat:0});
add('bossCharge','boss-projectile/study-v1.html','window.bossProjectileArt','rig.drawCharge(c,0,0,1,88);',{world:[192,280],origin:[96,180],count:1,fps:30,repeat:-1});
add('bossFireballBirthTail','boss-projectile/study-v1.html','window.bossProjectileArt','rig.drawTail(c,0,0,t,88);',{world:[192,280],origin:[96,180],count:7,fps:60,repeat:0});
add('dash-imprint','mimic-dash/study-v1.html',"(0,eval)('('+window.createMimicDash.toString().replace('const life=150','return; const life=150')+')')(images,1,1,false,false)",'c.save();c.translate(-rig.from,-rig.source.bottomY);rig.drawWake(c,rig.at+t);c.restore();',{world:[320,256],origin:[160,220],count:7,fps:30,repeat:0});
add('jump-dust','mimic-death/study-v4.html','window.createMimicJump(images,1,false,false)','c.save();c.translate(-960,-1054);rig.drawDust(c,rig.landing+t);c.restore();',{world:[384,192],origin:[192,170],count:13,fps:30,repeat:0});
add('side-fan','side-impact/study-v1.html','null','const m=window.sideImpactLayout.fan,f=100/m.width;c.drawImage(images.fan,-m.root[0]*f,-m.root[1]*f,m.size[0]*f,m.size[1]*f);',{world:[192,128],origin:[16,64],count:1,fps:30});
for(const[key,width,world,origin]of [['drop',8,[32,48],[16,24]],['landing',10,[40,24],[20,20]]])add('blood-'+key,'side-impact/study-v1.html','null',`const m=window.sideImpactLayout.components.${key},f=${width}/m.width;c.drawImage(images.${key},-m.centre[0]*f,-${key==='landing'?'m.bounds[3]':'m.centre[1]'}*f,m.size[0]*f,m.size[1]*f);`,{world,origin,count:1,fps:30});
module.exports=clips;
