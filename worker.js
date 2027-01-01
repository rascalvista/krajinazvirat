importScripts('vision.js','patterns.js','cards.js','rules.js','depth.js')
onmessage=({data:{pixels,w,h,side,fixed,grid,reverse,angle}})=>{
 try{
 if(grid)return postMessage(depthScan(pixels,w,h,grid,side,reverse,angle))
 let b=scanBoard(pixels,w,h,side,fixed)
 if(!b||(!fixed&&(b.quality<4.2||b.cells.filter(a=>a.t).length<12)))return postMessage({failed:true})
 postMessage({progress:true})
 for(let a of b.cells)a.cube=isCube(amber(pixels,w,h,a,b.P),a.t)
 let cards=findCards(pixels,w,h,b.P[2])
 postMessage({cells:b.cells,quality:b.quality,cards:cards.map(c=>[c.name,c.points]),w,h})
 }catch(e){postMessage({failed:true})}
}
