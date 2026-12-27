import {CircleCheck,Circle} from 'lucide-react'
import {local,round,type Item,type Project} from './model'
import {challenges} from './templates'

function inRoom(items:Item[],item:Item){
 return items.some(room=>{
 if(room.kind!=='Room')return false
 const center=local(item,room)
 return Math.abs(center.x)<=room.w/2&&Math.abs(center.y)<=room.d/2
 })
}
export function goals(project:Project):Record<string,boolean>{
 const items=project.floors.flatMap(f=>f.items)
 const rooms=items.filter(i=>i.kind==='Room')
 const area=rooms.reduce((sum,i)=>sum+i.w*i.d,0)
 const total=items.reduce((sum,i)=>sum+i.cost,0)
 const indoor=project.floors.map(f=>f.items.filter(i=>inRoom(f.items,i)))
 const includes=(kind:string)=>indoor.some(list=>list.some(i=>i.kind===kind))
 switch(project.challenge){
 case 'Tiny house':return {
 [round(area)+' / 25 m²']:area>0&&area<=25,
 'Bed':includes('Bed'),'Sink':includes('Sink'),'Toilet':includes('Toilet')
 }
 case 'Luxury mansion':return {
 'Two furnished floors':indoor.filter(list=>list.some(i=>i.cost>0)).length>=2,
 'Swimming pool':items.some(i=>i.kind==='Pool'),
 'Under $20,000':total<20000
 }
 case 'Dream bedroom':return {
 'Bed':includes('Bed'),'Rug':includes('Rug'),'Lamp':includes('Lamp'),'Up to $1,500':total<=1500
 }
 default:return {}
 }
}

export function Challenge({project}:{project:Project}){
 if(!project.challenge||!Object.hasOwn(challenges,project.challenge))return null
 const objectives=Object.entries(goals(project))
 const score=objectives.filter(([,done])=>done).length
 return <details className="challenge" open>
 <summary>{project.challenge} · {score}/{objectives.length}</summary>
 <p>{challenges[project.challenge]}</p>
 {objectives.map(([label,done])=><div className="row" key={label}>{done?<CircleCheck aria-label="Met"/>:<Circle aria-label="Remaining"/>}{label}</div>)}
 {score===objectives.length&&<strong role="status">Challenge complete</strong>}
 </details>
}
