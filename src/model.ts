import {pathArea,validOutline,contains} from './outline'
export const materials=['Wood','Marble','Concrete','Glass','Stone','Metal','Fabric','Tile','Paint']
export type Point={x:number,y:number}
export const lightColors={Warm:'#ffbc78',Neutral:'#fff4e5',Cool:'#cce5ff'}
export const doorSwings={
 'start-right':'Start hinge · right side',
 'end-right':'End hinge · right side',
 'start-left':'Start hinge · left side',
 'end-left':'End hinge · left side'
}
export type Item=Point & {
 doorSwing?:keyof typeof doorSwings
 canvasLocked?:boolean
 lightTone?:keyof typeof lightColors
 id:string; kind:string; name:string; w:number; d:number; h:number; angle:number
 color:string; material:string; thickness:number; elevation:number; cost:number
 brightness?:number;outline?:Point[];facade?:string;anchor?:{id:string; side:number; fraction:number}
}
export type Viewpoint={id:string;name:string;walk:boolean;position:[number,number,number];target:[number,number,number];rotation:[number,number]}
export type Floor={name:string;height:number;items:Item[];viewpoints?:Viewpoint[]}
export const terrainColors={
 Lawn:'#a4b89a',Sand:'#dbc6a5',Gravel:'#aaa79e',Snow:'#eef4f7',Meadow:'#72936d'
}
export type Environment={terrain:keyof typeof terrainColors;sunAngle:number}
export const defaultEnvironment:Environment={terrain:'Lawn',sunAngle:32}
export type Project={name:string;environment?:Environment;challenge?:string;floors:Floor[]}
export const uid=()=>crypto.randomUUID()
export const rad=(angle:number)=>angle*Math.PI/180
export const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(n,max))
export const round=(n:number)=>Math.round(n*100)/100
export function rotate({x,y}:Point,angle:number){
 const a=rad(angle)
 return {x:x*Math.cos(a)-y*Math.sin(a),y:x*Math.sin(a)+y*Math.cos(a)}
}
export function local(p:Point,i:Item){return rotate({x:p.x-i.x,y:p.y-i.y},-i.angle)}
export function world(p:Point,i:Item){const v=rotate(p,i.angle);return {x:v.x+i.x,y:v.y+i.y}}
export const catalog:Record<string,[number,number,number,string,string,number]>={
 Room:[5,4,2.8,'#ebd7b8','Wood',0],Wall:[3,.16,2.8,'#f6f4ef','Paint',0],
 Door:[.95,.18,2.1,'#be9063','Wood',0],Window:[1.5,.18,1.35,'#9fd5df','Glass',0],
 Sofa:[2.4,.95,.85,'#819884','Fabric',900],Bed:[1.8,2.15,.66,'#adbfcd','Fabric',780],
 Table:[1.7,.9,.76,'#bc9167','Wood',340],Chair:[.52,.52,.88,'#dab17d','Wood',95],
 Armchair:[.94,.92,.87,'#b57155','Fabric',390],
 'Coffee table':[1.12,.74,.4,'#e4d8c4','Marble',220],
 Rug:[2.8,2,.02,'#cc8669','Fabric',155],Plant:[.57,.57,1.1,'#558769','Stone',45],
 Stairs:[1.1,3.4,2.8,'#bd946e','Wood',0],Balcony:[4,1.6,1,'#a99888','Stone',0],
 'Hip roof':[7.5,5.5,1.6,'#aa654e','Tile',0],
 'Gable roof':[7.5,5.5,1.6,'#914c3c','Tile',0],'Flat roof':[7,5,.2,'#c9bdb1','Concrete',0],
 Desk:[1.35,.72,.75,'#b79477','Wood',285],Wardrobe:[1.8,.6,2.1,'#c6ae93','Wood',640],
 Bookshelf:[1.3,.36,1.9,'#a07d5c','Wood',190],Bench:[1.5,.48,.48,'#976844','Wood',110],
 'Kitchen island':[2,.98,.92,'#e9dfd1','Marble',1150],Dishwasher:[.6,.6,.85,'#b6c1c4','Metal',470],
 'Bar stool':[.42,.42,.66,'#bf865d','Wood',95],
 Counter:[1.8,.65,.9,'#d6d1c6','Marble',490],Fridge:[.8,.7,1.9,'#c4ccce','Metal',820],
 Oven:[.65,.65,.91,'#525b5d','Metal',630],Sink:[.92,.62,.9,'#d9e4e7','Metal',215],
 Bath:[1.8,.82,.59,'#f2f5f5','Tile',599],Toilet:[.48,.75,.82,'#f9fcff','Tile',220],
 Shower:[.95,.95,2.1,'#b7dcde','Glass',450],Lamp:[.42,.42,1.55,'#ffcf77','Fabric',110],
 Curtains:[2,.16,2.35,'#bd8569','Fabric',135],Painting:[1,.06,.8,'#cca277','Paint',70],
 Mirror:[.7,.07,1.2,'#bcd3dd','Glass',78],Vase:[.25,.25,.42,'#bb8065','Stone',29],
 Garden:[3,2,.04,'#7a995e','Stone',0],Pool:[6,3,.12,'#52c2cb','Tile',0],
 Terrace:[5,3,.09,'#dbc7a7','Wood',0],Garage:[3.4,5.6,2.55,'#c9c5b9','Concrete',0],
 Fence:[4,.12,1.15,'#966445','Wood',0],Path:[1.2,4,.035,'#b5b3a5','Stone',0],
 Tree:[2.3,2.3,3.8,'#557e4d','Wood',160],Lounger:[.76,2,.48,'#efe6ce','Fabric',170],
 Lantern:[.22,.22,.85,'#ffd280','Metal',60],
 Pergola:[3.6,3,2.6,'#ae8056','Wood',850],
 Planter:[1.5,.55,.85,'#b56c51','Stone',95],
}
export function create(kind:string,x:number,y:number,props:Partial<Item>={}):Item{
 const [w,d,h,color,material,cost]=catalog[kind]
 return {kind,id:uid(),name:kind,w,d,h,color,material,cost,x,y,angle:0,thickness:.16,elevation:kind==='Window'?.85:0,...props}
}
export const isLight=(item:Item)=>item.kind==='Lamp'||item.kind==='Lantern'
export const opening=(i:Item)=>['Door','Window'].includes(i.kind)
export function doorSwingAxes(i:Item){
 const swing=i.doorSwing??'start-right'
 return {across:swing.startsWith('start')?1:-1,swing:swing.endsWith('right')?1:-1}
}
export function profile(i:Item):Point[]{
 const corners=i.outline??[{x:-.5,y:-.5},{x:.5,y:-.5},{x:.5,y:.5},{x:-.5,y:.5}]
 return corners.map(p=>({x:p.x*i.w,y:p.y*i.d}))
}
export const roomArea=(i:Item)=>Math.abs(pathArea(profile(i)))
export const insideRoom=(p:Point,i:Item)=>contains(profile(i),local(p,i))
export function edges(i:Item){
 if(i.kind==='Wall')return [i]
 if(i.kind!=='Room')return []
 const corners=profile(i)
 return corners.map((a,side)=>{
 const b=corners[(side+1)%corners.length]
 const dx=b.x-a.x,dy=b.y-a.y
 return {...i,...world({x:(a.x+b.x)/2,y:(a.y+b.y)/2},i),w:Math.hypot(dx,dy),d:i.thickness,angle:i.angle+Math.atan2(dy,dx)*180/Math.PI,color:'#faf8f2',material:'Paint'}
 })
}
export function customRoom(points:Point[],height:number){
 if(!validOutline(points))return
 const xs=points.map(p=>p.x),ys=points.map(p=>p.y)
 const minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys)
 const x=(minX+maxX)/2,y=(minY+maxY)/2,w=maxX-minX,d=maxY-minY
 const cw=pathArea(points)>0?points:points.slice().reverse()
 return create('Room',x,y,{w,d,h:height,outline:cw.map(p=>({x:(p.x-x)/w,y:(p.y-y)/d}))})
}
export function attach(i:Item,items:Item[]):Item{
 let best=Infinity
 let anchor:Item['anchor']
 for(const item of items)edges(item).forEach((edge,side)=>{
 const {x,y}=local(i,edge)
 const dist=Math.hypot(y,Math.max(0,Math.abs(x)-edge.w/2))
 if(dist<best){best=dist;anchor={id:item.id,side,fraction:x/edge.w}}
 })
 return {...i,anchor}
}
export function resolve(items:Item[]){
 return items.map(i=>{
 const a=i.anchor
 if(!a)return i
 const edge=hostEdge(i,items)
 if(!edge)return i
 const w=Math.min(edge.w,i.w),x=clamp(a.fraction*edge.w,(w-edge.w)/2,(edge.w-w)/2)
 const elevation=Math.max(0,Math.min(i.elevation,edge.h-.05))
 return {...i,...world({x,y:0},edge),angle:edge.angle,w,d:edge.d+.02,h:Math.min(i.h,edge.h-elevation),elevation}
 })
}
// Split wall solids at every opening boundary, including shared walls.
export function solids(edge:Item,items:Item[]){
 const cuts=items.filter(opening).filter(i=>Math.abs(Math.sin(rad(i.angle-edge.angle)))<.001&&Math.abs(local(i,edge).y)<.025).map(i=>{
 const x=local(i,edge).x
 return {left:Math.max(-edge.w/2,x-i.w/2),right:Math.min(edge.w/2,x+i.w/2),bottom:i.elevation,top:i.elevation+i.h}
 }).filter(c=>c.right>c.left).sort((a,b)=>a.bottom-b.bottom)
 const stops=[-edge.w/2,...cuts.flatMap(c=>[c.left,c.right]),edge.w/2].sort((a,b)=>a-b)
 const result:Item[]=[]
 for(let n=1;n<stops.length;n++){
 const a=stops[n-1],b=stops[n]
 if(b-a<.001)continue
 let bottom=0
 function add(top:number){
 const h=Math.min(top,edge.h)-bottom
 if(h>.001)result.push({...edge,...world({x:(a+b)/2,y:0},edge),w:b-a,h,elevation:bottom})
 }
 for(const c of cuts)if(c.left<b&&c.right>a){add(c.bottom);bottom=Math.max(bottom,c.top)}
 add(edge.h)
 }
 return result
}
export const roofs=['Gable roof','Flat roof','Hip roof']
export function hipRidge({w,d}:Item){
 const x=Math.max(0,(w-d)/2),y=Math.max(0,(d-w)/2)
 return [{x:-x,y:-y},{x,y:-y},{x,y},{x:-x,y}]
}
export const categories:Record<string,string[]>={
 Build:['Room','Wall','Door','Window','Stairs','Balcony',...roofs],
 Furniture:['Sofa','Chair','Bed','Desk','Table','Bench','Wardrobe','Bookshelf','Armchair','Coffee table'],
 Kitchen:['Counter','Fridge','Oven','Sink','Kitchen island','Dishwasher','Bar stool'],
 Bath:['Bath','Shower','Toilet','Mirror'],
 Decor:['Plant','Lamp','Painting','Curtains','Vase','Rug'],
 Outdoors:['Garden','Pool','Terrace','Pergola','Garage','Fence','Path','Tree','Planter','Lounger','Lantern']
}
export function bounds(items:Item[],showDoorSwings=false){
 const points=items.flatMap(i=>{
 const corners=profile(i)
 if(showDoorSwings&&i.kind==='Door'){
 const depth=i.w*doorSwingAxes(i).swing
 corners.push({x:-i.w/2,y:depth},{x:i.w/2,y:depth})
 }
 return corners.map(p=>world(p,i))
 })
 const xs=points.map(p=>p.x),ys=points.map(p=>p.y)
 if(!points.length)return {x:0,y:0,w:10,d:7}
 return {x:(Math.max(...xs)+Math.min(...xs))/2,y:(Math.max(...ys)+Math.min(...ys))/2,w:Math.max(...xs)-Math.min(...xs),d:Math.max(...ys)-Math.min(...ys)}
}

export function hostEdge(item:Item,items:Item[]){
 const anchor=item.anchor
 const parent=items.find(candidate=>candidate.id===anchor?.id)
 return parent&&anchor?edges(parent)[anchor.side]:undefined
}

export function align(item:Item,items:Item[],tolerance:number){
 const moving=bounds([item])
 const guides:Partial<Point>={}
 const adjustment={x:0,y:0}
 const error={x:tolerance,y:tolerance}
 for(const other of items){
 if(other.id===item.id||other.anchor?.id===item.id||roofs.includes(other.kind))continue
 const box=bounds([other])
 for(const axis of ['x','y'] as const){
 const dim=axis==='x'?'w':'d'
 for(const source of [-.5,0,.5]){
 for(const target of [-.5,0,.5]){
 if((source===0)!==(target===0))continue
 const guide=box[axis]+target*box[dim]
 const delta=guide-moving[axis]-source*moving[dim]
 if(Math.abs(delta)<error[axis]){
 error[axis]=Math.abs(delta)
 adjustment[axis]=delta
 guides[axis]=guide
 }
 }
 }
 }
 }
 return {item:{...item,x:item.x+adjustment.x,y:item.y+adjustment.y},guides}
}

export function moveVertex(item:Item,index:number,point:Point){
 const corners=profile(item)
 corners[index]=local(point,item)
 if(!validOutline(corners)||pathArea(corners)<=0)return item
 const xs=corners.map(p=>p.x),ys=corners.map(p=>p.y)
 const minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys)
 const w=maxX-minX,d=maxY-minY
 const center={x:(minX+maxX)/2,y:(minY+maxY)/2}
 const position=world(center,item)
 if(w<.001||d<.001||w>2000||d>2000||Math.abs(position.x)>2000||Math.abs(position.y)>2000)return item
 return {...item,...position,w,d,outline:corners.map(p=>({x:(p.x-center.x)/w,y:(p.y-center.y)/d}))}
}
