import {validOutline,pathArea} from './outline'
import {get,set,setMany,del,entries} from 'idb-keyval'
import {deflateSync,inflateSync,strToU8,strFromU8} from 'fflate'
import {catalog,doorSwings,isLight,lightColors,terrainColors,uid,type Environment,opening,hostEdge,materials,bounds,resolve,profile,type Item,type Project,type Viewpoint} from './model'
export type Saved={id:string;modified:number;project:Project}
const prefix='dreamhouse:'
const pending='dreamhouse-pending:'
// A reload can cancel an IndexedDB transaction. Keep unacknowledged edits
// synchronously until the corresponding transaction has finished.
export async function write(id:string,project:Project){
 const entry={id,modified:Date.now(),project}
 const serialized=JSON.stringify(entry)
 let journaled=false
 try{
 localStorage.setItem(pending+id,serialized)
 journaled=true
 }catch{/* IndexedDB may still have space. */}
 try{
 await set(prefix+id,entry)
 }catch(error){
 if(journaled)return 'Saved in recovery storage'
 throw error
 }
 try{
 if(localStorage.getItem(pending+id)===serialized)localStorage.removeItem(pending+id)
 }catch{/* Storage may be disabled. */}
 return 'Saved locally'
}
function journal(id:string):Saved|undefined{
 try{
 const entry=JSON.parse(localStorage.getItem(pending+id)??'null')
 if(entry?.id===id)return {id,modified:entry.modified,project:parse(JSON.stringify(entry.project))}
 }catch{/* Ignore corrupted or inaccessible journal entries. */}
}
export async function read(id:string){
 const unsaved=journal(id)
 let stored:Saved|undefined
 try{
 stored=await get<Saved>(prefix+id)
 }catch(error){
 if(unsaved)return unsaved
 throw error
 }
 return unsaved&&(!stored||stored.modified<=unsaved.modified)?unsaved:stored
}
export async function erase(id:string){
 await del(prefix+id)
 localStorage.removeItem(pending+id)
}
export async function projects(){
 const list=new Map<string,Saved>()
 let recoveryOnly=false
 try{
 for(const [key,entry] of await entries())if(String(key).startsWith(prefix))list.set(entry.id,entry)
 }catch{
 recoveryOnly=true
 }
 try{
 for(const key of Object.keys(localStorage))if(key.startsWith(pending)){
 const entry=journal(key.slice(pending.length))
 if(entry&&entry.modified>=(list.get(entry.id)?.modified??0))list.set(entry.id,entry)
 }
 }catch{/* Entries from IndexedDB are still available. */}
 return {saved:[...list.values()].sort((a,b)=>b.modified-a.modified),recoveryOnly}
}
export const maxBackupBytes=12_000_000
const maxLibraryBytes=60_000_000
const libraryFormat='DreamHouse-library-v1'

export function libraryBackup(saved:Saved[]){
 const projects=saved.map(entry=>entry.project)
 const file=new Blob([JSON.stringify({format:libraryFormat,projects})],{type:'application/json'})
 if(file.size>maxLibraryBytes)throw new Error('Library exceeds 60 MB. Back up individual projects from Export & Share.')
 return file
}

export async function restoreLibrary(file:File){
 if(file.size>maxLibraryBytes)throw new Error('Library exceeds 60 MB')
 const data:unknown=JSON.parse(await file.text())
 record(data)
 if(data.format!==libraryFormat||!Array.isArray(data.projects)||!data.projects.length){
   throw new Error('Choose a DreamHouse library backup. For a single design use Import project.')
 }
 // Validate every design before starting one IndexedDB transaction.
 const now=Date.now()
 const copies=data.projects.map((value,index):[string,Saved]=>{
   const project=parse(JSON.stringify(value))
   const id=uid()
   return [prefix+id,{id,project,modified:now-index}]
 })
 await setMany(copies)
 return copies.length
}
const maxSharedBytes=2_000_000
const numeric=['x','y','w','d','h','angle','thickness','elevation','cost'] as const
function record(value:unknown):asserts value is Record<string,unknown>{
 if(typeof value!=='object'||value===null||Array.isArray(value))throw new Error('Invalid project data')
}
function number(n:unknown,min:number,max:number){
 if(typeof n!=='number'||!Number.isFinite(n)||n<min||n>max)throw new Error('A numeric value is out of range')
 return n
}
function label(s:unknown){
 if(typeof s!=='string'||s.length>120)throw new Error('Invalid project label')
 return s
}
function color(s:unknown){
 if(typeof s!=='string'||!/^#[0-9a-f]{6}$/i.test(s))throw new Error('Invalid color')
 return s
}
export function parse(text:string):Project{
 if(text.length>maxBackupBytes)throw new Error('File exceeds 12 MB')
 const obj:unknown=JSON.parse(text)
 record(obj)
 if(!Array.isArray(obj.floors)||!obj.floors.length||obj.floors.length>20)throw new Error('A design needs 1 to 20 floors')
 const name=label(obj.name)
 let total=0
 const floors=obj.floors.map(f=>{
 record(f)
 if(!Array.isArray(f.items)||(total+=f.items.length)>2000)throw new Error('A design supports up to 2,000 items')
 const ids=new Set<string>()
 const items=f.items.map(i=>{
 record(i)
 const id=label(i.id),kind=label(i.kind)
 if(!id||ids.has(id)||!Object.hasOwn(catalog,kind))throw new Error('Invalid object type or ID')
 ids.add(id)
 const nums=Object.fromEntries(numeric.map(k=>[k,number(i[k],['x','y','angle'].includes(k)?-2000:['cost','elevation'].includes(k)?0:.001,k==='cost'?1000000:2000)])) as Pick<Item,(typeof numeric)[number]>
 const material=label(i.material)
 if(!materials.includes(material))throw new Error('Invalid material')
 const item:Item={...nums,id,kind,material,name:label(i.name),color:color(i.color)}
 if(i.outline!==undefined){
 if(kind!=='Room'||!Array.isArray(i.outline)||i.outline.length>32)throw new Error('Invalid room outline')
 item.outline=i.outline.map(p=>{record(p);return {x:number(p.x,-.50001,.50001),y:number(p.y,-.50001,.50001)}})
 if(!validOutline(profile(item))||pathArea(item.outline)<=0)throw new Error('Invalid room outline')
 }
 if(i.doorSwing!==undefined){
 const swing=label(i.doorSwing)
 if(kind!=='Door'||!Object.hasOwn(doorSwings,swing))throw new Error('Invalid door swing')
 item.doorSwing=swing as Item['doorSwing']
 }
 if(i.canvasLocked===true)item.canvasLocked=true
 if(i.lightTone!==undefined){
 const tone=label(i.lightTone)
 if(!isLight(item)||!Object.hasOwn(lightColors,tone))throw new Error('Invalid light tone')
 item.lightTone=tone as Item['lightTone']
 }
 if(i.brightness!==undefined){
 if(!isLight(item))throw new Error('Only lamps and lanterns have brightness')
 item.brightness=number(i.brightness,0,200)
 }
 if(i.facade!==undefined)item.facade=color(i.facade)
 if(i.anchor!==undefined){
 record(i.anchor)
 item.anchor={id:label(i.anchor.id),side:number(i.anchor.side,0,31),fraction:number(i.anchor.fraction,-20000,20000)}
 }
 return item
 })
 for(const item of items){
 if(item.anchor&&(!opening(item)||!Number.isInteger(item.anchor.side)||!hostEdge(item,items))){
 throw new Error('An opening references an invalid wall')
 }
 }
 let viewpoints:Viewpoint[]|undefined
 if(f.viewpoints!==undefined){
 if(!Array.isArray(f.viewpoints)||f.viewpoints.length>16)throw new Error('Too many saved views')
 const viewIds=new Set<string>()
 viewpoints=f.viewpoints.map(v=>{
 record(v)
 const id=label(v.id)
 if(!id||viewIds.has(id))throw new Error('Invalid camera view ID')
 viewIds.add(id)
 const vector=(p:unknown,length:number)=>{
 if(!Array.isArray(p)||p.length!==length)throw new Error('Invalid camera pose')
 return p.map(n=>number(n,-2000,2000))
 }
 return {
 id,name:label(v.name),walk:v.walk===true,
 position:vector(v.position,3) as Viewpoint['position'],
 target:vector(v.target,3) as Viewpoint['target'],
 rotation:vector(v.rotation,2) as Viewpoint['rotation'],
 }
 })
 }
 return {name:label(f.name),height:number(f.height,1,10),items,viewpoints}
 })
 let environment:Environment|undefined
 if(obj.environment!==undefined){
 record(obj.environment)
 const terrain=label(obj.environment.terrain)
 if(!Object.hasOwn(terrainColors,terrain))throw new Error('Invalid terrain')
 environment={terrain:terrain as Environment['terrain'],sunAngle:number(obj.environment.sunAngle,0,360)}
 }
 return {name,floors,environment,challenge:obj.challenge===undefined?undefined:label(obj.challenge)}
}
export function link(project:Project){
 const value:Project={name:'Shared design',environment:project.environment,floors:project.floors.map((f,n)=>{
 const ids=new Map(f.items.map((i,index)=>[i.id,String(index)]))
 return {height:f.height,name:'Floor '+(n+1),items:f.items.map(i=>({...i,id:ids.get(i.id)!,name:i.kind,cost:catalog[i.kind][5],anchor:i.anchor&&{...i.anchor,id:ids.get(i.anchor.id)!}}))}
 })}
 const bytes=strToU8(JSON.stringify(value))
 if(bytes.length>maxSharedBytes)throw new Error('Design is too large for a link. Export the project file instead.')
 const data=deflateSync(bytes)
 if(data.length>18000)throw new Error('Design is too large for a link. Export the project file instead.')
 const url=new URL(location.origin+location.pathname)
 url.hash='design='+btoa(String.fromCharCode(...data)).replaceAll('/','_').replaceAll('+','-').replace(/=+$/,'')
 return url.href
}
export function shared(hash:string){
 const value=hash.slice('#design='.length)
 if(value.length>25000)throw new Error('Shared link is too large')
 const bytes=Uint8Array.from(atob(value.replaceAll('_','/').replaceAll('-','+')),c=>c.charCodeAt(0))
 return parse(strFromU8(inflateSync(bytes,{out:new Uint8Array(maxSharedBytes)})))
}
export function download(blob:Blob,name:string){
 const url=URL.createObjectURL(blob)
 const a=document.createElement('a')
 a.href=url;a.download=name;a.click()
 setTimeout(()=>URL.revokeObjectURL(url),2000)
}
export function planSvg(source:SVGSVGElement,items:Item[],includeNames=false){
 const svg=source.cloneNode(true) as SVGSVGElement
 const b=bounds(resolve(items),true),w=Math.max(4,b.w+2),d=Math.max(4,b.d+2)
 const left=b.x-w/2,top=b.y-d/2
 const legendHeight=items.length?Math.max(.5,Math.max(w,d)*.046):0
 const height=d+legendHeight
 svg.setAttribute('viewBox',[left,top,w,height].join(' '))
 const scale=1600/Math.max(w,height)
 svg.setAttribute('width',String(Math.max(1,Math.round(w*scale))))
 svg.setAttribute('height',String(Math.max(1,Math.round(height*scale))))
 if(!includeNames){
   svg.querySelectorAll('[data-name]').forEach(node=>node.setAttribute('data-name',node.getAttribute('data-kind')??''))
   svg.querySelectorAll('.room-label').forEach(label=>{
     const area=label.querySelector('tspan')
     label.textContent='Room'
     if(area)label.append(area)
   })
 }
 svg.style.background='#f5f7f5'
 svg.style.fontFamily='sans-serif'
 svg.setAttribute('xmlns','http://www.w3.org/2000/svg')
 svg.querySelectorAll('.selection,.editing-guides').forEach(el=>el.remove())
 svg.querySelector('rect[fill="url(#grid)"]')?.remove()
 if(legendHeight){
   const target=w/4
   const step=10**Math.floor(Math.log10(target))
   const length=(target>=5*step?5:target>=2*step?2:1)*step
   const inset=Math.min(.6,w*.06)
   const y=top+d+legendHeight*.38
   const font=Math.min(legendHeight*.31,w*.095)
   const tick=font*.3
   const group=document.createElementNS(svg.namespaceURI,'g')
   group.setAttribute('class','scale-bar')
   group.setAttribute('transform',`translate(${left+inset} ${y})`)
   const line=document.createElementNS(svg.namespaceURI,'path')
   line.setAttribute('d',`M0 ${-tick}v${2*tick} M0 0h${length} m0 ${-tick}v${2*tick}`)
   line.setAttribute('stroke','#253d34')
   line.setAttribute('stroke-width',String(font*.1))
   const label=document.createElementNS(svg.namespaceURI,'text')
   label.setAttribute('y',String(font*1.3))
   label.setAttribute('font-size',String(font))
   label.setAttribute('fill','#253d34')
   label.textContent=length+' m'
   group.append(line,label)
   svg.append(group)
 }
 return new Blob([new XMLSerializer().serializeToString(svg)],{type:'image/svg+xml;charset=utf-8'})
}
export async function raster(blob:Blob){
 const url=URL.createObjectURL(blob)
 const image=new Image()
 try{image.src=url;await image.decode();return image}finally{URL.revokeObjectURL(url)}
}
export async function imageBlob(canvas:HTMLCanvasElement){
 return new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error('Cannot export image'))))
}
export function social(views:{label:string;image:CanvasImageSource;w:number;h:number}[],format:string){
 const canvas=document.createElement('canvas')
 const story=format==='Story'
 canvas.width=story?1080:1200
 canvas.height=story?1920:format==='Portrait'?1500:format==='Square'?1200:760
 const ctx=canvas.getContext('2d')!
 ctx.fillStyle='#f1efe7';ctx.fillRect(0,0,canvas.width,canvas.height)
 ctx.fillStyle='#153b30';ctx.font='bold 40px sans-serif';ctx.fillText('DreamHouse',36,64)
 ctx.font='20px sans-serif';ctx.fillText('Imagine it. Build it. Live in it.',36,canvas.height-29)
 const stacked=views.length===2&&canvas.height>canvas.width
 const columns=stacked?1:views.length
 const width=(canvas.width-72-(columns-1)*18)/columns
 const height=stacked?(canvas.height-255)/2:canvas.height-195
 views.forEach((view,n)=>{
 const x=stacked?36:36+n*(width+18)
 const y=stacked?110+n*(height+60):110
 const scale=Math.min(width/view.w,height/view.h)
 ctx.fillStyle='#dbe7de';ctx.fillRect(x,y,width,height)
 ctx.drawImage(view.image,x+(width-view.w*scale)/2,y+(height-view.h*scale)/2,view.w*scale,view.h*scale)
 ctx.fillStyle='#153b30';ctx.font='bold 22px sans-serif';ctx.fillText(view.label,x,y-10)
 })
 return canvas
}
