// Art-only deterministic hit examples. Logical movement pauses; decorative phase continues.
window.createBossHitTimeline = function createBossHitTimeline(events) {
    const duration=7/12*1000,clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
    const intervals=[];
    for(const at of events){const last=intervals.at(-1);if(last&&at<=last[1])last[1]=at+duration;else intervals.push([at,at+duration]);}
    function stateAt(ms){
        let paused=0;for(const[a,b]of intervals)paused+=Math.max(0,Math.min(ms,b)-a);
        let sum=0;for(const at of events){const age=ms-at;if(age>=0&&age<duration)sum+=smooth(age/48)*(1-smooth((age-75)/(duration-75)));}
        const latest=events.filter(at=>at<=ms).at(-1),active=latest!==undefined&&ms<latest+duration;
        return{active,age:latest===undefined?-1:ms-latest,recoil:(1-Math.exp(-1.5*sum))/(1-Math.exp(-1.5)),travelMs:ms-paused,pausedMs:paused,duration};
    }
    return{events,intervals,duration,stateAt};
};
