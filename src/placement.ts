import {categories,round,type Item,type Point} from './model'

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
