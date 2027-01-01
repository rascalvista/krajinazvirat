let job,requestId=0,working,marks=[]
const player=()=>g.ps[idx],by=id=>document.getElementById(id)
function stopScan(){endCamera();requestId++;job?.terminate();job=null}
function picker(text){return '<label class="primary scanpick">'+icon('camera')+text+'<input type="file" accept="image/*" aria-label="'+text+'" onchange="readPhoto(this)"></label>'}
function scan(i){
 stopScan();idx=i
 let p=player(),ready=p.grid&&p.grid.length===layout(g.side).length
 show(title(esc(name(p,i)),btn('Zpět','setup()','textbtn'))+'<div class="tabs">'+g.ps.map((q,j)=>btn(esc(name(q,j))+(q.grid||sum(q)?' · '+sum(q):''),'scan('+j+')',j===i?'on':'')).join('')+'</div><div id="view"></div>',true)
 if(ready){review();return}
 by('view').innerHTML='<h3>Vyfoť krajinu i karty</h3><p>Foť shora, horní hranu desky drž vodorovně. Deska by měla zabrat aspoň třetinu šířky fotky. Všechny karty otoč stejně a nech mezi nimi mezery.</p>'+cameraLinks(0)+'<p class="quiet">Zpracování probíhá v telefonu. Fotka se nikam neposílá. Porovnávám 32 karet základní hry. Duchy přírody doplň ručně.</p>'+btn('Zadat ručně'+(sum(p)?' · '+sum(p)+' b.':''),'edit(idx)','manual')
}
async function readPhoto(input){
 let file=input.files[0];if(!file)return
 if((player().grid||sum(player()))&&!confirm('Nahradit bodování tohoto hráče, pokud se načte nová deska?')){input.value='';if(by('finder'))scan(idx);return}
 stopScan();let token=requestId,url=URL.createObjectURL(file)
 by('view').innerHTML='<p>Načítám fotku…</p>'
 try{
 let img=new Image;img.src=url;await img.decode()
 if(token!==requestId){URL.revokeObjectURL(url);return}
 let w=800,h=Math.round(img.height*w/img.width)
 if(h>1850||h<320)throw Error()
 let canvas=document.createElement('canvas');canvas.width=w;canvas.height=h
 let ctx=canvas.getContext('2d');ctx.imageSmoothingQuality='high';ctx.drawImage(img,0,0,w,h)
 working={url,pixels:ctx.getImageData(0,0,w,h).data,w,h,side:g.side}
 if(photos[idx])URL.revokeObjectURL(photos[idx]);photos[idx]=url
 runScan()
 }catch{URL.revokeObjectURL(url);by('view').innerHTML='<p>Fotku se nepodařilo načíst. Zkus běžný snímek JPG nebo PNG.</p>'+picker('Vybrat jinou fotku')+btn('Zpět','scan(idx)')}
}
function runScan(fixed=null){
 stopScan();let token=requestId
 by('view').innerHTML='<div class="scanning"><progress></progress><p id="phase">Hledám žetony a jejich sousedy…</p>'+btn('Zrušit','scan(idx)')+'</div>'
 const failed=()=>{if(token!==requestId)return;stopScan();align()}
 try{
 job=new Worker('worker.js');job.onerror=failed
 job.onmessage=({data:r})=>{
 if(token!==requestId)return
 if(r.failed)return failed()
 if(r.progress){by('phase').textContent='Porovnávám karty a kostičky…';return}
 stopScan()
 let p=player();delete p.front;delete p.back
 p.grid=r.cells.map(a=>({x:a.x,y:a.y,t:a.t,h:a.h,base:a.h,cube:a.cube,weak:a.conf<10,uncertain:a.conf<10||[1,2,4].includes(a.t)}))
 p.cards=r.cards;p.v=terrain(p.grid,g.side);save();review()
 }
 job.postMessage({...working,fixed})
 }catch{failed()}
}
function align(){
 marks=[]
 by('view').innerHTML='<h3>Zaměřit desku</h3><p id="target">Klepni na střed levého horního políčka.</p><div class="source" id="src"><img draggable="false" alt="Zaměření desky" src="'+photos[idx]+'"></div>'+btn('Zkusit znovu','align()')+btn('Zpět','scan(idx)')+picker('Jiná fotka')
 by('src').onclick=e=>{
 let rect=by('src').getBoundingClientRect(),x=(e.clientX-rect.x)/rect.width,y=(e.clientY-rect.y)/rect.height
 marks.push([x*working.w,y*working.h]);by('src').insertAdjacentHTML('beforeend','<i class="pin" style="left:'+x*100+'%;top:'+y*100+'%"></i>')
 if(marks.length<3){by('target').textContent='Teď střed '+(marks.length===1?'pravého horního':'levého dolního')+' políčka.';return}
 let [[a,b],[c,d],[e1,f]]=marks,n=g.side?6:4,m=g.side?3:4
 if(c-a<65||f-b<60){align();by('target').textContent='Body jsou moc blízko nebo v jiném pořadí. Začni vlevo nahoře.';return}
 runScan([(c+e1)/2,(d+f)/2,(c-a)/n,(f-b)/m,(e1-a)/m,(d-b)/n,0])
 }
}
const kinds=['Prázdné','Strom','Hora','Pole','Budova','Voda','Kmen'],colors=['#f7efdb','#68853b','#697586','#f3c14c','#bc4558','#207c99','#835339']
function mark(t,h){return (t===6?'◉':t===0?'–':icon(['','tree','mount','field','home','water'][t]))+([1,2].includes(t)?h:t===4&&h===1?'1':'')}
function shade(t){return 'background:'+colors[t]+';color:'+([0,3].includes(t)?'#543f29':'white')+';'}
function drawGrid(){
 let p=player(),x=g.side?6:4,y=g.side?3:4,w=x*.866+1.25,h=y+1.25
 by('grid').innerHTML='<div class="mosaic" style="aspect-ratio:'+w+'/'+h+'">'+p.grid.map((a,j)=>'<button aria-label="'+kinds[a.t]+' '+a.h+', políčko '+(j+1)+'" onclick="chooseTile('+j+')" class="tile '+(a.uncertain?'check':'')+'" style="'+shade(a.t)+'left:'+(50+a.x*.866/w*100)+'%;top:'+(50+a.y/h*100)+'%;width:'+89/w+'%">'+mark(a.t,a.h)+(a.cube?'<i class=cube aria-label=kostička></i>':'')+(a.reason?'<i class=deduced>✓</i>':'')+'</button>').join('')+'</div>'
}
function chooseTile(j){
 let dialog=by('pick')
 dialog.innerHTML='<div class="row"><h3>Co je na políčku?</h3>'+btn(icon('close'),"by('pick').close()")+'</div><div class="choice">'+[[1,1],[2,1],[1,2],[2,2],[1,3],[2,3],[3,1],[5,1],[4,2],[4,1],[6,1],[0,1]].map(([t,h])=>btn('<span class="key" style="'+shade(t)+'">'+mark(t,h)+'</span>'+(t===4&&h===1?'Jen červený':kinds[t]+(t===1||t===2?' × '+h:'')),'tile('+j+','+t+','+h+')')).join('')+'</div>'
 let a=player().grid[j]
 dialog.innerHTML+=(a.reason?'<p class="quiet">'+a.reason+'</p>':'')+(a.t&&a.t!==6?btn(a.cube?'Odebrat kostičku':'Přidat kostičku','toggleCube('+j+')','photo'):'')+(a.lock?btn('Vrátit automatický odhad','unlock('+j+')','manual'):'')
 dialog.showModal()
}
function tile(j,t,h){by('pick').close();let p=player();Object.assign(p.grid[j],{t,h,uncertain:false,lock:true,weak:false,front:null,back:null,cube:!!t&&t!==6&&p.grid[j].cube});p.v=terrain(p.grid,g.side);drawGrid();update()}
function review(){
 let p=player()
 by('view').innerHTML='<div class="scanhead row"><b>Zkontroluj odhad</b><strong id="points"></strong></div><div id="heights"></div><div id="grid"></div><div id="evidence"></div><dialog id="pick"></dialog><div class="quiet">Klepnutím opravíš políčko. Číslo udává výšku. Ověř hlavně přerušovaně označené žetony a výšky sloupků.</div>'+(photos[idx]?'<details><summary>Porovnat s fotkou</summary><img src="'+photos[idx]+'" alt="Původní krajina">'+(working?.url===photos[idx]?btn('Zaměřit tři rohy znovu','align()'):'')+'</details>':'')+'<h3>Karty zvířat</h3><div class="quiet">Zkontroluj počet karet a body. Vyber nejvyšší odkryté číslo, nebo 0, když jsou všechna zakrytá. Klepnutím na název změníš zvíře.</div><div id="cards"></div>'+btn(icon('plus')+'Přidat kartu','cardPicker()','textbtn')+'<div id="summary"></div>'+btn(idx<g.ps.length-1?'Potvrdit a pokračovat':'Potvrdit a vyhodnotit','advance()','primary')+btn('Nová fotka','rescan()','manual')+btn('Přejít na ruční zadání','manual()','manual')
 cards();update();window.scrollTo(0,0)
}
function rescan(){by('view').innerHTML=cameraLinks(0)+btn('Zpět','scan(idx)')}
function manual(){delete player().grid;edit(idx)}
function advance(){if(player().cards.some(a=>a[1]===null)){alert('U nejasné karty vyber počet bodů.');return}if(idx<g.ps.length-1)scan(idx+1);else results()}
function addCard(){player().cards.push(['',0]);cards();update()}
if('serviceWorker' in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{document.body.insertAdjacentHTML('beforeend','<div id="offline" class="quiet" style="position:fixed;bottom:2px;right:5px;font-size:12px;background:#fff9eb;padding:2px 6px;border-radius:4px;pointer-events:none">Připraveno offline</div>');setTimeout(()=>by('offline')?.remove(),4500)}).catch(()=>{}))
const suits=['','Voda','Budovy','Stromy','Hory','Pole']
function cardPicker(replace=-1){
 let dlg=by('pick')
 dlg.innerHTML='<div class="row"><h3>Vyber kartu</h3>'+btn(icon('close'),"by('pick').close()")+'</div><p class="quiet">Podle barvy pravého okraje karty</p>'+suits.slice(1).map((s,j)=>'<section class="family"><strong>'+coin([1,3,0,4,2][j])+s+'</strong><div>'+catalog.map(([n,v,c],i)=>c===j+1?btn(n,'selectAnimal('+i+','+replace+')'):'').join('')+'</div></section>').join('')+btn('Jiná karta · ručně',"by('pick').close();addCard()",'textbtn')
 dlg.showModal();dlg.scrollTop=0
}
function selectAnimal(i,j){
 let [n,values]=catalog[i],a=player().cards
 if(a.some(([k],l)=>l!==j&&k===n)){alert('Tuhle kartu už máš v seznamu.');return}
 if(j<0)j=a.length===1&&!a[0][0]&&!a[0][1]?0:a.length
 a[j]=[n,null]
 by('pick').close();cards();update();by('animal'+j).scrollIntoView({block:'center'})
}
function pickScore(j,n){player().cards[j][1]=n;cards();update()}
function animalLine(a,j){
 let c=catalog.find(([name])=>name===a[0])
 if(!c)return ''
 return '<div class="animal" id="animal'+j+'"><div class="row">'+btn(coin([0,1,3,0,4,2][c[2]])+c[0],'cardPicker('+j+')')+'<span class="grow"></span>'+remove('player().cards.splice('+j+',1);cards();update()')+'</div><div class="scores">'+[0,...c[1].slice().reverse()].map(v=>'<button aria-pressed="'+(v===a[1])+'" onclick="pickScore('+j+','+v+')">'+v+'</button>').join('')+'</div></div>'
}
