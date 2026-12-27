import {ArrowDown,ArrowUp,Copy,Trash2} from 'lucide-react'
import {uid,type Floor,type Project} from './model'

export function copyFloor(floor:Floor):Floor{
 const ids=new Map(floor.items.map(i=>[i.id,uid()]))
 const items=floor.items.map(i=>{
 const host=i.anchor&&ids.get(i.anchor.id)
 const anchor=i.anchor&&host?{...i.anchor,id:host}:undefined
 return {...i,id:ids.get(i.id)!,anchor}
 })
 return {...floor,name:floor.name.slice(0,112)+' copy',items}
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
