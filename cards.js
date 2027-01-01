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
 let best=library.map(()=>({loss:1e6}))
 function probe(p,only=-1){
 build(...p,feat)
 for(let k=0;k<library.length;k++){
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
 let [x,y,a,b,sk,tilt]=p
 let cubes=[]
 for(let j=0;j<values.length;j++){
 let v=-.435+j*.142,px=x+a*.42+sk*v,py=y+b*v+tilt*.42
 let max=0
 for(let sx of [-.085,-.055,-.025,0,.03,.055])for(let sy of [-.025,.01,.04]){
 let c=0
 for(let u=-4;u<=4;u++)for(let t=-4;t<=4;t++){
 let i=4*(Math.round(px+(sx+u*.012)*a)+w*Math.round(py+(sy+t*.009)*b))
 let r=data[i],g=data[i+1],bl=data[i+2]
 if(r>70&&r>g*1.16&&g>bl*1.39&&r>bl*1.86&&g<132)c++
 }
 max=Math.max(max,c)}
 cubes.push(max)
 }
 let covered=0
 while(cubes[covered]>(k===1?10:17))covered++
 found.push({name,points:covered===values.length?0:values[covered]||null,loss:Math.round(loss/144),cubes,p})
 })
 return found.filter(a=>a.loss<=17).sort((a,b)=>a.loss-b.loss)
}
