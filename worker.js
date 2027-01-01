importScripts('vision.js','patterns.js','cards.js')
onmessage=({data:{pixels,w,h,side,fixed}})=>{
 try{
 let b=scanBoard(pixels,w,h,side,fixed)
 if(!b||(!fixed&&(b.quality<4.2||b.cells.filter(a=>a.t).length<12)))return postMessage({failed:true})
 postMessage({progress:true})
 let cards=findCards(pixels,w,h,b.P[2])
 postMessage({cells:b.cells,quality:b.quality,cards:cards.map(c=>[c.name,c.points]),w,h})
 }catch(e){postMessage({failed:true})}
}
