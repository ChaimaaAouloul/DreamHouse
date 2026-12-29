import {useMemo} from 'react'
import {Plus} from 'lucide-react'
import {bounds,roofs,resolve,type Project} from './model'
import {template} from './templates'
import {Symbol2D,layer} from './Plan'

export function Thumbnail({name,project}:{name:string;project?:Project}){
 const list=useMemo(()=>{
 const floor=(project??template(name)).floors[0]
 return resolve(floor.items.filter(i=>!roofs.includes(i.kind))).sort((a,b)=>layer(a)-layer(b))
 },[name,project])
 const {x,y,w,d}=bounds(list,true)
 if(list.length===0)return <div className="empty-plan"><Plus/></div>
 return <svg className="thumbnail" aria-hidden="true" viewBox={[x-w/2-.4,y-d/2-.4,w+.8,d+.8].join(' ')}>
 {list.map(i=><g key={i.id} transform={'translate('+i.x+' '+i.y+') rotate('+i.angle+') translate('+(-i.w/2)+' '+(-i.d/2)+')'} stroke="#394739" strokeWidth=".025">
 <Symbol2D i={i}/>
 </g>)}
 </svg>
}
