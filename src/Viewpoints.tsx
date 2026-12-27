import {useState} from 'react'
import {Bookmark,Plus,Trash2} from 'lucide-react'
import {type Viewpoint,uid} from './model'

type Props={views:Viewpoint[];change:(views:Viewpoint[])=>void;open:(view:Viewpoint)=>void;capture:()=>Omit<Viewpoint,'id'|'name'>|undefined}
export function Viewpoints({views,change,open,capture}:Props){
 const [visible,show]=useState(false)
 const [name,rename]=useState('')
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
 {views.map(view=><div className="row" key={view.id}>
 <button onClick={()=>open(view)}>{view.name}</button>
 <button title={'Delete camera view '+view.name} onClick={()=>change(views.filter(v=>v.id!==view.id))}><Trash2/></button>
 </div>)}
 </div>}
 </div>
}
