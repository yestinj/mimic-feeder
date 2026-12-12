// Deterministic examples of the existing random cooldown formula, not new rules.
window.createBossCastTimeline=function createBossCastTimeline(L,profile){
    const clamp=v=>Math.max(0,Math.min(1,v)),smooth=v=>{v=clamp(v);return v*v*(3-2*v);};
    const multiplier=L.profileMultipliers[profile],rng=profile==='normal'?L.normalRng:L.rapidRng,events=[];
    let at=L.hoverMs;for(let i=0;at<10000;i++){
        const frames=Math.round(180*(0.15+rng[i%rng.length]*1.05)/multiplier),gap=frames/60*1000;
        events.push({index:i,at,nextGap:gap,cooldownFrames:frames});at+=gap;
    }
    for(let i=0;i<events.length;i++){const e=events[i],previousGap=i?e.at-events[i-1].at:L.hoverMs;e.pre=Math.min(L.preMaxMs,previousGap*0.32);e.post=Math.min(L.postMaxMs,e.nextGap*0.48);e.amplitude=0.55+0.45*clamp(Math.min(previousGap,e.nextGap)/450);}
    function stateAt(ms){
        for(const event of events){
            if(ms<event.at-event.pre)break;
            if(ms<=event.at){const t=(ms-event.at+event.pre)/event.pre;return{event,stage:'gather',gather:smooth(t),push:smooth((t-0.55)/0.45),recoil:0,amplitude:event.amplitude};}
            if(ms<event.at+event.post){const t=(ms-event.at)/event.post,gather=1-smooth(t);return{event,stage:'release',gather,push:gather,recoil:Math.sin(t*Math.PI)**2,amplitude:event.amplitude};}
        }
        return{event:null,stage:'rest',gather:0,push:0,recoil:0,amplitude:1};
    }
    const speed=L.projectileSpeed*multiplier,hitAfter=(L.groundY-L.projectileLogicalSize/2-L.projectileY)/speed*1000;
    function projectiles(ms,rig){return events.filter(e=>e.at<=ms&&ms<e.at+hitAfter).map(e=>({index:e.index,at:e.at,age:ms-e.at,x:rig.stateAt(e.at).x,y:L.projectileY+speed*(ms-e.at)/1000}));}
    function impacts(ms,rig){return events.filter(e=>e.at+hitAfter<=ms&&ms<e.at+hitAfter+16000/12).map(e=>({at:e.at+hitAfter,age:ms-e.at-hitAfter,x:rig.stateAt(e.at).x,y:L.groundY-L.projectileLogicalSize/2}));}
    return{events,stateAt,projectiles,impacts,multiplier,speed,hitAfter};
};
