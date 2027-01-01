const habitats=[[[0,0,5,1],[-2,0,1,3],[-1,0,5,1]],[[0,0,5,1],[-1,0,2,1],[-1,1,2,1]],[[0,0,5,1],[-1,0,2,3]],[[0,0,5,1],[-2,0,1,1],[-1,0,1,1]],[[0,0,5,1],[-1,0,1,1]],[[0,0,5,1],[-1,0,4,2]],[[0,0,5,1],[-1,0,3,1],[-1,1,3,1]],[[0,0,4,2],[-2,0,3,1],[-1,0,3,1]],[[0,0,4,2],[-1,1,3,1],[1,0,3,1]],[[0,0,4,2],[-1,1,5,1],[1,0,5,1]],[[0,0,4,2],[-1,0,1,3]],[[0,0,4,2],[-1,0,1,2],[-1,1,1,2]],[[0,0,1,2],[-1,1,3,1],[0,1,3,1],[1,0,3,1]],[[0,0,1,1],[-1,0,2,2],[-1,1,2,2]],[[0,0,1,1],[-2,0,4,2],[-1,0,1,1]],[[0,0,1,2],[-1,0,5,1],[-1,1,5,1]],[[0,0,1,2],[-1,0,4,2]],[[0,0,1,2],[-1,0,1,1]],[[0,0,1,3],[-1,0,3,1],[-1,1,3,1]],[[0,0,1,3],[-1,1,5,1],[1,0,5,1]],[[0,0,2,1],[-1,1,5,1],[1,0,5,1]],[[0,0,2,1],[-1,0,1,3]],[[0,0,2,1],[-2,0,3,1],[-1,0,2,1]],[[0,0,2,2],[-1,0,5,1],[-1,1,5,1]],[[0,0,2,3],[-1,0,3,1]],[[0,0,2,1],[-1,0,3,1]],[[0,0,3,1],[-1,1,4,2],[1,0,4,2]],[[0,0,3,1],[-2,0,2,2],[-1,0,3,1]],[[0,0,3,1],[-1,1,1,2],[1,0,1,2]],[[0,0,3,1],[-1,1,5,1],[0,1,5,1],[1,0,5,1]],[[0,0,3,1],[-1,0,1,1]],[[0,0,3,1],[-2,0,1,2],[-1,0,1,2]]]
// Axial coordinates. The first cell is the immutable animal's perch.
function amber(data,w,h,a,P){
 let n=0,orange=0,shade=0,light=0
 for(let j=-6;j<=6;j++)for(let k=-6;k<=6;k++){
 let x=Math.round(a.cx+P[2]*k*.039),y=Math.round(a.cy+P[3]*((a.h===3&&a.t===2?-.4:a.off/32)-.085+j*.04))
 if(x<0||y<0||x>=w||y>=h)continue
 let i=4*(y*w+x),r=data[i],g=data[i+1],b=data[i+2]
 if(r>g*1.11&&g>b*1.26&&r>b*1.52){orange++;if(g<155)n++}
 if(g<95)shade++
 if(r>190&&g>145)light++
 }
 return {n,orange,shade,light}
}
function isCube(m,t){
 return t!==6&&!!t&&m.shade>=4&&m.n>=4&&m.orange>=9&&(t!==3||m.shade>22)
}
function reconcile(p){
 let grid=p.grid,issues=[],expected=0,all=[],deduced=0
 let domains=grid.map(a=>{
 a.base??=a.h
 delete a.reason
 if(a.lock)return 1<<a.h
 let votes=[a.front,a.back].filter(Boolean)
 let best=votes.slice().sort((x,y)=>y.margin-x.margin)[0]
 a.h=best&&best.margin>.13?best.h:a.base
 a.uncertain=!!a.weak||([1,2,4].includes(a.t)&&(!best||best.margin<.24||votes.some(v=>v.h!==a.h)))
 return a.t===1||a.t===2?14:a.t===4?6:2
 })
 let index=new Map(grid.map((a,i)=>[[a.x,a.y].join(),i]))
 for(let [name,v] of p.cards){
 let k=catalog.findIndex(z=>z[0]===name)
 if(k<0||!v)continue
 let n=catalog[k][1].slice().reverse().indexOf(v)+1
 if(!n)continue
 expected+=n
 let options=[],shape=habitats[k]
 for(let [i,a] of grid.entries()){
 if(!a.cube||a.t!==shape[0][2])continue
 for(let r=0;r<6;r++){
 let constraints=[]
 for(let [u,b,t,h] of shape){
 for(let j=0;j<r;j++)[u,b]=[-b,u+b]
 let l=index.get([a.x+u,a.y+b+u/2].join()),other=grid[l]
 if(!other)break
 let mask=1<<h
 if(t===2&&l!==i){
 if(other.t===4&&h===1)mask=4
 else if(other.t===2)mask=14&~((1<<h)-1)
 else break
 }else if(other.t!==t)break
 if(!(domains[l]&mask))break
 constraints.push([l,mask])
 }
 if(constraints.length===shape.length)options.push({i,constraints})
 }}
 if(new Set(options.map(o=>o.i)).size<n){issues.push(name);continue}
 all.push({name,n,options})
 }
 const count=grid.filter(a=>a.cube).length
 let status=count===expected?'':'Na desce vidím '+count+' kostiček, podle karet jich má být '+expected+'.'
 // Only retain heights shared by every feasible assignment. Abort inconclusive searches.
 let unions=grid.map(()=>0),seen=0,nodes=0,used=new Set,stopped=false
 all.sort((a,b)=>a.options.length-b.options.length)
 function search(k,remaining,min,d){
 if(++nodes>18000){stopped=true;return}
 if(k===all.length){seen++;for(let j=0;j<grid.length;j++)unions[j]|=d[j];return}
 let group=all[k]
 for(let o of group.options){
 if(stopped)return
 if(o.i<min||used.has(o.i)||o.constraints.some(([l,m])=>!(d[l]&m)))continue
 let next=d.slice();for(let [l,m] of o.constraints)next[l]&=m
 used.add(o.i)
 if(remaining>1)search(k,remaining-1,o.i+1,next)
 else search(k+1,all[k+1]?.n,0,next)
 used.delete(o.i)
 }}
 if(!issues.length&&count===expected&&count>0)search(0,all[0].n,0,domains)
 if(issues.length)status+=' Ověř karty a polohu kostiček ('+issues.join(', ')+').'
 else if(stopped)status+=' Příliš mnoho možností. Potvrď výšky ručně.'
 else if(count===expected&&count&&!seen)status+=' Nesedí kombinace karet a žetonů. Zkontroluj označená zvířata.'
 if(seen&&!stopped)grid.forEach((a,i)=>{
 if(a.lock||![1,2,4].includes(a.t))return
 let m=unions[i]
 if(m&&!(m&(m-1))){
 let h=Math.log2(m)
 a.uncertain=!!a.weak||[a.front,a.back].some(v=>v&&v.margin>.24&&v.h!==h)
 a.h=h;a.reason='Výška vychází z biotopů a polohy kostiček.';deduced++
 }})
 return {status,count,expected,deduced}
}
