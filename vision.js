function layout(side){
 let cells=[]
 for(let x=side?-3:-2;x<=(side?3:2);x++)for(let y=side?-1-Math.abs(x%2)*.5:-2+Math.abs(x%2)*.5;y<=(side?1.5:2);y++)cells.push({x,y})
 return cells
}
function terrain(cells,side){
 let v=Array(9).fill(0)
 const adj=cells.map(a=>cells.filter(b=>a!==b&&Math.hypot((a.x-b.x)*.866,a.y-b.y)<1.02))
 let seen=new Set
 function component(a,fn){if(seen.has(a)||!fn(a))return 0;seen.add(a);return 1+adj[cells.indexOf(a)].reduce((s,b)=>s+component(b,fn),0)}
 for(let [i,a] of cells.entries()){
 let {t,h}=a,n=adj[i]
 if(t===1)v[h-1]++
 if(t===2&&n.some(b=>b.t===2))v[h+2]++
 if(t===3&&component(a,b=>b.t===3)>=2)v[6]++
 if(t===4&&h===2&&new Set(n.filter(b=>b.t).map(b=>b.t)).size>=3)v[7]++
 if(!side&&t===5){
 let q=[a],d=new Map([[a,1]])
 for(let b of q){v[8]=Math.max(v[8],d.get(b));for(let c of adj[cells.indexOf(b)])if(c.t===5&&!d.has(c)){q.push(c);d.set(c,d.get(b)+1)}}
 }
 }
 if(side){seen.clear();for(let a of cells)if(component(a,b=>b.t!==5))v[8]++;v[8]=Math.max(1,v[8])}
 return v
}
function color(r,g,b){
 if(Math.max(r,g,b)<72)return 7
 if(b>r*1.14&&g>r*1.09&&b>g*.88)return 5
 if(r>g*1.2&&b>g*.99&&r>b*1.09)return 4
 if(g>r*.942&&g>b*1.26&&r>b*1.02)return 1
 if(r>g*1.055&&r>176&&g>b*1.38&&g>134&&g>r*.68)return 3
 if(r>g*1.19&&r<213&&g>b*.995&&g>b*0.98&&b>g*.58)return 6
 if(Math.max(r,g,b)-Math.min(r,g,b)<g*.17&&g<226)return 2
 return 0
}
function scanBoard(data,W,H,side=0,fixed=null){
 let map=new Uint8Array(W*H),cells=layout(side),K=cells.length
 for(let i=0;i<map.length;i++)map[i]=color(data[i*4],data[i*4+1],data[i*4+2])
 const votes=new Int32Array(8),steps=new Int32Array(32)
 function make(x,y,u=0,v=0){
 for(let j=0;j<16;j++){let c=Math.cos(j*Math.PI/8),s=Math.sin(j*Math.PI/8)
 for(let k=0;k<2;k++){let f=k?.516:.329;steps[j+16*k]=Math.round((x*c+u*s)*f)+W*Math.round((y*s+v*c)*f)}}
 }
 function check(i,out){
 votes.fill(0)
 for(let j=0;j<16;j++)votes[map[i+steps[j]]||0]++
 let t=1
 for(let j=2;j<7;j++)if(votes[j]>votes[t])t=j
 let count=votes[t],edge=0
 for(let j=16;j<32;j++){let a=map[i+steps[j]];edge+=a===7?1.5:a===t?-1:.32}
 if(out){out.t=count>=6?t:0;out.conf=count}
 return Math.max(0,count-4)*(t===6?.63:t===2?.86:1)*(1+edge*.047)
 }
 function fit(p,write=false){
 let [cx,cy,dx,dy,u,v,pers]=p,score=0
 make(dx/.866,dy,u,v)
 for(let a of cells){
 let x=cx+dx*a.x*(1+pers*a.y)+u*a.y,y=cy+dy*a.y*(1+pers*a.y)+v*a.x
 if(write){a.cx=x;a.cy=y}
 if(x<dx*.4||x>W-dx*.4||y<dy*.4||y>H-dy*.4)continue
 score+=check(Math.round(x)+W*Math.round(y),write?a:null)
 }
 return score/K
 }
 let best=-1,P
 if(fixed)P=fixed
 else{
 const min=Math.min(W,H)
 for(let d=min*.052;d<min*.222;d*=1.097){
 for(let ratio of [.85,.99,1.12]){
 let dx=d*ratio
 for(let y=d*(side?1.55:2.03);y<H-(side?1.55:2)*d;y+=d*.245)for(let x=(side?3.07:2.08)*dx;x<W-(side?3:2)*dx;x+=dx*.25){
 let p=[x,y,dx,d,0,0,0],score=fit(p)
 if(score>best){best=score;P=p}
 }}}
 if(!P)return null
 for(let f of [.12,.08,.05,.035,.02,.012,.006])for(let pass=0;pass<2;pass++)for(let j of [4,5,0,1,3,2,6]){
 let p=P.slice()
 for(let dir of [-1,1]){
 let q=p.slice();q[j]+=dir*f*(j===6?.23:p[3]*(j<2?1:.52))
 let val=fit(q)
 if(val>best){P=q;best=val}
 }}
 }
 let quality=fit(P,true)
 
 function top(a,t){
 let best=-1,shift=0
 for(let k=-13;k<=5;k++){
 let v=0
 for(let j of [-.32,-.23,-.14,.14,.23,.32]){
 let h=Math.sqrt(.43*.43-j*j)
 for(let z of [-1,1])for(let f of [.56,.89,1.15]){
 let x=a.cx+j*P[2]/.866,y=a.cy+P[3]*(k/32+h*z*f)
 let c=map[Math.round(x)+W*Math.round(y)]
 if(c===t)v+=f>1?-1:1
 }}
 v-=Math.abs(k)*.14
 if(v>best){best=v;shift=k}
 }
 return [shift,best]
 }
 for(let a of cells){
 if(a.conf<=6&&top(a,2)[1]>11)a.t=2
 a.h=a.t===4?2:1
 a.off=top(a,a.t)[0]
 }
 for(let a of cells){
 let upper=0,base=0
 for(let j of [-.33,-.23,-.13,.13,.23,.33])for(let q=0;q<5;q++){
 let x=a.cx+j*P[2]
 for(let k of [-.71+q*.055,.08+q*.05]){
 let i=Math.round(x)+W*Math.round(a.cy+P[3]*k)
 if(map[i]===2&&data[4*i]>110){if(k<0)upper++;else base++}
 }}
 if((a.t===2||a.conf<7)&&upper>=9&&base<=9){a.t=2;a.h=3}
 else if(a.t===2&&a.off<=-5)a.h=2
 if(a.t===1)a.h=a.off<=-12?3:a.off<=-5?2:1
 }
 return {cells,quality,P}
}
