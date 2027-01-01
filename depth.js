// Project the known board into an oblique picture. Coordinates refer to the
// top of a single disc. Additional levels shift toward the far edge.
function depthScan(data,W,H,grid,side,reverse,angle){
 const mask=new Uint8Array(W*H),L=new Uint8Array(W*H)
 for(let i=0;i<mask.length;i++){
 let k=i*4;mask[i]=color(data[k],data[k+1],data[k+2]);L[i]=(data[k]+data[k+1]*2+data[k+2])/4
 }
 let sign=reverse?-1:1,items=grid.map(a=>({...a,u:sign*.866*a.x,v:sign*a.y}))
 let ref=items.filter(a=>a.t===5||a.t===3||a.t===6||a.lock||a.reason)
 let variable=a=>[1,2,4].includes(a.t)
 let dirs=Array.from({length:16},(_,i)=>[Math.cos(i*Math.PI/8),Math.sin(i*Math.PI/8)])
 function project(p,a,h){
 let [cx,cy,d,ratio,sk,roll,k,step]=p
 let factor=1/(1-k*a.v)
 return [cx+d*(a.u+sk*a.v)*factor,cy+d*(ratio*a.v+roll*a.u-step*(h-1))*factor,d*factor,d*ratio*factor*factor]
 }
 function sample(p,a,h,fine){
 let [x,y,dx,dy]=project(p,a,h)
 if(x<.3*dx||x>W-.3*dx||y<.27*dy||y>H-.27*dy)return -1
 let score=0
 for(let j=0;j<16;j+=fine?1:2){
 let [u,v]=dirs[j],i=Math.round(x+dx*u*.3)+W*Math.round(y+dy*v*.3)
 if(mask[i]===a.t)score++
 if(fine){
 let o=Math.round(x+dx*u*.516)+W*Math.round(y+dy*v*.516)
 if(mask[o]!==a.t)score+=.16
 score+=Math.min(.3,Math.max(-.15,((L[i]||0)-(L[o]||0))/240))
 }}
 return score/(fine?16:8)
 }
 function fit(p,fine){
 let s=0,n=0
 for(let a of items){
 if(!a.t)continue
 let known=!variable(a)||a.lock||a.reason
 let weight=known?1:.48
 let v=known?sample(p,a,a.h,fine):Math.max(sample(p,a,1,fine),sample(p,a,2,fine),a.t===4?-1:sample(p,a,3,fine))
 s+=weight*v;n+=weight
 }
 return s/(n||1)
 }
 let span=side?6.2:4.6,maxD=Math.min(W/span,H/(side?3:3.85)),r=angle?Math.cos(angle*Math.PI/180):.72
 let best=-1,P
 for(let d=maxD*.48;d<=maxD*1.03;d*=1.078)for(let ratio of [r-.1,r,r+.10]){
 let step=.375*Math.sqrt(Math.max(.15,1-ratio*ratio))
 let dw=(side?2.54:1.75)*d,dh=(side?1.44:1.88)*d*ratio
 for(let x=Math.max(dw,.23*W);x<=Math.min(W-dw,.77*W);x+=.28*d)
 for(let y=Math.max(dh,.22*H);y<=Math.min(H-dh,.82*H);y+=.215*d){
 let p=[x,y,d,ratio,0,0,.043,step],f=fit(p,false)
 if(f>best){best=f;P=p}
 }}
 if(!P)return {failed:true}
 best=fit(P,true)
 for(let f of [.09,.055,.033,.02,.012,.007])for(let pass=0;pass<2;pass++)for(let j of [4,5,0,1,2,3,6,7]){
 let p=P.slice()
 for(let dir of [-1,1]){
 let q=p.slice();q[j]+=dir*f*(j<2?p[2]:j===2?p[2]*.55:j===6?.21:.58)
 if(q[7]<.16||q[7]>.4||q[6]<-.02||q[6]>.125||q[3]<.44||q[3]>.98)continue
 let v=fit(q,true)
 if(v>best){best=v;P=q}
 }}
 let matches=0
 let votes=items.map(a=>{
 let vals=[1,2,3].slice(0,variable(a)?a.t===4?2:3:1).map(h=>({h,s:sample(P,a,h,true)})).sort((a,b)=>b.s-a.s)
 if(a.t&&vals[0].s>.63)matches++
 if(!variable(a)||vals[0].s<.66)return null
 let margin=vals[0].s-vals[1].s
 return {h:vals[0].h,margin:Math.min(margin,ref.length<3?.1:1)}
 })
 if(best<.62||matches<items.filter(a=>a.t).length*.65)return {failed:true}
 return {votes,quality:best}
}
