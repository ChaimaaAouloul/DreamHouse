import {edges,local,opening,rad,rotate,type Item} from './model'

type Span={edge:Item;start:number;end:number}
type WallRun={edge:Item;shared:boolean}

// Project opposite-facing room boundaries onto the same line. Only split
// the visible wall, keeping both source edges intact for anchored openings.
export function wallRuns(items:Item[]){
 const lines=new Map<string,Span[]>()
 for(const item of items){
 for(const edge of edges(item)){
 const angle=((edge.angle%180)+180)%180
 const center=rotate(edge,-angle)
 const key=Math.round(angle*1e6)+':'+Math.round(center.y*1e6)
 const spans=lines.get(key)??[]
 spans.push({edge,start:center.x-edge.w/2,end:center.x+edge.w/2})
 lines.set(key,spans)
 }
 }
 const runs:WallRun[]=[]
 for(const spans of lines.values()){
 if(spans.length===1){
 runs.push({edge:spans[0].edge,shared:false})
 continue
 }
 const stops=[...new Set(spans.flatMap(s=>[s.start,s.end]))].sort((a,b)=>a-b)
 for(let index=1;index<stops.length;index++){
 const start=stops[index-1],end=stops[index]
 if(end-start<.00001)continue
 const active=spans.filter(span=>span.start<end&&span.end>start)
 if(!active.length)continue
 const {edge}=active.find(span=>span.edge.kind==='Wall')??active[0]
 const angle=((edge.angle%180)+180)%180
 const center=rotate(edge,-angle)
 const position=rotate({x:(start+end)/2,y:center.y},angle)
 runs.push({
 shared:active.length>1,
 edge:{...edge,...position,w:end-start,
 h:Math.max(...active.map(s=>s.edge.h)),
 d:Math.max(...active.map(s=>s.edge.d))}
 })
 }
 }
 return runs
}

export function cutaway(items:Item[],enabled:boolean){
 const runs=wallRuns(items).map(({edge,shared})=>({
 edge,shared,low:enabled&&(shared||Math.cos(rad(edge.angle))-.65*Math.sin(rad(edge.angle))<0)
 }))
 const display=items.map(item=>{
 if(!enabled||!opening(item))return item
 const lowered=runs.some(({edge,low})=>{
 if(!low||Math.abs(Math.sin(rad(item.angle-edge.angle)))>=.001)return false
 const p=local(item,edge)
 return Math.abs(p.y)<.025&&Math.abs(p.x)<(edge.w+item.w)/2-.00001
 })
 if(!lowered)return item
 return item.kind==='Window'?{...item,elevation:.28,h:.34}:{...item,h:.62}
 })
 return {runs,display}
}
