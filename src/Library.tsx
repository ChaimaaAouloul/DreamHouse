import {estimateCsv,priced} from './estimate'
import {useEffect,useLayoutEffect,useState,useRef,type ChangeEvent} from 'react'
import {createPortal} from 'react-dom'
import {Copy,Download,Image,Link,Trash2,Upload,X} from 'lucide-react'
import {Thumbnail} from './Thumbnail'
import {uid,type Project,type Item} from './model'
import {template,templates,challenges} from './templates'
import {projects,write,erase,parse,maxBackupBytes,download,link,planSvg,raster,imageBlob,social,type Saved} from './projects'

export type Frame={image:CanvasImageSource;w:number;h:number}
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
 const [saved,setSaved]=useState<Saved[]>([])
 const [notice,setNotice]=useState('')
 const [format,setFormat]=useState('Landscape')
 const err=(e:unknown)=>setNotice(e instanceof Error?e.message:'Could not complete action')
 const [recoveryOnly,setRecoveryOnly]=useState(false)
 const refresh=()=>projects().then(result=>{
 setSaved(result.saved)
 setRecoveryOnly(result.recoveryOnly)
 }).catch(err)
 const filename=current.name.replace(/[^a-z0-9]+/gi,'-').replace(/^-|-$/g,'')||'DreamHouse'
 useEffect(()=>{refresh()},[])
 function start(name:string){open(uid(),template(name));close()}
 async function load(e:ChangeEvent<HTMLInputElement>){
 try{
 const file=e.target.files?.[0]
 if(!file)return
 if(file.size>maxBackupBytes)throw new Error('File exceeds 12 MB')
 open(uid(),parse(await file.text()));close()
 }catch(e){err(e)}
 }
 async function copy(){
 try{await navigator.clipboard.writeText(link(current));setNotice('Link copied. Project, floor, and item names were removed.')}catch(e){err(e)}
 }
 async function floorPlan(){
 try{
 const svg=document.querySelector<SVGSVGElement>('#plan')
 if(!svg)throw new Error('Open the 2D view before exporting a floor plan.')
 download(planSvg(svg,items),filename+'-floor-plan.svg')
 }catch(e){err(e)}
 }
 async function render(comparison=false){
 try{
 const after=await capture()
 const views=comparison&&before?[{...before,label:'Before'},{...after,label:'After'}]:[{...after,label:'Design'}]
 download(await imageBlob(social(views,format)),filename+(comparison?'-before-after':'')+'.png')
 }catch(e){err(e)}
 }
 return createPortal(<dialog ref={dialog} aria-label={mode} onCancel={close} onClick={e=>{if(e.target===dialog.current)close()}}>
 <article>
 <button className="close" title="Close" onClick={close} ref={closeButton}><X/></button>
 <h2>{mode}</h2>
 {mode==='New design'&&<div className="choices">{['Empty project',...templates,'Dream bedroom'].map(name=><button key={name} onClick={()=>start(name)}><Thumbnail name={name}/>{name}<small>{challenges[name]}</small></button>)}</div>}
 {mode==='Projects'&&<>
 <label className="file"><Upload/> Import project<input type="file" accept=".json,application/json" onChange={load}/></label>
 {recoveryOnly&&<p role="status">Project database unavailable. Only recovery copies are shown. Back up your work as JSON.</p>}
 <ul className="saved">{saved.map(({id:key,project,modified})=><li key={key}>
 <button onClick={()=>{open(key,project);close()}}><Thumbnail name={project.name} project={project}/>{project.name||'Untitled design'}{key===id&&' · Open'}</button>
 <small>{new Date(modified).toLocaleDateString()}</small>
 <button title="Duplicate project" onClick={()=>write(uid(),{...project,name:(project.name.slice(0,110)||'Untitled')+' copy'}).then(refresh).catch(err)}><Copy/></button>
 <button title="Delete project" disabled={key===id||recoveryOnly} onClick={()=>{if(confirm('Delete this design from this browser?'))erase(key).then(refresh).catch(err)}}><Trash2/></button>
 </li>)}</ul>
 </>}
 {mode==='Export & Share'&&<div className="share-tools">
 <p>Links share the layout and finishes with anyone who opens them. Links remove custom names and use catalog prices.</p>
 <button onClick={copy}><Link/> Copy design link</button>
 <button onClick={()=>download(new Blob([JSON.stringify(current)],{type:'application/json'}),filename+'.json')}><Download/> Back up project JSON</button>
 <button disabled={!current.floors.some(floor=>floor.items.some(priced))} onClick={()=>{
 const file=new Blob(['\uFEFF',estimateCsv(current)],{type:'text/csv;charset=utf-8'})
 download(file,filename+'-estimate.csv')
 }}><Download/> Download cost estimate CSV</button>
 <button disabled={!document.querySelector('#plan')} onClick={floorPlan}><Download/> Export 2D floor plan SVG</button>
 <label>Image format<select value={format} onChange={e=>setFormat(e.target.value)}>{['Landscape','Square','Portrait','Story'].map(v=><option key={v}>{v}</option>)}</select></label>
 <button onClick={()=>render()}><Image/> Download PNG</button>
 <button disabled={!before} onClick={()=>render(true)}><Image/> Download before & after</button>
 <p>Use the camera button to mark a Before image. Switch to 2D to export SVG.</p>
 </div>}
 {notice&&<p role="status">{notice}</p>}
 </article></dialog>,document.getElementById('root')!.firstElementChild!)
}
export async function frame(items:Item[]):Promise<Frame>{
 const canvas=document.querySelector<HTMLCanvasElement>('.scene canvas')
 if(canvas){
 const image=document.createElement('canvas')
 image.width=canvas.width;image.height=canvas.height
 image.getContext('2d')!.drawImage(canvas,0,0)
 return {image,w:image.width,h:image.height}
 }
 const plan=document.querySelector<SVGSVGElement>('#plan')
 if(!plan)throw new Error('Wait for the design to finish loading.')
 const image=await raster(planSvg(plan,items))
 return {image,w:image.width,h:image.height}
}
