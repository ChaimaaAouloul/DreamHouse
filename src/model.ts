export const materials=['Wood','Marble','Concrete','Glass','Stone','Metal','Fabric','Tile','Paint']
export type Point={x:number,y:number}
export type Item=Point & {
 id:string; kind:string; name:string; w:number; d:number; h:number; angle:number
 color:string; material:string; thickness:number; elevation:number; cost:number
 anchor?:{id:string; side:number; fraction:number}
}
export type Floor={name:string;height:number;items:Item[]}
export type Project={name:string;floors:Floor[]}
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
 Rug:[2.8,2,.02,'#cc8669','Fabric',155],Plant:[.57,.57,1.1,'#558769','Stone',45],
}
export function create(kind:string,x:number,y:number,props:Partial<Item>={}):Item{
 const [w,d,h,color,material,cost]=catalog[kind]
 return {kind,id:uid(),name:kind,w,d,h,color,material,cost,x,y,angle:0,thickness:.16,elevation:kind==='Window'?.85:0,...props}
}
export const opening=(i:Item)=>['Door','Window'].includes(i.kind)
export function edges(i:Item){
 if(i.kind==='Wall')return [i]
 if(i.kind!=='Room')return []
 return [0,1,2,3].map(side=>{
 const w=side%2?i.d:i.w
 const offset=rotate({x:0,y:-(side%2?i.w:i.d)/2},side*90)
 return {...i,...world(offset,i),w,d:i.thickness,angle:i.angle+side*90,color:'#faf8f2',material:'Paint'}
 })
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
 const parent=items.find(p=>p.id===a.id)
 const edge=parent&&edges(parent)[a.side]
 if(!edge)return i
 const w=Math.min(edge.w,i.w),x=clamp(a.fraction*edge.w,(w-edge.w)/2,(edge.w-w)/2)
 const elevation=Math.min(i.elevation,edge.h-.05)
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
export function starter():Project{
 const room=create('Room',0,0,{name:'Living room',w:7,d:5})
 return {name:'Scandinavian home',floors:[{name:'Ground floor',height:2.8,items:[room,attach(create('Window',0,-2.5),[room]),attach(create('Door',2,2.5),[room]),create('Rug',-1,0),create('Sofa',-1,-1),create('Table',-1,.3,{w:1.2,d:.65,h:.43}),create('Plant',-2.9,-1.9),create('Chair',2,0)]}]}
}
