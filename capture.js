let live=null
function endCamera(){
 let c=live;if(!c)return
 live=null;clearInterval(c.timer);window.removeEventListener('deviceorientation',c.tilt)
 c.stream?.getTracks().forEach(t=>t.stop())
}
window.addEventListener('pagehide',endCamera)
window.addEventListener('visibilitychange',()=>{if(document.hidden&&live)leaveCamera()})
function leaveCamera(){endCamera();scan(idx)}
const instructions=[
 'Foť shora. Políčka srovnej s obrysy. Karty nech kolem desky, všechny stejně otočené.',
 'Přesuň telefon k dolní hraně desky a nakloň ho asi o 45°. Desku nech na místě. Karty už nepotřebuješ.',
 'Přejdi na protější stranu stolu a foť zpátky pod úhlem 45°. Horní hrana původní desky je teď nejblíž k tobě.'
]
function filePick(step,label){
 return '<label class="photo choosefile">'+label+'<input type="file" accept="image/*" onchange="fromGallery(this,'+step+')"></label>'
}
function fromGallery(input,step){
 if(!input.files.length)return
 endCamera()
 if(step)readDepth(input.files[0],step,null)
 else readPhoto(input)
}
function cameraLinks(step){
 return btn(icon('camera')+['Fotit s naváděním','Vyfotit zešikma','Vyfotit z druhé strany'][step],'camera('+step+')','primary')+filePick(step,'Vybrat fotku z galerie')
}
async function camera(step){
 stopScan();let cam=live={step,angle:null}
 let permission
 try{if(typeof DeviceOrientationEvent!=='undefined'&&typeof DeviceOrientationEvent.requestPermission==='function')permission=DeviceOrientationEvent.requestPermission().catch(()=>null)}catch{}
 by('view').innerHTML='<div class="lens"><div class="row"><b>'+['1 · Pohled shora','2 · Výška žetonů','3 · Opačný pohled'][step]+'</b>'+btn('Zavřít','leaveCamera()')+'</div><p>'+instructions[step]+'</p><div id="finder"><video playsinline muted autoplay></video><canvas></canvas></div><div id="gauge">Čekám na fotoaparát…</div><div class="stability"><i></i></div><div class="row"><label><input id="autoShot" type="checkbox" checked> Automatická spoušť</label>'+btn('Vyfotit','shutter()','snap')+'</div>'+filePick(step,'Vybrat fotku z galerie')+'</div>'
 window.scrollTo(0,0)
 let video=document.querySelector('#finder video'),overlay=document.querySelector('#finder canvas')
 cam.tilt=e=>{
 if(e.beta==null||e.gamma==null)return
 let rad=Math.PI/180
 cam.angle=Math.acos(Math.max(-1,Math.min(1,Math.cos(e.beta*rad)*Math.cos(e.gamma*rad))))/rad
 cam.b=e.beta;cam.g=e.gamma
 }
 window.addEventListener('deviceorientation',cam.tilt)
 try{
 let stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1920},height:{ideal:1440}},audio:false})
 if(live!==cam){stream.getTracks().forEach(t=>t.stop());return}
 cam.stream=stream;video.srcObject=stream;await video.play()
 if(live!==cam)return
 cam.video=video
 let tiny=document.createElement('canvas'),ctx=tiny.getContext('2d',{willReadFrequently:true})
 tiny.width=140;tiny.height=Math.round(140*video.videoHeight/video.videoWidth)
 overlay.width=700;overlay.height=tiny.height*5
 let pen=overlay.getContext('2d'),last=null,start=0
 cam.timer=setInterval(()=>{
 if(!video.videoWidth||live!==cam)return
 let w=tiny.width,h=tiny.height,now=performance.now(),angle=cam.angle
 ctx.drawImage(video,0,0,w,h)
 let pixels=ctx.getImageData(0,0,w,h).data,diff=0
 if(last)for(let i=0;i<pixels.length;i+=16)diff+=Math.abs(pixels[i+1]-last[i+1])
 let still=last&&diff*16/pixels.length<6;last=pixels
 let ratio=step?.707:1,d=Math.min(w/(g.side?6.25:4.7),h/((g.side?4:5)*ratio))*(step?.79:.65)
 let sites=layout(g.side).map(a=>{
 let f=step?1/(1-.042*a.y):1
 return [w/2+d*.866*a.x*f,h*(step?.53:.5)+d*a.y*ratio*f,d*f]
 })
 let hits=0,distinct=new Set
 for(let [x,y,size] of sites){
 let freq=Array(8).fill(0)
 for(let j=0;j<12;j++){
 let t=j*Math.PI/6,i=4*(Math.round(x+Math.cos(t)*size*.3)+w*Math.round(y+Math.sin(t)*size*.3*ratio))
 let kind=color(pixels[i],pixels[i+1],pixels[i+2])
 if(kind>0&&kind<7&&++freq[kind]===6){hits++;distinct.add(kind)}
 }}
 let aligned=hits>=sites.length*(step?.45:.60)&&distinct.size>=2
 let flat=angle!==null&&Math.abs(angle-(step?45:0))<=(step?9:7)
 let ready=flat&&still&&aligned
 start=ready?(start||now):0
 let progress=start?Math.min(1,(now-start)/1350):0
 pen.clearRect(0,0,overlay.width,overlay.height)
 pen.save();pen.scale(5,5);pen.strokeStyle=ready?'#74ffae':'#fff9decc';pen.lineWidth=.48
 for(let [x,y,size] of sites){pen.beginPath();pen.ellipse(x,y,size*.45,size*.45*ratio,0,0,Math.PI*2);pen.stroke()}
 let edgeX=g.side?3.2:2.33,edgeY=g.side?2.08:2.58
 pen.beginPath()
 for(let [x,y] of [[-edgeX,-edgeY],[edgeX,-edgeY],[edgeX,edgeY],[-edgeX,edgeY]]){
 let f=step?1/(1-.042*y):1
 pen.lineTo(w/2+x*d*f,h*(step?.53:.5)+y*d*f*ratio)
 }
 pen.closePath();pen.stroke()
 if(angle!==null){
 let rot=(window.screen?.orientation?.angle||window.orientation||0)*Math.PI/180
 let dx=cam.g*Math.cos(rot)+cam.b*Math.sin(rot),dy=cam.b*Math.cos(rot)-cam.g*Math.sin(rot)
 if(step){dx=0;dy=angle-45}
 let scale=5/Math.max(14,Math.hypot(dx,dy))
 pen.beginPath();pen.arc(w/2,8,6,0,Math.PI*2);pen.fillStyle='#153e3fd9';pen.fill();pen.stroke()
 pen.beginPath();pen.arc(w/2+dx*scale,8+dy*scale,1.65,0,Math.PI*2);pen.fillStyle=flat?'#74ffae':'#ffce75';pen.fill()
 }
 pen.restore()
 let box=by('finder');box.classList.toggle('ready',ready)
 let text=angle===null?'Bez senzoru · použij spoušť':!flat?step?'Nakloň na 45°':'Srovnej telefon vodorovně':!aligned?'Srovnej žetony s obrysy':!still?'Drž telefon v klidu':'Poloha sedí'
 by('gauge').textContent=(angle===null?'':Math.round(angle)+'° · ')+text
 document.querySelector('.stability i').style.width=progress*100+'%'
 if(progress===1&&by('autoShot').checked)shutter()
 },150)
 }catch{
 if(live!==cam)return
 endCamera();by('view').innerHTML='<h3>Živý náhled není dostupný</h3><p>Zkontroluj oprávnění fotoaparátu nebo vyber snímek. '+instructions[step]+'</p>'+filePick(step,'Vybrat fotku')+btn('Zpět','scan(idx)')
 }
}
function shutter(){
 let c=live,v=c?.video;if(!v?.videoWidth)return
 let canvas=document.createElement('canvas');canvas.width=v.videoWidth;canvas.height=v.videoHeight
 canvas.getContext('2d').drawImage(v,0,0)
 endCamera();let id=requestId
 canvas.toBlob(file=>{
 if(id!==requestId||live)return
 if(!file){scan(idx);return}
 if(c.step)readDepth(file,c.step,c.angle)
 else readPhoto({files:[file]})
 },'image/jpeg',.97)
}
async function readDepth(file,step,angle){
 stopScan();let token=requestId,url=URL.createObjectURL(file)
 by('view').innerHTML='<div class="scanning"><progress></progress><p>Porovnávám výšky s pohledem shora…</p>'+btn('Zrušit','scan(idx)')+'</div>'
 function fail(){
 if(token!==requestId)return
 stopScan();by('view').innerHTML='<h3>Pohledy se neshodují</h3><p>Výšky jsem ponechal. '+instructions[step]+'</p>'+cameraLinks(step)+btn('Zpět ke kontrole','scan(idx)','manual')
 }
 try{
 let img=new Image;img.src=url;await img.decode()
 if(token!==requestId)return
 let w=800,h=Math.round(w*img.height/img.width)
 if(h<320||h>1850)throw Error()
 let canvas=document.createElement('canvas');canvas.width=w;canvas.height=h
 let ctx=canvas.getContext('2d');ctx.drawImage(img,0,0,w,h)
 let pixels=ctx.getImageData(0,0,w,h).data
 job=new Worker('worker.js');job.onerror=fail
 job.onmessage=({data:r})=>{
 if(token!==requestId)return
 if(r.failed||!r.votes)return fail()
 stopScan()
 let p=player(),key=step===1?'front':'back'
 p.grid.forEach((a,i)=>a[key]=r.votes[i]);p[key]=true
 review()
 }
 job.postMessage({pixels,w,h,side:g.side,grid:player().grid,reverse:step===2,angle:angle>=32&&angle<=58?angle:null},[pixels.buffer])
 }catch{fail()}finally{URL.revokeObjectURL(url)}
}
function heightPanel(p,info){
 let n=p.grid.filter(a=>a.uncertain).length,stage=p.front?2:1
 let note=p.front?(p.back?'Oba šikmé pohledy zpracovány.':n?'Některé žetony jsou nejasné. Zkus ještě opačný pohled.':'Výšky zkontrolovány zešikma.'):'Přidej šikmý pohled pro kontrolu výšek. Stačí zabrat samotnou desku.'
 by('heights').innerHTML='<div class="row"><b>'+['Pohled shora','Dva pohledy','Tři pohledy'][+!!p.front + +!!p.back]+'</b><span>'+n+' ke kontrole</span></div><div class="quiet">'+note+'</div>'+(!p.front||(!p.back&&n)?cameraLinks(stage):'')+'<details><summary>Další možnosti focení</summary>'+cameraLinks(1)+(p.front?cameraLinks(2):'')+'</details>'
 by('evidence').innerHTML='<b>Kostičky zvířat · '+info.count+' / '+info.expected+'</b><p class="'+(info.status?'alert':'quiet')+'">'+esc(info.status||'Počet na desce odpovídá kartám.')+'</p><p class="quiet">Výšky odvozené z biotopů · '+info.deduced+'. Zlatý čtvereček označuje kostičku. Klepnutím na žeton ji přidáš nebo odebereš.</p>'
}
function refreshModel(){
 let p=player()
 if(!p.grid||!by('heights'))return
 let info=reconcile(p);p.v=terrain(p.grid,g.side);drawGrid();heightPanel(p,info)
}
function toggleCube(j){
 let a=player().grid[j];a.cube=!a.cube
 by('pick').close();update()
}
function unlock(j){player().grid[j].lock=false;by('pick').close();update()}
