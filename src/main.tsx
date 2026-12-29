import {estimate,priced} from './estimate'
import {floorAreas} from './stairwells'
import {lazy,Suspense,useMemo,useRef,useEffect,useLayoutEffect,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {Lock,LockOpen,Undo2,Redo2,Copy,Trash2,MousePointer2,Square,Hexagon,Slash,Ruler,Grid2x2,Box,Map,Plus,Moon,Sun,Layers,Armchair,SlidersHorizontal,RotateCw,Check,FolderOpen,Share2,Camera} from 'lucide-react'
import {defaultEnvironment,doorSwings,isLight,lightColors,terrainColors,type Environment,type Point,type Item,type Project,create,edges,bounds,categories,hostEdge,clamp,local,moveVertex,profile,world,roofs,resolve,opening,attach,round,materials,uid} from './model'
import {template} from './templates'
import Library,{frame,type Frame} from './Library'
import {write,read,shared,parse} from './projects'
import {Challenge} from './Challenge'
import {copyWithOpenings,FloorActions,moveToFloor,withCeiling} from './Floors'
import {FloorItems} from './FloorItems'
import {catalogType,kinds,snapPoint} from './placement'
import {Plan,Symbol2D} from './Plan'
import '@fontsource/dm-sans/400.css'
import '@fontsource/dm-sans/600.css'
import './style.css'
const Scene=lazy(()=>import('./Scene'))
const tools={Select:MousePointer2,Room:Square,Outline:Hexagon,Wall:Slash,Measure:Ruler}
const money=(n:number)=>'$'+n.toLocaleString('en-US',{minimumFractionDigits:Number.isInteger(n)?0:2,maximumFractionDigits:2})
function Field({label,value,change,min=-100,max=100}:{label:string;value:number;change:(v:number)=>void|boolean;min?:number;max?:number}){
 const displayed=round(value)
 return <label>{label}<input key={value} type="number" step="any" min={min} max={max} defaultValue={displayed} onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur()}} onBlur={e=>{
 const n=e.currentTarget.valueAsNumber
 if(n===displayed||!(n>=min&&n<=max)||change(n)===false)e.currentTarget.value=String(displayed)
 }}/></label>
}
function CornerFields({item,change}:{item:Item;change:(item:Item)=>void}){
 const [corner,setCorner]=useState(0)
 const [invalid,setInvalid]=useState(false)
 const corners=profile(item)
 const point=world(corners[corner],item)
 function move(axis:keyof Point,value:number){
 const next=moveVertex(item,corner,{...point,[axis]:value})
 setInvalid(next===item)
 if(next===item)return false
 change(next)
 }
 return <details>
 <summary>Room corners</summary>
 <label>Corner<select value={corner} onChange={e=>{setCorner(Number(e.target.value));setInvalid(false)}}>
 {corners.map((_,i)=><option key={i} value={i}>Corner {i+1}</option>)}
 </select></label>
 <div className="fields" key={corner}>
 <Field label="Corner X · m" value={point.x} min={-3000} max={3000} change={value=>move('x',value)}/>
 <Field label="Corner Y · m" value={point.y} min={-3000} max={3000} change={value=>move('y',value)}/>
 </div>
 {invalid&&<p role="status">That position would make the room outline invalid.</p>}
 </details>
}
function App(){
 const [id,setId]=useState(()=>{try{return localStorage.getItem('dreamhouse-active')??uid()}catch{return uid()}})
 const [project,set]=useState<Project>(()=>{
 try{return parse(localStorage.getItem('current')||'null')}catch{return template('Scandinavian home')}
 })
 const [warning,warn]=useState('')
 const [ready,setReady]=useState(false)
 const cleanView=useRef<()=>()=>void>(undefined)
 const [before,setBefore]=useState<Frame>()
 const [documentKey,remount]=useState(0)
 const [past,history]=useState<Project[]>([]),[future,redoList]=useState<Project[]>([])
 const [floor,level]=useState(0),[selected,select]=useState<string>()
 const [tool,setTool]=useState('Select'),[snap,grid]=useState(true),[three,view]=useState(false)
 const [lengths,setLengths]=useState(false)
 const [dark,theme]=useState(()=>{
 try{return localStorage.getItem('dreamhouse-theme')==='dark'}catch{return false}
 })
 const [panel,toggle]=useState('')
 useEffect(()=>{
 try{localStorage.setItem('dreamhouse-theme',dark?'dark':'light')}catch{/* Theme remains available during this visit. */}
 },[dark])
 const [category,categorySet]=useState('Furniture')
 const [query,search]=useState('')
 const [library,show]=useState('')
 const [status,notify]=useState('Saved locally')
 const [saveFailed,setSaveFailed]=useState(false)
 const [attempt,retry]=useState(0)
 useEffect(()=>{
   if(!saveFailed)return
   function protect(e:BeforeUnloadEvent){
     e.preventDefault()
     e.returnValue=true
   }
   window.addEventListener('beforeunload',protect)
   return ()=>window.removeEventListener('beforeunload',protect)
 },[saveFailed])
 const f=project.floors[floor]??project.floors[0]
 const areas=useMemo(()=>floorAreas(project.floors),[project.floors])
 const currentArea=areas[floor]??areas[0]
 const items=useMemo(()=>resolve(f.items),[f.items])
 const item=items.find(i=>i.id===selected)
 const edge=item&&hostEdge(item,items)
 const offset=item&&edge?local(item,edge).x+edge.w/2-item.w/2:0
 function adjustOpening(distance:number){
 if(!item?.anchor||!edge)return
 const x=clamp(distance,0,edge.w-item.w)+item.w/2
 update({anchor:{...item.anchor,fraction:x/edge.w-.5}})
 }
 function commit(next:Project){
 if(next.floors.reduce((sum,floor)=>sum+floor.items.length,0)>2000){
 warn('This project has reached the 2,000-item limit.')
 return
 }
 history([...past.slice(-79),project]);redoList([]);set(next)
 }
 function apply(next:Project){
 set(next);select(undefined);level(Math.min(floor,next.floors.length-1))
 }
 function undo(){if(past.length){redoList([project,...future]);history(past.slice(0,-1));apply(past.at(-1)!)}}
 function redo(){if(future.length){history([...past,project]);redoList(future.slice(1));apply(future[0])}}
 useEffect(()=>{
 async function restore(){
 try{
 if(location.hash.startsWith('#design=')){
 set(shared(location.hash));setId(uid())
 window.history.replaceState(null,'',location.pathname+location.search)
 }else{
 const saved=await read(id)
 if(saved)set(saved.project)
 }
 }catch(e){
 setId(uid())
 warn('Could not open this design. Your previous project is preserved in Projects.')
 }
 finally{setReady(true)}
 }
 restore()
 },[])
 useLayoutEffect(()=>{
 if(!ready)return
 let active=true
 let remembered=true
 try{localStorage.setItem('dreamhouse-active',id)}catch{remembered=false}
 notify('Saving…')
 write(id,project).then(message=>{
 if(!active)return
 setSaveFailed(false)
 notify(remembered?message:'Saved · Reopen from Projects')
 }).catch(()=>{
 if(!active)return
 notify('Unsaved')
 setSaveFailed(true)
 })
 return ()=>{active=false}
 },[project,id,ready,attempt])
 function open(id:string,next:Project){
 if(saveFailed&&!confirm('Local save failed. Discard unsaved changes and open another design?'))return
 setId(id);set(next);history([]);redoList([]);level(0);select(undefined);setTool('Select');view(false);setBefore(undefined);remount(n=>n+1)
 }


 function edit(props:Partial<typeof f>){commit({...project,floors:project.floors.map(g=>g===f?{...g,...props}:g)})}
 function save(items:Item[]){edit({items})}
 function update(props:Partial<Item>){save(items.map(i=>i===item?{...i,...props}:i))}
 function remove(){if(item){save(items.filter(i=>i!==item&&i.anchor?.id!==selected));select(undefined)}}
 function put(i:Item,openings:Item[]=[]){
 if(all.length+1+openings.length>2000){
 warn('This would exceed the 2,000-item limit.');return
 }
 if(opening(i)){i=attach(i,items);if(!i.anchor){warn('Draw a room or wall first');return}}
 save([...items,i,...openings]);select(i.id);setTool('Select');toggle('')
 }
 function place(kind:string,point?:Point){
 const target=item??items.find(i=>i.kind==='Room')
 const pointOnWall=target&&edges(target)[0]
 const i=create(kind,0,0)
 const structure=kind==='Room'||kind==='Wall'
 const outline=structure&&items.length?bounds(items):undefined
 const adjacent=outline?{x:outline.x+(outline.w+i.w)/2,y:outline.y}:undefined
 const start=point??adjacent??(opening(i)&&pointOnWall?pointOnWall:target)
 if(start)Object.assign(i,snapPoint(start,snap))
 if(roofs.includes(kind))i.elevation=f.height
 if(kind==='Painting')i.elevation=1
 if(structure||kind==='Stairs')i.h=f.height
 put(i)
 }
 function duplicate(){
 if(!item)return
 const [copy,...openings]=copyWithOpenings(items,item)
 put({...copy,canvasLocked:undefined,x:item.x+.5,y:item.y+.5},openings)
 }
 useEffect(()=>{
 function key(e:KeyboardEvent){
 if(library)return
 if((e.target as HTMLElement).matches('input,select,textarea'))return
 if(item?.canvasLocked&&(e.key.startsWith('Arrow')||['Delete','Backspace','r'].includes(e.key)))return
 if(item&&!three&&e.key.startsWith('Arrow')){
 e.preventDefault()
 const step=e.shiftKey?.01:snap?.1:.05
 const dx=Number(e.key==='ArrowRight')-Number(e.key==='ArrowLeft')
 const dy=Number(e.key==='ArrowDown')-Number(e.key==='ArrowUp')
 if(edge)adjustOpening(offset+(dx||dy)*step)
 else update({x:round(item.x+dx*step),y:round(item.y+dy*step)})
 return
 }
 if(e.key==='Escape'){select(undefined);setTool('Select');toggle('')}
 if(tool!=='Outline'&&(e.key==='Delete'||e.key==='Backspace'))remove()
 if(e.ctrlKey||e.metaKey){
 const k=e.key.toLowerCase()
 if(['z','y','d'].includes(k))e.preventDefault()
 if(k==='z')e.shiftKey?redo():undo()
 if(k==='y')redo()
 if(k==='d')duplicate()
 }else if(e.key==='r'&&item&&!opening(item))update({angle:(item.angle+90)%360})
 }
 window.addEventListener('keydown',key);return ()=>window.removeEventListener('keydown',key)
 })
 if(!ready)return <div className="loading">Opening DreamHouse…</div>
 const editor={items,selected,select,save,place,snap}
 const all=project.floors.flatMap(f=>f.items)
 const environment=project.environment??defaultEnvironment
 function changeEnvironment(changes:Partial<Environment>){
 commit({...project,environment:{...environment,...changes}})
 }
 const area=areas.reduce((sum,floor)=>sum+floor.area,0)
 return <main className={dark?'dark':''}>
 <header><strong><img src="./logo.svg"/>DreamHouse</strong>
 <button title="New design" onClick={()=>show('New design')}><Plus/><span>New</span></button>
 <input aria-label="Project name" className="name" maxLength={120} value={project.name} onChange={e=>commit({...project,name:e.target.value})}/>
 <small>{!saveFailed&&<Check/>}{status}</small>
 <div className="spacer"/>
 <button title="Projects" onClick={()=>show('Projects')}><FolderOpen/></button>
 <button title="Export & Share" onClick={()=>show('Export & Share')}><Share2/></button>
 <button title="Undo" disabled={!past.length} onClick={undo}><Undo2/></button>
 <button title="Redo" disabled={!future.length} onClick={redo}><Redo2/></button>
 <button title="Change theme" aria-pressed={dark} onClick={()=>theme(!dark)}>{dark?<Sun/>:<Moon/>}</button>
 </header>
 <aside aria-label="Furniture and building catalog" className={panel==='catalog'?'open':''}>
 <h2>Catalog</h2>
 <input className="search" type="search" placeholder="Find an item" aria-label="Search catalog" value={query} onChange={e=>search(e.target.value)}/>
 <div className="tabs">{Object.keys(categories).map(c=><button key={c} aria-pressed={c===category&&!query} onClick={()=>{categorySet(c);search('')}}>{c}</button>)}</div>
 <div className="cards">{(query?kinds.filter(k=>k.toLowerCase().includes(query.toLowerCase())):categories[category]).map(kind=>{
 const i=create(kind,0,0)
 return <button key={kind} aria-label={kind==='Room'||kind==='Wall'?'Add '+kind.toLowerCase():undefined} draggable onDragStart={e=>{
 e.dataTransfer.setData(catalogType,kind)
 e.dataTransfer.effectAllowed='copy'
 }} onClick={()=>place(kind)}><svg aria-hidden="true" viewBox={[-.25,-.25,i.w+.5,i.d+.5].join(' ')} stroke="#3a4639" strokeWidth=".025"><Symbol2D i={i}/></svg>{kind}</button>
 })}</div>
 </aside>
 <section>
 {saveFailed?<div className="warning save-failure" role="alert">
 <span>Local save failed. Your latest edits are only in this tab.</span>
 <button disabled={status==='Saving…'} onClick={()=>retry(n=>n+1)}>Retry save</button>
 <button onClick={()=>show('Export & Share')}>Back up</button>
 </div>:warning&&<button role="alert" className="warning" onClick={()=>warn('')}>{warning} ×</button>}
 <div className="bar tools">{!three&&<>{Object.entries(tools).map(([name,Icon])=><button key={name} title={name} aria-pressed={tool===name} onClick={()=>{setTool(name);select(undefined)}}><Icon/><span>{name}</span></button>)}
 <button title="Snap to 10 cm" aria-pressed={snap} onClick={()=>grid(!snap)}><Grid2x2/></button></>}
 <button className="primary" onClick={()=>{view(!three);setTool('Select')}}>{three?<Map/>:<Box/>}{three?'2D':'3D'}</button>
 <button title="Mark Before image" aria-pressed={!!before} onClick={()=>frame(items,cleanView.current).then(img=>{setBefore(img);notify('Before image captured')}).catch(e=>notify(e.message))}><Camera/></button></div>
 {three?<Suspense fallback="Loading studio…"><Scene cleanView={cleanView} {...editor} floor={floor} project={project} saveViews={viewpoints=>edit({viewpoints})}/></Suspense>:<Plan lengths={lengths} toggleLengths={()=>setLengths(!lengths)} below={project.floors[floor-1]} key={floor+":"+documentKey} {...editor} {...{tool,setTool,height:f.height}}/>}
 {!['Select','Outline'].includes(tool)&&<div className="hint">Drag to {tool==='Measure'?'measure':'draw a '+tool.toLowerCase()}</div>}
 <div className="bar floors"><Layers/><select aria-label="Floor" value={floor} onChange={e=>{level(+e.target.value);select(undefined)}}>{project.floors.map((g,n)=><option key={n} value={n}>{g.name}</option>)}</select>
 <button title="Add floor" disabled={project.floors.length>=20} onClick={()=>{level(project.floors.length);select(undefined);commit({...project,floors:[...project.floors,{name:'Floor '+(project.floors.length+1),height:2.8,items:[]}]})}}><Plus/></button></div>
 </section>
 <aside className={'right '+(panel==='properties'?'open':'')}>
 <Challenge project={project}/><div className="inspector"><h2>Properties</h2>{item&&<button onClick={()=>select(undefined)}>Done</button>}</div>
 {item?<div key={item.id}>
 <label>Name<input maxLength={120} value={item.name} onChange={e=>update({name:e.target.value})}/></label>
 <div className="row">
 <button title="Duplicate" onClick={duplicate}><Copy/></button>
 {!opening(item)&&<button title="Rotate" onClick={()=>update({angle:(item.angle+90)%360})}><RotateCw/></button>}
 <button title="Lock on canvas" aria-pressed={!!item.canvasLocked} onClick={()=>update({canvasLocked:!item.canvasLocked})}>
 {item.canvasLocked?<Lock/>:<LockOpen/>}
 </button>
 <button title="Delete" onClick={remove}><Trash2/></button></div>
 {project.floors.length>1&&!opening(item)&&<label>Move to floor
 <select value={floor} onChange={e=>{
   const destination=Number(e.target.value)
   const moved=moveToFloor(project.floors,floor,destination,item)
   commit({...project,floors:moved.floors})
   level(destination)
   select(moved.selected)
 }}>
 {project.floors.map((g,n)=><option key={n} value={n} disabled={n===floor}>{n+1} · {g.name}</option>)}
 </select></label>}
 {roofs.includes(item.kind)&&<label>Roof style
 <select value={item.kind} onChange={e=>{
   const kind=e.target.value
   update({kind,name:item.name===item.kind?kind:item.name})
 }}>
 {roofs.map(kind=><option key={kind}>{kind}</option>)}
 </select></label>}
 <h3>Dimensions · m</h3>
 <div className="fields">
 {(['w','d','h','thickness','angle','x','y','elevation'] as const).filter(k=>{
 if(k==='thickness')return item.kind==='Room'
 if(k==='elevation')return !['Room','Wall','Door'].includes(item.kind)
 return !opening(item)||['w','h'].includes(k)
 }).map(k=><Field key={k} label={({w:'Width',d:'Depth',h:'Height',angle:'Angle °',thickness:'Walls',x:'X',y:'Y',elevation:'Lift'})[k]} value={item[k]} min={k==='angle'?-360:['x','y'].includes(k)?-100:k==='elevation'?0:.01} max={k==='angle'?360:100} change={v=>update({[k]:v})}/>)}
 </div>
 {item.kind==='Room'&&<p>{round(currentArea.rooms.get(item.id)!)} m² usable</p>}
 {item.kind==='Room'&&<CornerFields item={item} change={update}/>}
 {edge&&<Field label="Offset from wall start · m" value={offset} min={0} max={edge.w-item.w} change={adjustOpening}/>}
 {item.kind==='Door'&&<><label>Door swing
 <select aria-describedby="door-swing-guide" value={item.doorSwing??'start-right'} onChange={e=>update({doorSwing:e.target.value as Item['doorSwing']})}>
 {Object.entries(doorSwings).map(([value,label])=><option key={value} value={value}>{label}</option>)}
 </select>
 </label>
 <p id="door-swing-guide">Left and right follow the wall from its start toward its end.</p>
 </>}
 <h3>Finish</h3>
 <label>Material<select value={item.material} onChange={e=>update({material:e.target.value})}>{materials.map(m=><option key={m}>{m}</option>)}</select></label>
 <label>Color<input type="color" value={item.color} onChange={e=>update({color:e.target.value})}/></label>
 {item.kind==='Room'&&<label>Facade<input type="color" value={item.facade??'#faf8f2'} onChange={e=>update({facade:e.target.value})}/></label>}
 {isLight(item)&&<>
 <label>Light tone<select value={item.lightTone??''} onChange={e=>update({lightTone:(e.target.value||undefined) as Item['lightTone']})}>
 <option value="">Match shade</option>
 {Object.keys(lightColors).map(tone=><option key={tone}>{tone}</option>)}
 </select></label>
 <Field label="Brightness · % (0 = off)" min={0} max={200} value={item.brightness??100} change={brightness=>update({brightness})}/>
 </>}
 {priced(item)&&<Field label="Estimated cost · USD" min={0} max={1000000} value={item.cost} change={cost=>update({cost:round(cost)})}/>}
 </div>:<>
 <dl className="floor-totals" aria-label="Current floor totals">
 <dt>Usable area</dt><dd>{round(currentArea.area)} m²</dd>
 <dt>Estimated cost</dt><dd>{money(estimate(items))}</dd>
 </dl>
 <label>Floor name<input maxLength={120} value={f.name} onChange={e=>edit({name:e.target.value})}/></label>
 <Field label="Ceiling height · m" value={f.height} min={1} max={10} change={height=>edit({height,items:items.map(i=>withCeiling(i,f.height,height))})}/>
 <FloorActions project={project} index={floor} change={(floors,index)=>{
 if(floors.reduce((sum,floor)=>sum+floor.items.length,0)>2000){warn('This copy would exceed the 2,000-item limit.');return}
 commit({...project,floors});level(index);select(undefined);remount(n=>n+1)
 }}/>
 <h3>3D surroundings</h3>
 <label>Terrain<select value={environment.terrain} onChange={e=>changeEnvironment({terrain:e.target.value as Environment['terrain']})}>
 {Object.keys(terrainColors).map(terrain=><option key={terrain}>{terrain}</option>)}
 </select></label>
 <Field label="Sun direction °" value={environment.sunAngle} min={0} max={360} change={sunAngle=>changeEnvironment({sunAngle})}/>
 <FloorItems key={documentKey+":"+floor} items={items} select={id=>{setTool('Select');select(id)}}/>
 </>}
 </aside>
 <footer><button title="Catalog" aria-expanded={panel==='catalog'} onClick={()=>toggle(panel==='catalog'?'':'catalog')}><Armchair/></button>
 <span>{round(area)} m² total</span><span>{money(estimate(all))} estimated</span>
 <div className="spacer"/><small>Concept design only · Dimensions in meters</small>
 <button title="Properties" aria-expanded={panel==='properties'} onClick={()=>toggle(panel==='properties'?'':'properties')}><SlidersHorizontal/></button></footer>
 {library&&<Library mode={library} close={()=>show('')} current={project} {...{items,id,open,before}} capture={()=>frame(items,cleanView.current)}/>}
 </main>
}
createRoot(document.getElementById('root')!).render(<App/>)
