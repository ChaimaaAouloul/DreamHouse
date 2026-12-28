import {ArrowDown,ArrowUp,Copy,Trash2} from 'lucide-react'
import {roofs,uid,type Floor,type Item,type Project} from './model'

function copyItems(items:Item[]):Item[]{
 const ids=new Map(items.map(i=>[i.id,uid()]))
 return items.map(i=>{
 const host=i.anchor&&ids.get(i.anchor.id)
 const anchor=i.anchor&&host?{...i.anchor,id:host}:undefined
 return {...i,id:ids.get(i.id)!,anchor}
 })
}
export function copyFloor(floor:Floor):Floor{
 return {...floor,name:floor.name.slice(0,112)+' copy',items:copyItems(floor.items)}
}

export function withCeiling(item:Item,previous:number,height:number){
 if(['Room','Wall','Stairs'].includes(item.kind))return {...item,h:height}
 if(roofs.includes(item.kind))return {...item,elevation:Math.max(0,item.elevation+height-previous)}
 return item
}

export function copyWithOpenings(items:Item[],item:Item){
 return copyItems([item,...items.filter(i=>i.anchor?.id===item.id)])
}

export function moveToFloor(floors:Floor[],from:number,to:number,item:Item){
 const source=floors[from]
 const destination=floors[to]
 const moves=(candidate:Item)=>candidate.id===item.id||candidate.anchor?.id===item.id
 // Imported designs only guarantee unique IDs within a single floor.
 const moved=copyWithOpenings(source.items,item)
 if(item.h===source.height||roofs.includes(item.kind)){
   moved[0]=withCeiling(moved[0],source.height,destination.height)
 }
 const next=floors.slice()
 next[from]={...source,items:source.items.filter(i=>!moves(i))}
 next[to]={...destination,items:[...destination.items,...moved]}
 return {floors:next,selected:moved[0].id}
}
type Props={project:Project;index:number;change:(floors:Floor[],index:number)=>void}
export function FloorActions({project,index,change}:Props){
 const floors=project.floors.slice()
 const current=floors[index]
 function move(direction:number){
 const target=index+direction
 floors.splice(index,1)
 floors.splice(target,0,current)
 change(floors,target)
 }
 function duplicate(){
 floors.splice(index+1,0,copyFloor(current))
 change(floors,index+1)
 }
 function remove(){
 if(!confirm('Remove this floor and its contents? You can undo this edit.'))return
 floors.splice(index,1)
 change(floors,Math.max(0,index-1))
 }
 return <div className="row">
 <button title="Duplicate floor" disabled={floors.length>=20} onClick={duplicate}><Copy/></button>
 <button title="Move floor down" disabled={index===0} onClick={()=>move(-1)}><ArrowDown/></button>
 <button title="Move floor up" disabled={index===floors.length-1} onClick={()=>move(1)}><ArrowUp/></button>
 <button title="Delete floor" disabled={floors.length===1} onClick={remove}><Trash2/></button>
 </div>
}
