import * as T from 'three'
const patterns=new Map<string,T.CanvasTexture>()

function pattern(material:string){
 const existing=patterns.get(material)
 if(existing)return existing
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=128
 const ctx=canvas.getContext('2d')!
 ctx.fillStyle='#fff'
 ctx.fillRect(0,0,128,128)
 let seed=11
 function rand(){seed=(seed*16807)%2147483647;return seed/2147483647}
 ctx.fillStyle='#0000001a'
 if(material==='Tile'||material==='Wood'){
 for(let row=0;row<128;row+=material==='Wood'?16:32)ctx.fillRect(0,row,128,1)
 if(material==='Tile')for(let x=0;x<128;x+=32)ctx.fillRect(x,0,1,128)
 else for(let row=0;row<8;row++)ctx.fillRect(row%2*64,row*16,1,16)
 }
 if(material==='Marble'){
 ctx.strokeStyle='#0000001c'
 for(let n=0;n<8;n++){
 ctx.beginPath();ctx.moveTo(128*rand(),0);ctx.bezierCurveTo(rand()*128,40,rand()*128,80,128*rand(),128);ctx.stroke()
 }
 }
 for(let n=0;n<1100;n++)ctx.fillRect(rand()*128,rand()*128,material==='Wood'?rand()*22:1,material==='Stone'?3:.7)
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace
 map.wrapS=map.wrapT=T.RepeatWrapping
 patterns.set(material,map)
 return map
}

export function texture(material:string,w:number,d:number){
 if(['Glass','Metal','Paint'].includes(material))return null
 // The clones share one pixel source. Each object still controls its UV scale.
 const map=pattern(material).clone()
 map.repeat.set(Math.max(.5,w/2),Math.max(.5,d/2))
 return map
}
