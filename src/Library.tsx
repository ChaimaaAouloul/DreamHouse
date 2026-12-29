import {estimateCsv,priced} from './estimate'
import {useEffect,useLayoutEffect,useState,useRef,type ChangeEvent} from 'react'
import {createPortal} from 'react-dom'
import {Copy,Download,Image,Link,Trash2,Upload,X} from 'lucide-react'
import {Thumbnail} from './Thumbnail'
import {uid,type Project,type Item} from './model'
import {template,templates,challenges} from './templates'
import {projects,write,erase,parse,maxBackupBytes,download,link,planSvg,raster,imageBlob,social,libraryBackup,restoreLibrary,type Saved} from './projects'

export type Frame=HTMLCanvasElement|{anonymous:Blob;named:Blob}

async function renderFrame(snapshot:Frame,label:string,includeNames:boolean){
 const image=snapshot instanceof HTMLCanvasElement?snapshot:await raster(includeNames?snapshot.named:snapshot.anonymous)
 return {image,label,w:image.width,h:image.height}
}
const pageSize=12
const projectName=(project:Project)=>project.name||'Untitled design'
type Props={mode:string;close:()=>void;current:Project;items:Item[];id:string;open:(id:string,p:Project)=>void;before?:Frame;capture:()=>Promise<Frame>}
export default function Library({mode,close,current,id,open,items,before,capture}:Props){
 const closeButton=useRef<HTMLButtonElement>(null)
 const dialog=useRef<HTMLDialogElement>(null)
 useLayoutEffect(()=>{
 const opener=document.activeElement
 const element=dialog.current!
 element.showModal()
 closeButton.current?.focus()
 return ()=>{
 element.close()
 if(opener instanceof HTMLElement)opener.focus()
 }
 },[])
 const [saved,setSaved]=useState<Saved[]>()
 const [search,setSearch]=useState('')
 const [sort,setSort]=useState('recent')
 const [page,setPage]=useState(0)
 const query=search.trim().toLocaleLowerCase()
 const matches=saved?.filter(({project})=>projectName(project).toLocaleLowerCase().includes(query))??[]
 if(sort==='name')matches.sort((a,b)=>projectName(a.project).localeCompare(projectName(b.project)))
 const lastPage=Math.max(0,Math.ceil(matches.length/pageSize)-1)
 const visiblePage=Math.min(page,lastPage)
 const [notice,setNotice]=useState('')
 const [manualLink,setManualLink]=useState('')
 const linkField=useRef<HTMLInputElement>(null)
 useEffect(()=>{
   if(manualLink){
     linkField.current?.focus()
     linkField.current?.select()
   }
 },[manualLink])
 const [includeNames,setIncludeNames]=useState(false)
 const [format,setFormat]=useState('Landscape')
 const err=(e:unknown)=>setNotice(e instanceof Error?e.message:'Could not complete action')
 const [recoveryOnly,setRecoveryOnly]=useState(false)
 const [restoring,setRestoring]=useState(false)
 const [libraryNotice,setLibraryNotice]=useState('')
 const refresh=()=>projects().then(result=>{
 setSaved(result.saved)
 setRecoveryOnly(result.recoveryOnly)
 }).catch(err)
 const filename=current.name.replace(/[^a-z0-9]+/gi,'-').replace(/^-|-$/g,'')||'DreamHouse'
 useEffect(()=>{
 if(mode==='Projects')refresh()
 },[mode])
 function start(name:string){open(uid(),template(name));close()}
 function backupAll(){
   if(!saved?.length)return
   try{
     download(libraryBackup(saved),'DreamHouse-library.json')
     setLibraryNotice('')
   }catch(error){setLibraryNotice(String(error))}
 }
 async function restoreAll(e:ChangeEvent<HTMLInputElement>){
   const file=e.target.files?.[0]
   if(!file||restoring)return
   e.target.value=''
   setRestoring(true)
   setLibraryNotice('Restoring library…')
   try{
     const count=await restoreLibrary(file)
     setSearch('')
     setPage(0)
     setSort('recent')
     await refresh()
     setLibraryNotice(count===1?'Restored one project as a copy.':`Restored ${count} projects as copies.`)
   }catch(error){
     setLibraryNotice(error instanceof Error?error.message:'Could not restore library.')
   }finally{setRestoring(false)}
 }
 async function load(e:ChangeEvent<HTMLInputElement>){
 try{
 const file=e.target.files?.[0]
 if(!file)return
 if(file.size>maxBackupBytes)throw new Error('File exceeds 12 MB')
 open(uid(),parse(await file.text()));close()
 }catch(e){err(e)}
 }
 async function copy(){
 let url:string
 try{
   url=link(current)
 }catch(e){
   setManualLink('')
   err(e)
   return
 }
 try{
   await navigator.clipboard.writeText(url)
   setManualLink('')
   setNotice('Link copied. Project, floor, and item names were removed.')
 }catch{
   setManualLink(url)
   setNotice('Clipboard unavailable. Copy the design link manually.')
 }
 }
 const imageName=includeNames?filename:'DreamHouse'
 async function floorPlan(){
 try{
 const svg=document.querySelector<SVGSVGElement>('#plan')
 if(!svg)throw new Error('Open the 2D view before exporting a floor plan.')
 download(planSvg(svg,items,includeNames),imageName+'-floor-plan.svg')
 }catch(e){err(e)}
 }
 async function render(comparison=false){
 try{
 const after=await capture()
 const views=comparison&&before
   ?await Promise.all([renderFrame(before,'Before',includeNames),renderFrame(after,'After',includeNames)])
   :[await renderFrame(after,'Design',includeNames)]
 download(await imageBlob(social(views,format)),imageName+(comparison?'-before-after':'')+'.png')
 }catch(e){err(e)}
 }
 return createPortal(<dialog ref={dialog} aria-label={mode} onCancel={close} onClick={e=>{if(e.target===dialog.current)close()}}>
 <article>
 <button className="close" title="Close" onClick={close} ref={closeButton}><X/></button>
 <h2>{mode}</h2>
 {mode==='New design'&&<div className="choices">{['Empty project',...templates,'Dream bedroom'].map(name=><button key={name} onClick={()=>start(name)}><Thumbnail name={name}/>{name}<small>{challenges[name]}</small></button>)}</div>}
 {mode==='Projects'&&<>
 <label className="file"><Upload/> Import project<input type="file" accept=".json,application/json" onChange={load}/></label>
 <details className="library-backup">
 <summary>Library backup and restore</summary>
 <p>Save all projects, even those hidden by search, including names and prices. Restore adds a new copy of each design.</p>
 <button disabled={!saved?.length||restoring} onClick={backupAll}><Download/> Back up all projects</button>
 <label className="file"><Upload/> Restore library<input type="file" accept=".json,application/json" disabled={recoveryOnly||restoring} onChange={restoreAll}/></label>
 {libraryNotice&&<p role="status">{libraryNotice}</p>}
 </details>
 {recoveryOnly&&<p role="status">Project database unavailable. Only recovery copies are shown. Back up your work as JSON.</p>}
 <div className="fields project-filters">
 <label>Search projects<input type="search" value={search} onChange={e=>{setSearch(e.target.value);setPage(0)}}/></label>
 <label>Sort by<select value={sort} onChange={e=>{setSort(e.target.value);setPage(0)}}>
 <option value="recent">Most recent</option>
 <option value="name">Name (A–Z)</option>
 </select></label>
 </div>
 {!saved&&!notice&&<p role="status">Loading saved projects…</p>}
 {saved&&matches.length===0&&<p>{query?'No projects match your search.':'No saved projects in this browser.'}</p>}
 <ul className="saved">{matches.slice(visiblePage*pageSize,(visiblePage+1)*pageSize).map(({id:key,project,modified})=><li key={key}>
 <button onClick={()=>{open(key,project);close()}}><Thumbnail name={project.name} project={project}/>{projectName(project)}{key===id&&' · Open'}</button>
 <small>{new Date(modified).toLocaleDateString()}</small>
 <button title="Duplicate project" onClick={()=>write(uid(),{...project,name:(project.name.slice(0,110)||'Untitled')+' copy'}).then(refresh).catch(err)}><Copy/></button>
 <button title="Delete project" disabled={key===id||recoveryOnly} onClick={()=>{if(confirm('Delete this design from this browser?'))erase(key).then(refresh).catch(err)}}><Trash2/></button>
 </li>)}</ul>
 {lastPage>0&&<nav className="row" aria-label="Project pages">
 <button disabled={visiblePage===0} onClick={()=>setPage(visiblePage-1)}>Previous</button>
 <span aria-live="polite">Page {visiblePage+1} of {lastPage+1}</span>
 <button disabled={visiblePage===lastPage} onClick={()=>setPage(visiblePage+1)}>Next</button>
 </nav>}
 </>}
 {mode==='Export & Share'&&<div className="share-tools">
 <p>Links share the layout and finishes with anyone who opens them. Links remove custom names and use catalog prices.</p>
 <button onClick={copy}><Link/> Copy design link</button>
 {manualLink&&<label>Design link
   <input ref={linkField} readOnly value={manualLink} onClick={e=>e.currentTarget.select()}/>
 </label>}
 <button onClick={()=>download(new Blob([JSON.stringify(current)],{type:'application/json'}),filename+'.json')}><Download/> Back up project JSON</button>
 <button disabled={!current.floors.some(floor=>floor.items.some(priced))} onClick={()=>{
 const file=new Blob(['\uFEFF',estimateCsv(current)],{type:'text/csv;charset=utf-8'})
 download(file,filename+'-estimate.csv')
 }}><Download/> Download cost estimate CSV</button>
 <label>Names in SVG and PNG<select value={includeNames?'named':'private'} onChange={e=>setIncludeNames(e.target.value==='named')}>
 <option value="private">Hide custom names</option>
 <option value="named">Include project and object names</option>
 </select></label>
 <button disabled={!document.querySelector('#plan')} onClick={floorPlan}><Download/> Export 2D floor plan SVG</button>
 <label>Image format<select value={format} onChange={e=>setFormat(e.target.value)}>{['Landscape','Square','Portrait','Story'].map(v=><option key={v}>{v}</option>)}</select></label>
 <button onClick={()=>render()}><Image/> Download PNG</button>
 <button disabled={!before} onClick={()=>render(true)}><Image/> Download before & after</button>
 <p>Use the camera button to mark a Before image. Switch to 2D to export SVG.</p>
 </div>}
 {notice&&<p role="status">{notice}</p>}
 </article></dialog>,document.getElementById('root')!.firstElementChild!)
}
export async function frame(items:Item[],cleanView?:()=>()=>void):Promise<Frame>{
 const canvas=document.querySelector<HTMLCanvasElement>('.scene canvas')
 if(canvas){
 const image=document.createElement('canvas')
 image.width=canvas.width;image.height=canvas.height
 const restore=cleanView?.()
 try{
   image.getContext('2d')!.drawImage(canvas,0,0)
 }finally{
   restore?.()
 }
 return image
 }
 const plan=document.querySelector<SVGSVGElement>('#plan')
 if(!plan)throw new Error('Wait for the design to finish loading.')
 // Keep both versions of a Before plan so the later export choice applies to both frames.
 return {anonymous:planSvg(plan,items),named:planSvg(plan,items,true)}
}
