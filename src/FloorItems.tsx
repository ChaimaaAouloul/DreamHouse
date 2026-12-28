import {useState} from 'react'
import {type Item} from './model'

const pageSize=20

export function FloorItems({items,select}:{items:Item[];select:(id:string)=>void}){
 const [search,setSearch]=useState('')
 const [page,setPage]=useState(0)
 const query=search.trim().toLocaleLowerCase()
 const matches=items.filter(item=>[item.name,item.kind].some(label=>label.toLocaleLowerCase().includes(query)))
 const pages=Math.ceil(matches.length/pageSize)
 const current=Math.min(page,Math.max(0,pages-1))

 return <section className="floor-items" aria-label="Floor objects">
 <h3>In this floor</h3>
 {items.length>0&&<label>Find objects<input type="search" value={search} onChange={e=>{setSearch(e.target.value);setPage(0)}}/></label>}
 {!matches.length&&<small>{items.length?'No matching objects':'No objects on this floor'}</small>}
 {matches.slice(current*pageSize,(current+1)*pageSize).map(i=><button className="list" key={i.id} onClick={()=>select(i.id)}>
 <i aria-hidden="true" style={{background:i.color}}/><span>{i.name||i.kind}{i.name&&i.name!==i.kind&&<small>{i.kind}</small>}</span>
 </button>)}
 {pages>1&&<div className="row floor-pages">
 <button aria-label="Previous objects" disabled={current===0} onClick={()=>setPage(current-1)}>Prev</button>
 <small>{current+1} / {pages}</small>
 <button aria-label="Next objects" disabled={current===pages-1} onClick={()=>setPage(current+1)}>Next</button>
 </div>}
 </section>
}
