// Accepted flight mesh rasterizer, exposed for the standalone death study.
window.createBossDeathMesh=function(ctx){
    function triangle(image,source,destination){
        const[s0,s1,s2]=source,[d0,d1,d2]=destination,ux=s1.x-s0.x,uy=s1.y-s0.y,vx=s2.x-s0.x,vy=s2.y-s0.y,det=ux*vy-uy*vx;
        const dx1=d1.x-d0.x,dy1=d1.y-d0.y,dx2=d2.x-d0.x,dy2=d2.y-d0.y,a=(dx1*vy-dx2*uy)/det,b=(dy1*vy-dy2*uy)/det,c=(ux*dx2-vx*dx1)/det,d=(ux*dy2-vx*dy1)/det;
        const centre={x:(d0.x+d1.x+d2.x)/3,y:(d0.y+d1.y+d2.y)/3};ctx.save();ctx.beginPath();destination.forEach((p,i)=>{const len=Math.hypot(p.x-centre.x,p.y-centre.y)||1,x=p.x+(p.x-centre.x)/len*0.2,y=p.y+(p.y-centre.y)/len*0.2;if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);});ctx.closePath();ctx.clip();ctx.transform(a,b,c,d,d0.x-a*s0.x-c*s0.y,d0.y-b*s0.x-d*s0.y);ctx.drawImage(image,0,0);ctx.restore();
    }
    function mesh(image,deform,root,cols=8,rows=10){
        const xs=Array.from({length:cols+1},(_,i)=>image.width*i/cols),ys=Array.from({length:rows+1},(_,i)=>image.height*i/rows);
        if(root){xs.push(root[0]);ys.push(root[1]);xs.sort((a,b)=>a-b);ys.sort((a,b)=>a-b);}
        const points=[];for(const y of ys)for(const x of xs){const source={x,y};points.push({source,destination:deform(source)});}
        for(let row=0;row<ys.length-1;row++)for(let col=0;col<xs.length-1;col++){
            const n=row*xs.length+col,q=[points[n],points[n+1],points[n+xs.length],points[n+xs.length+1]];
            for(const ids of [[0,1,3],[0,3,2]])triangle(image,ids.map(i=>q[i].source),ids.map(i=>q[i].destination));
        }
    }
    return mesh;
};
