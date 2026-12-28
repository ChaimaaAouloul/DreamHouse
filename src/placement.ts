import {categories,profile,world,round,type Item,type Point} from './model'

export const catalogType='application/x-dreamhouse-item'
export const kinds=Object.values(categories).flat()
export function droppedKind(data:DataTransfer){
 const kind=data.getData(catalogType)
 return kinds.includes(kind)?kind:undefined
}
export function snapPoint({x,y}:Point,snap:boolean){
 const grid=(n:number)=>snap?Math.round(n*10)/10:round(n)
 return {x:grid(x),y:grid(y)}
}
export type EditorProps={
 items:Item[]
 selected?:string
 select:(id?:string)=>void
 save:(items:Item[])=>void
 place:(kind:string,p:Point)=>void
 snap:boolean
}

export function planEndpoints(items:Item[]){
 return items.flatMap(item=>{
   if(item.kind==='Room')return profile(item).map(p=>world(p,item))
   if(item.kind==='Wall')return [-item.w/2,item.w/2].map(x=>world({x,y:0},item))
   return []
 })
}

export function nearestEndpoint(position:Point,endpoints:Point[],radius:number){
 let closest:Point|undefined
 for(const endpoint of endpoints){
   const distance=Math.hypot(position.x-endpoint.x,position.y-endpoint.y)
   if(distance>=radius)continue
   closest=endpoint
   radius=distance
 }
 return closest
}
