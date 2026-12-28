import {useState} from 'react'
import {ArrowDown,ArrowUp,Bookmark,Footprints,Orbit,Plus,Trash2} from 'lucide-react'
import {type Viewpoint,uid} from './model'

type Props={views:Viewpoint[];change:(views:Viewpoint[])=>void;open:(view:Viewpoint)=>void;capture:()=>Omit<Viewpoint,'id'|'name'>|undefined}
export function Viewpoints({views,change,open,capture}:Props){
 const [visible,show]=useState(false)
 const [name,rename]=useState('')
 function move(index:number,offset:number){
   const next=views.slice()
   const [view]=next.splice(index,1)
   next.splice(index+offset,0,view)
   change(next)
 }
 function add(){
 const pose=capture()
 if(!pose||views.length>=16)return
 change([...views,{...pose,id:uid(),name:name.trim()||'View '+(views.length+1)}])
 rename('')
 }
 return <div className="views">
 <button title="Camera views" aria-expanded={visible} onClick={()=>show(!visible)}><Bookmark/></button>
 {visible&&<div className="views-panel">
 <h3>Camera views</h3>
 <form onSubmit={e=>{e.preventDefault();add()}}>
 <input aria-label="View name" placeholder="View name" maxLength={48} value={name} onChange={e=>rename(e.target.value)}/>
 <button title="Save camera view" disabled={views.length>=16}><Plus/></button>
 </form>
 {views.map((view,index)=><div className="row" key={view.id}>
 <button title={view.walk?'Walk view':'Orbit view'} onClick={()=>open(view)}>
   {view.walk?<Footprints/>:<Orbit/>}{view.name}
 </button>
 {views.length>1&&<>
   <button title={'Move '+view.name+' earlier'} disabled={index===0} onClick={()=>move(index,-1)}><ArrowUp/></button>
   <button title={'Move '+view.name+' later'} disabled={index===views.length-1} onClick={()=>move(index,1)}><ArrowDown/></button>
 </>}
 <button title={'Delete camera view '+view.name} onClick={()=>change(views.filter(v=>v.id!==view.id))}><Trash2/></button>
 </div>)}
 </div>}
 </div>
}
