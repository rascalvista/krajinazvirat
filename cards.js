function features(data,w,h){
 let step=6,n=Math.ceil(w/step),m=Math.ceil(h/step),buf=new Float32Array(n*m*3)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
 let k=3*((x/step|0)+(y/step|0)*n),i=4*(y*w+x)
 for(let c=0;c<3;c++)buf[k+c]+=data[i+c]/(step*step)
 }
 return function(x,y,width,height,skew,tilt,o){
 let l=0,r=0,g=0,b=0
 for(let j=0;j<8;j++)for(let i=0;i<6;i++){
 let u=(i-2.5)/6,v=(j-3.5)/8
 let k=3*(((x+width*u+skew*v)/step|0)+((y+height*v+tilt*u)/step|0)*n)
 r+=o[l++]=buf[k];g+=o[l++]=buf[k+1];b+=o[l++]=buf[k+2]
 }
 let mean=(r+g+b)/144
 for(let i=0;i<144;i++)o[i]-=mean
 }
}
function findCards(data,w,h,d){
 let build=features(data,w,h),feat=new Float32Array(144)
 let best=library.slice(0,5).map(()=>({loss:1e6}))
 function probe(p,only=-1){
 build(...p,feat)
 for(let k=0;k<best.length;k++){
 if(only>=0&&k!==only)continue
 let t=library[k][2],loss=0
 for(let i=0;i<144;i++){loss+=Math.abs(t[i]-feat[i]);if(loss>=best[k].loss)break}
 if(loss<best[k].loss)best[k]={loss,p}
 }}
 for(let a=d*2.35;a<d*4.25;a*=1.108){
 let b=a*1.39
 for(let y=b*.47;y<h-b*.46;y+=a*.085)for(let x=a*.46;x<w-a*.45;x+=a*.085)probe([x,y,a,b,0,0])
 }
 let found=[]
 best.forEach((v,k)=>{
 for(let f of [.09,.055,.03,.015])for(let j of [4,5,0,1,2,3]){
 let p=best[k].p;if(!p)return
 for(let dir of [-1,1]){let q=p.slice();q[j]+=dir*p[2]*f*(j<2?.5:1);probe(q,k)}
 }
 let {p,loss}=best[k], [name,values]=library[k]
 if(loss/144<17.5)found.push(readScore(name,values,p,1-loss/14400,k))
 })
 let art=matchArt(data,w,h,d).filter(a=>a.sim>=.88).sort((a,b)=>b.sim-a.sim)
 for(let obj of art){
 if(found.some(o=>o.name===obj.name||Math.abs(o.p[0]-obj.p[0])<obj.p[2]*.63&&Math.abs(o.p[1]-obj.p[1])<obj.p[3]*.63))continue
 found.push(readScore(obj.name,obj.v,obj.p,obj.sim,-1))
 }
 return found.sort((a,b)=>a.p[1]-b.p[1])
 function readScore(name,values,p,similarity,k){
 let [x,y,a,b,sk,tilt]=p
 let cubes=[]
 for(let j=0;j<values.length;j++){
 let v=-.435+j*.142,px=x+a*.42+sk*v,py=y+b*v+tilt*.42
 let max=0
 for(let sx of (k===2&&j>=2?[-.025,0,.03]:[-.085,-.055,-.025,0,.03,.055]))for(let sy of [-.025,.01,.04]){
 let c=0,light=255,dark=0
 for(let u=-4;u<=4;u++)for(let t=-4;t<=4;t++){
 let i=4*(Math.round(px+(sx+u*.012)*a)+w*Math.round(py+(sy+t*.009)*b))
 let r=data[i],g=data[i+1],bl=data[i+2]
 if(k<0){light=Math.min(light,g);dark=Math.max(dark,g)}
 if(r>70&&r>g*1.16&&g>bl*1.39&&r>bl*1.86&&g<132)c++
 }
 if(k>=0||dark-light>66)max=Math.max(max,c)}
 cubes.push(max)
 }
 let covered=0
 while(cubes[covered]>(k===1?10:k===2&&covered>=2?28:k<0?(catalog.find(a=>a[0]===name)[2]===5?53:39):17))covered++
 return {name,points:covered===values.length?0:values[covered],similarity,cubes,p}
 }
}
function matchArt(data,w,h,d){
 const W=w+1,integral=new Int32Array(W*(h+1)*3)
 for(let y=0;y<h;y++){
 let r=0,g=0,b=0
 for(let x=0;x<w;x++){
 let k=4*(y*w+x),a=3*(y*W+x+1),i=a+3*W
 integral[i]=integral[a]+(r+=data[k]);integral[i+1]=integral[a+1]+(g+=data[k+1]);integral[i+2]=integral[a+2]+(b+=data[k+2])
 }}
 const shape=new Float32Array(144)
 function extract([x,y,a,b,s,t]){
 if(x<.44*a||x>w-.44*a||y<.39*b||y>h-.4*b||a<d*2.15||a>d*4.4||b<a*1.14||b>a*1.95)return false
 let m=0,n=0,e=0,dx=Math.floor(a/12),dy=Math.floor(b/16)
 for(let j=0;j<8;j++)for(let i=0;i<6;i++){
 let u=(i-2.5)/6,v=(j-3.5)/8
 let X=Math.round(x+a*u+s*v),Y=Math.round(y+b*v+t*u)
 let A=3*(Math.max(0,X-dx)+Math.max(Y-dy,0)*W),B=3*(Math.min(w,X+dx)+Math.max(Y-dy,0)*W)
 let D=3*W*(Math.min(h,Y+dy)-Math.max(Y-dy,0))
 for(let z=0;z<3;z++){
 let q=(integral[B+D+z]-integral[A+D+z]-integral[B+z]+integral[A+z])/(4*dx*dy)
 shape[n++]=q;m+=q;e+=q*q
 }}
 m/=144
 let scale=Math.sqrt(e-144*m*m)
 let variance=0;for(let i=0;i<144;i+=3)variance+=((shape[i]+shape[i+1]+shape[i+2])/3-m)**2;if(variance<48*19*19)return false
 if(!(scale>210))return false
 normalize(shape)
 return true
 }
 function normalize(a){let r=0,g=0,b=0;for(let i=0;i<144;i+=3){r+=a[i];g+=a[i+1];b+=a[i+2]}let m=(r+g+b)/144,off=[r,g,b].map(x=>.84*x/48+.16*m);let e=0;for(let i=0;i<144;i++){a[i]-=off[i%3];e+=a[i]*a[i]}let div=Math.sqrt(e);for(let i=0;i<144;i++)a[i]/=div;return a}
 const templates=library.slice(5).map(([name,v,f])=>{
 
 return {name,v,f:normalize(Float32Array.from(f)),sim:0}
 })
 function probe(p,one){
 if(!extract(p))return
 for(let k=0;k<templates.length;k++){
 let obj=templates[k];if(one&&one!==obj)continue
 let sim=0,f=obj.f
 for(let j=0;j<144;j++)sim+=shape[j]*f[j]
 if(sim>obj.sim){obj.sim=sim;obj.p=p}
 }}
 for(let a=d*2.5;a<d*4.15;a*=1.14)for(let ratio of [1.36,1.66]){
 let b=a*ratio
 for(let y=.45*b;y<h-.44*b;y+=a*.103)for(let x=a*.46;x<w-a*.45;x+=a*.103)probe([x,y,a,b,0,0])
 }
 for(let obj of templates){
 if(obj.sim<.56)continue
 for(let step of [.10,.065,.04,.025,.015])for(let j of [4,5,0,1,2,3]){
 let p=obj.p
 for(let dir of [-1,1]){let q=p.slice();q[j]+=dir*p[2]*step*(j<2?.55:1);probe(q,obj)}
 }}
 return templates
}
