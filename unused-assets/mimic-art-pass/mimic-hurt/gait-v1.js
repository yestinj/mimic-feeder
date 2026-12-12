// Accepted planted-foot choreography staged around the existing physics-only hit-stop.
window.createMimicHurtGait=function(shell,events,hitStop=true,side=1){
    const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x);},speed=shell.speed,growth=shell.growth,specs=shell.specs;
    const commands=[[0,500,0],[500,1300,side],[1300,2100,-side],[2100,2550,0],[2550,3150,-side],[3150,3750,side],[3750,5000,0]],pauses=hitStop?events.map(at=>[at,at+70]):[];
    function clock(ms){return ms-pauses.reduce((n,[a,b])=>n+Math.max(0,Math.min(ms,b)-a),0);}
    function path(ms){let x=960,direction=0;for(const[a,b,d]of commands){let moving=Math.max(0,Math.min(ms,b)-a);for(const[p,q]of pauses)moving-=Math.max(0,Math.min(ms,b,q)-Math.max(a,p));x+=moving*speed*d/1000;if(ms>=a&&ms<b)direction=d;}return{x,direction,velocity:direction*speed,paused:pauses.some(([a,b])=>ms>=a&&ms<b),physicsMs:clock(ms)};}
    function futureTime(ms,delta){let end=ms+delta;for(const[a,b]of pauses)if(ms<a&&end>=a)end+=b-a;return end;}
    const frames=[],feet=specs.map(p=>({x:960+p.offset,y:p.floor,step:null})),reach=28*growth,duration=70,lift=7*growth;let lean=0,move=0,previousDirection=0;
    function toeAt(foot,time){if(!foot.step)return{x:foot.x,y:foot.y,planted:true};const s=foot.step,u=clamp((time-s.at)/duration);return{x:s.from+(s.to-s.from)*smooth(u),y:foot.y-lift*Math.pow(Math.sin(Math.PI*u),2),planted:false};}
    for(let ms=0;ms<=5000;ms+=2){const p=path(ms),time=clock(ms),starting=p.direction!==0&&previousDirection===0;
        for(const foot of feet)if(foot.step&&time>=foot.step.at+duration){foot.x=foot.step.to;foot.step=null;}
        let active=feet.filter(f=>f.step).length;
        for(const i of [0,3,1,2]){const foot=feet[i],rest=p.x+specs[i].offset,error=(rest-foot.x)*p.direction,home=Math.abs(rest-foot.x)>2*growth;if(!p.paused&&!foot.step&&active<2&&((starting&&(i===0||i===3))||(p.direction!==0&&error>reach)||(p.direction===0&&home))){const next=path(futureTime(ms,duration));foot.step={at:time,from:foot.x,to:next.x+specs[i].offset+next.direction*reach*.85};active++;}}
        lean+=(p.direction*.012-lean)*(1-Math.exp(-2/55));move+=((p.direction?1:0)-move)*(1-Math.exp(-2/65));frames.push({...p,ms,lean,bodyX:-lean*85,bodyY:-.35*growth*move,feet:feet.map(f=>toeAt(f,time)),xp:shell.xp,growth,width:shell.width,height:shell.height});previousDirection=p.direction;
    }
    function stateAt(ms){ms=Math.max(0,Math.min(5000,ms));const i=Math.floor(ms/2),a=frames[i],b=frames[Math.min(i+1,frames.length-1)],u=(ms-a.ms)/2,s={...a,ms};for(const key of ['x','lean','bodyX','bodyY'])s[key]=a[key]+(b[key]-a[key])*u;s.feet=a.feet.map((p,i)=>({...p,x:p.x+(b.feet[i].x-p.x)*u,y:p.y+(b.feet[i].y-p.y)*u}));return s;}
    return{stateAt,path,clock,frames,pauses};
};
