import {floorPoint} from './outline'
import {wallRuns} from './walls'
import {floorCuts,type SlabCut,usableArea,wallParts} from './stairwells'
import {memo,useMemo,useState,useRef,useLayoutEffect,useEffect,type PointerEvent} from 'react'
import {type EditorProps,catalogType,droppedKind,nearestEndpoint,planEndpoints,snapPoint} from './placement'
import {Minus,Plus,Scan,MoveHorizontal,Focus,Layers} from 'lucide-react'
import {type Item,type Point,align,local,bounds,moveVertex,customRoom,profile,type Floor,doorSwingAxes,edges,world,roofs,hipRidge,opening,round,create,attach,resolve} from './model'

export const layer=(i:Item)=>['Garden','Terrace','Path'].includes(i.kind)?-1:i.kind==='Room'?0:['Rug','Pool'].includes(i.kind)?1:opening(i)?4:i.kind==='Wall'?3:2
export const Symbol2D=memo(function Symbol2D({i,cut}:{i:Item;cut?:SlabCut}){
 const {w,d,color,kind}=i
 const rect=(x:number,y:number,width:number,height:number,fill=color,rx=.05)=><rect {...{x,y,width,height,fill,rx}}/>
 const base=rect(0,0,w,d,color,.015)
 const corners=profile(i)
 const polygon=(corners:Point[])=>corners.map(p=>[p.x+w/2,p.y+d/2].join(',')).join(' ')
 switch(kind){
 case 'Room':{
 const holes=cut?.holes??[]
 const center=floorPoint(corners,holes,{x:0,y:i.outline?0:d/2-.85})
 const slab=[corners,...holes].map(points=>'M'+polygon(points)+'Z').join(' ')
 const patterned=['Wood','Tile','Marble','Fabric','Glass','Concrete','Stone','Metal'].includes(i.material)
 return <>
 <path d={slab} fillRule="evenodd" stroke="none" fill={color}/>
 <path d={slab} fillRule="evenodd" stroke="none" fill={patterned?'url(#'+i.material+')':'none'}/>
 {cut?edges(i).flatMap(edge=>wallParts(edge,cut)).map((edge,index)=>{
 const a=local(world({x:-edge.w/2,y:0},edge),i)
 const b=local(world({x:edge.w/2,y:0},edge),i)
 return <line key={index} x1={a.x+w/2} y1={a.y+d/2} x2={b.x+w/2} y2={b.y+d/2} stroke="#37423f" strokeWidth={i.thickness} strokeLinecap="square"/>
 }):<polygon points={polygon(corners)} fill="none" stroke="#37423f" strokeWidth={i.thickness}/>}
 {holes.map((hole,index)=><polygon key={index} aria-label="Stairwell" points={polygon(hole)} strokeDasharray=".12 .06" strokeWidth=".04" fill="none"/>)}
 <text className="room-label" x={w/2+center.x} y={d/2+center.y} fontSize=".22" textAnchor="middle" fill="#354139" stroke="none" fontWeight="bold">{i.name}<tspan x={w/2+center.x} dy=".27" fontWeight="400">{round(usableArea(i,holes))} m²</tspan></text>
 </>
 }
 case 'Pergola':{
   const post=Math.min(.15,w*.1,d*.1)
   return <>
     {rect(0,post/2,w,post,color,0)}
     {rect(0,d-post*1.5,w,post,color,0)}
     {Array.from({length:11},(_,n)=>
       <rect key={n} x={(n+.5)*w/11-post*.325} width={post*.65} height={d} fill={color}/>
     )}
   </>
 }
 case 'Planter':return <>
   {base}
   {rect(.04*w,.08*d,.92*w,.84*d,'#574030')}
   {Array.from({length:5},(_,n)=>
     <ellipse key={n} cx={(.12+n*.19)*w} cy={d/2} rx={w*.115} ry={d*.39} fill={n%2?'#719457':'#446b46'}/>
   )}
 </>
 case 'Oven':return <>
 {base}
 {rect(w*.04,d*.04,w*.92,d*.86,'#34393c')}
 {[.27,.73].flatMap(x=>[.25,.68].map(y=>
 <ellipse key={x+'-'+y} cx={x*w} cy={y*d} rx={w*.15} ry={d*.15} fill="none" stroke="#c9cccd" strokeWidth={Math.min(w,d)*.025}/>
 ))}
 </>
 case 'Kitchen island':return <>{base}{rect(.03*w,.06*d,.94*w,.88*d,'none')}</>
 case 'Dishwasher':return <>{base}{rect(.14*w,.88*d,.72*w,.07*d,'#505353')}</>
 case 'Chair':return <>{base}{rect(.03*w,.02*d,.94*w,.14*d,'#a57a50')}</>
 case 'Armchair':return <>
   {rect(0,0,w,d,color,.12)}
   {rect(.16*w,.2*d,.68*w,.8*d,'#ffffff33',.08)}
   {rect(.11*w,.05*d,.78*w,.24*d,color,.08)}
 </>
 case 'Coffee table':return <>
   <ellipse cx={w/2} cy={d/2} rx={w/2} ry={d/2} fill={color}/>
   <ellipse cx={w/2} cy={d/2} rx={w*.45} ry={d*.45} fill="none"/>
 </>
 case 'Bar stool':return <ellipse cx={w/2} cy={d/2} rx={w/2} ry={d/2} fill={color}/>
 case 'Stairs':return <>{base}{Array.from({length:14},(_,n)=><path key={n} d={'M0 '+n*d/14+'h'+w}/>)}</>
 case 'Pool':case 'Sink':case 'Bath':return <>{base}{rect(w*.07,d*.07,w*.86,d*.86,'#8bcdd6')}</>
 case 'Shower':return <>
 {base}{rect(w*.08,d*.08,w*.84,d*.84,'#e6f5f2')}
 <path d={`M0 ${d*.2}V0H${w}V${d}`} fill="none" strokeWidth=".03"/>
 <circle cx={w/2} cy={d/2} r={Math.min(w,d)*.08} fill="#657573"/>
 </>
 case 'Toilet':return <>
 {rect(0,0,w,d*.31)}
 <ellipse cx={w/2} cy={d*.62} rx={w/2} ry={d*.38} fill={color}/>
 <ellipse cx={w/2} cy={d*.62} rx={w*.33} ry={d*.26} fill="#dbe5e9"/>
 </>
 case 'Lamp':case 'Lantern':case 'Vase':return <ellipse cx={w/2} cy={d/2} rx={w/2} ry={d/2} fill={color}/>
 case 'Hip roof':{
 const ridge=hipRidge(i)
 return <>{base}
 {corners.map((point,n)=><line key={n} x1={point.x+w/2} y1={point.y+d/2} x2={ridge[n].x+w/2} y2={ridge[n].y+d/2}/>)}
 <line x1={ridge[0].x+w/2} y1={ridge[0].y+d/2} x2={ridge[2].x+w/2} y2={ridge[2].y+d/2}/>
 </>
 }
 case 'Wall':return rect(0,0,w,d,'#37423f',0)
 case 'Window':return <>{base}{rect(0,d*.33,w,d*.34,'white',0)}</>
 case 'Door':{
 const {across,swing}=doorSwingAxes(i)
 return <><rect width={w} height={d} fill="white" stroke="none"/>
 <path className="door-swing" d={`M0 0v${w} A${w} ${w} 0 0 0 ${w} 0`} fill="none"
 transform={`translate(${across>0?0:w} ${d/2}) scale(${across} ${swing})`}/></>
 }
 case 'Rug':return <>{base}{rect(w*.05,d*.06,w*.9,d*.88,'none')}</>
 case 'Sofa':case 'Bed':return <>{base}{rect(.06*w,.09*d,w*.88,d*.78,'#ffffff45')}{[0,1].map(n=><rect key={n} x={w*(.09+.42*n)} y={.07*d} width={.4*w} height={d*.25} rx=".05" fill="#ffffff77"/>)}</>
 case 'Plant':case 'Tree':return <>{Array.from({length:9},(_,n)=><ellipse key={n} cx={w/2} cy={d*.28} rx={w*.14} ry={d*.28} fill={color} transform={'rotate('+n*40+' '+w/2+' '+d/2+')'}/>)}</>
 default:return base
 }
})
function WallLengths({items,cuts}:{items:Item[];cuts:Map<string,SlabCut>}){
 return <g className="wall-lengths" pointerEvents="none" textAnchor="middle" fontWeight="600" fill="#134b40">
 {wallRuns(items).flatMap(({edge})=>wallParts(edge,cuts.get(edge.id))).map((edge,index)=>{
   const angle=((edge.angle+90)%180+180)%180-90
   const label=round(edge.w)+' m'
   const size=Math.min(.22,edge.w/(label.length*.65+1))
   const width=size*(label.length*.65+.6)
   return <g key={index} transform={`translate(${edge.x} ${edge.y}) rotate(${angle})`}>
     <rect x={-width/2} y={-size*.72} width={width} height={size*1.44} rx={size*.3} fill="#edf9f4" stroke="#387462" strokeWidth={size*.055}/>
     <text y={size*.34} fontSize={size}>{label}</text>
   </g>
 })}
 </g>
}

export function Plan({items,selected,select,save,place,tool,setTool,snap,height,below,lengths,toggleLengths}:{lengths:boolean;toggleLengths:()=>void;below?:Floor;tool:string;setTool:(s:string)=>void;height:number}&EditorProps){
 const svg=useRef<SVGSVGElement>(null)
 const [size,setSize]=useState([800,600])
 const [box]=useState(()=>bounds(items,true))
 const fit=Math.min(1,10/(box.w+1),6/(box.d+1))
 const [zoom,setZoom]=useState(fit)
 const [center,pan]=useState<Point>(box)
 const [outline,setOutline]=useState<Point[]>([])
 const [cursor,setCursor]=useState<Point>()
 const [showBelow,setShowBelow]=useState(false)
 const reference=useMemo(()=>below?.items.filter(i=>['Room','Wall','Stairs'].includes(i.kind))??[],[below])
 const outlines=useMemo(()=>showBelow?[...items,...reference]:items,[items,reference,showBelow])
 const endpoints=useMemo(()=>planEndpoints(outlines),[outlines])
 const [target,setTarget]=useState<Point>()
 useEffect(()=>setTarget(undefined),[tool,snap,items])
 const [invalid,setInvalid]=useState(false)
 const [guides,guide]=useState<Partial<Point>>({})
 const [draft,preview]=useState<Item>()
 const [measure,ruler]=useState<[Point,Point]>()
 const touches=useRef(new Map<number,Point>())
 const gesture=useRef<{distance:number;zoom:number;anchor:Point}|null>(null)
 const drag=useRef<{start:Point;initial?:Item;mode:string;screen:Point;center:Point;id:number;vertex?:number}|null>(null)
 useLayoutEffect(()=>{
 const observer=new ResizeObserver(([e])=>setSize([e.contentRect.width,e.contentRect.height]))
 observer.observe(svg.current!)
 return ()=>observer.disconnect()
 },[])
 const baseScale=Math.min(size[0]/12,size[1]/9)
 const scale=Math.max(.001,baseScale*zoom)
 const width=size[0]/scale,depth=size[1]/scale
 const grid=(n:number)=>snap?Math.round(n*10)/10:round(n)
 function planPoint(x:number,y:number){
 return new DOMPoint(x,y).matrixTransform(svg.current!.getScreenCTM()!.inverse())
 }
 const nextZoom=(from:number,factor:number)=>Math.min(8,Math.max(Math.min(.15,from),from*factor))
 function zoomAt(next:number,anchor:Point,screen:Point){
 const rect=svg.current!.getBoundingClientRect()
 const ratio=Math.max(.001,baseScale*next)
 setZoom(next)
 pan({x:anchor.x-(screen.x-rect.left-rect.width/2)/ratio,y:anchor.y-(screen.y-rect.top-rect.height/2)/ratio})
 }
 function point(e:{clientX:number;clientY:number;altKey:boolean},mode:string){
 const p=planPoint(e.clientX,e.clientY)
 const drawing=['Room','Wall','Outline','Measure'].includes(mode)
 const match=drawing&&snap&&!e.altKey?nearestEndpoint(p,endpoints,Math.min(.25,10/scale)):undefined
 setTarget(match)
 return match??snapPoint(p,snap)
 }
 function finishOutline(){
 const room=customRoom(outline,height)
 if(!room){setInvalid(true);return}
 save([...items,room]);select(room.id);setOutline([]);setTool('Select')
 }
 useEffect(()=>{
 if(tool!=='Outline'){setOutline([]);setCursor(undefined);setInvalid(false);return}
 function keyboard(e:KeyboardEvent){
 if((e.target as HTMLElement).matches('input,select,textarea'))return
 if(e.key==='Enter'){e.preventDefault();finishOutline()}
 if(e.key==='Backspace'){e.preventDefault();setOutline(p=>p.slice(0,-1));setInvalid(false)}
 }
 window.addEventListener('keydown',keyboard)
 return ()=>window.removeEventListener('keydown',keyboard)
 },[tool,outline,items,height,save])
 function addCorner(start:Point){
 const first=outline[0],last=outline.at(-1)
 if(first&&outline.length>=3&&Math.hypot(start.x-first.x,start.y-first.y)*scale<14){finishOutline();return}
 if(outline.length<32&&(!last||Math.hypot(start.x-last.x,start.y-last.y)>=.05))setOutline([...outline,start])
 setInvalid(false)
 }
 function midpoint(){
 const [a,b]=touches.current.values()
 return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,distance:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))}
 }
 function clearDrag(){
 drag.current=null;guide({});preview(undefined);setTarget(undefined)
 }
 useEffect(()=>{
   function cancel(e:KeyboardEvent){
     if(e.key!=='Escape'||!drag.current)return
     e.stopImmediatePropagation()
     clearDrag()
     ruler(undefined)
   }
   window.addEventListener('keydown',cancel,true)
   return ()=>window.removeEventListener('keydown',cancel,true)
 },[])
 function touchStart(e:PointerEvent){
 if(e.pointerType!=='touch')return
 touches.current.set(e.pointerId,{x:e.clientX,y:e.clientY})
 svg.current!.setPointerCapture(e.pointerId)
 if(touches.current.size===2){
 const mid=midpoint()
 gesture.current={distance:mid.distance,zoom,anchor:planPoint(mid.x,mid.y)}
 clearDrag();ruler(undefined);setCursor(undefined)
 }
 }
 function touchEnd(e:PointerEvent){
 touches.current.delete(e.pointerId)
 if(!gesture.current)return false
 if(touches.current.size===0)gesture.current=null
 else if(touches.current.size>=2){
 const mid=midpoint()
 gesture.current={distance:mid.distance,zoom,anchor:planPoint(mid.x,mid.y)}
 }
 return true
 }
 function down(e:PointerEvent,id?:string,mode=tool,vertex?:number){
 if(drag.current||gesture.current)return
 e.stopPropagation()
 const start=point(e,mode)
 if(mode==='Outline'&&e.button!==1&&e.pointerType!=='touch'){addCorner(start);return}
 if(e.button===1)mode='Pan'
 const initial=items.find(i=>i.id===id)
 svg.current!.setPointerCapture(e.pointerId)
 if(mode==='Select'){select(id);mode=initial&&!initial.canvasLocked?'Move':'Pan'}
 if(mode==='Measure')ruler([start,start]);else ruler(undefined)
 drag.current={start,initial,mode,center,screen:{x:e.clientX,y:e.clientY},id:e.pointerId,vertex}
 }
 function move(e:PointerEvent){
 if(touches.current.has(e.pointerId))touches.current.set(e.pointerId,{x:e.clientX,y:e.clientY})
 if(gesture.current){
 if(touches.current.size>=2){
 const {anchor,distance,zoom:initial}=gesture.current
 const mid=midpoint()
 zoomAt(nextZoom(initial,mid.distance/distance),anchor,mid)
 }
 return
 }

 const state=drag.current
 if(!state){
 if(tool==='Select')return
 const p=point(e,tool)
 if(tool==='Outline')setCursor(p)
 return
 }
 if(state.id!==e.pointerId)return
 const {start,initial,mode}=state,p=point(e,mode)
 const dx=p.x-start.x,dy=p.y-start.y
 if(mode==='Pan'){pan({x:state.center.x-(e.clientX-state.screen.x)/scale,y:state.center.y-(e.clientY-state.screen.y)/scale});return}
 if(mode==='Measure'){ruler([start,p]);return}
 if(initial){
 let item={...initial,x:grid(initial.x+dx),y:grid(initial.y+dy)}
 if(mode==='Move'&&snap&&!opening(initial)&&!e.altKey){
 const aligned=align(item,items,Math.min(.12,7/scale))
 item=aligned.item;guide(aligned.guides)
 }else guide({})
 if(mode==='Resize'){
 const q=local(p,initial)
 item={...initial,w:Math.max(.1,grid(2*Math.abs(q.x))),d:Math.max(.1,grid(2*Math.abs(q.y)))}
 }
 if(state.vertex!==undefined)item=moveVertex(initial,state.vertex,p)
 if(mode==='Rotate')item={...initial,angle:Math.round(Math.atan2(p.y-initial.y,p.x-initial.x)*180/Math.PI+90)}
 preview(opening(item)?attach(item,items):item)
 }else if(mode==='Room'||mode==='Wall'){
 const wall=mode==='Wall'
 preview(create(mode,(start.x+p.x)/2,(start.y+p.y)/2,{w:wall?Math.hypot(dx,dy):Math.abs(dx),d:wall?.16:Math.abs(dy),angle:wall?Math.atan2(dy,dx)*180/Math.PI:0,h:height}))
 }
 }
 function up(e:PointerEvent){
 if(touchEnd(e))return
 const state=drag.current
 if(!state||state.id!==e.pointerId)return
 drag.current=null
 setTarget(undefined)
 guide({})
 if(state.mode==='Outline'){
 if(Math.hypot(e.clientX-state.screen.x,e.clientY-state.screen.y)<12)addCorner(state.start)
 return
 }
 if(draft&&draft!==state.initial&&draft.w>=.1&&draft.d>=.05){
 save(state.initial?items.map(i=>i.id===draft.id?draft:i):[...items,draft])
 select(draft.id);setTool('Select')
 }
 preview(undefined)
 }
 const list=useMemo(()=>draft?resolve([...items.filter(i=>i.id!==draft.id),draft]):items,[items,draft])
 const roomGeometry=draft?.kind==='Room'?list:items
 const cuts=useMemo(()=>floorCuts(roomGeometry,below),[roomGeometry,below])
 const ordered=useMemo(()=>list.slice().sort((a,b)=>layer(a)-layer(b)),[list])
 const selection=items.find(i=>i.id===selected)
 function resetView(list:Item[]){
 const box=bounds(list,true)
 pan(box)
 setZoom(Math.min(1,10/(box.w+1),6/(box.d+1)))
 }
 function frameSelection(item:Item){
 const target=bounds([item],true)
 pan(target)
 setZoom(Math.min(8,10/(target.w+1),6/(target.d+1)))
 }
 const changeZoom=(factor:number)=>setZoom(z=>nextZoom(z,factor))
 return <>
 <svg ref={svg} id="plan" aria-label="Interactive floor plan" xmlns="http://www.w3.org/2000/svg" viewBox={[center.x-width/2,center.y-depth/2,width,depth].join(' ')} onDragOver={e=>{if(e.dataTransfer.types.includes(catalogType))e.preventDefault()}} onDrop={e=>{
 e.preventDefault()
 const kind=droppedKind(e.dataTransfer)
 if(kind)place(kind,point(e,'Drop'))
 }} onWheel={e=>{
 if(!e.deltaY||drag.current||gesture.current)return
 const next=nextZoom(zoom,e.deltaY>0?.91:1.1)
 if(next===zoom)return
 zoomAt(next,planPoint(e.clientX,e.clientY),{x:e.clientX,y:e.clientY})
 }} onPointerLeave={()=>setTarget(undefined)} onPointerDownCapture={touchStart} onPointerDown={e=>down(e)} onPointerMove={move} onPointerUp={up} onPointerCancel={e=>{if(!touchEnd(e)&&drag.current?.id===e.pointerId)clearDrag()}} style={{cursor:tool==='Select'?'default':'crosshair'}}>
 <defs>
 <pattern id="grid" width=".5" height=".5" patternUnits="userSpaceOnUse"><circle cx=".25" cy=".25" r=".014" fill="#98aaa4"/></pattern>
 <pattern id="Wood" width="1.3" height=".22" patternUnits="userSpaceOnUse"><path d="M0 0H1.3M0 0V.22" stroke="#72533838" strokeWidth=".012"/></pattern>
 <pattern id="Tile" width=".4" height=".4" patternUnits="userSpaceOnUse"><path d="M0 .4V0H.4" stroke="white" strokeWidth=".025"/></pattern>
 <pattern id="Marble" width="1.4" height="1.2" patternUnits="userSpaceOnUse"><path d="M0 .5Q.5 .6 .67 1T1.4 .5 M0 .4Q.55 .45 .72 .97" fill="none" stroke="#fff8" strokeWidth=".018"/></pattern>
 <pattern id="Glass" width=".42" height=".42" patternUnits="userSpaceOnUse"><path d="M0 .42L.42 0" stroke="#fff9" strokeWidth=".03"/></pattern>
 <pattern id="Metal" width=".16" height=".16" patternUnits="userSpaceOnUse"><path d="M0 .04H.16" stroke="#3332" strokeWidth=".015"/></pattern>
 <pattern id="Fabric" width=".09" height=".09" patternUnits="userSpaceOnUse"><path d="M0 .04H.09 M.04 0V.09" stroke="#4322" strokeWidth=".012"/></pattern>
 <pattern id="Concrete" width=".24" height=".23" patternUnits="userSpaceOnUse"><circle cx=".11" cy=".14" r=".018" fill="#2222"/></pattern>
 <pattern id="Stone" width="1.2" height=".5" patternUnits="userSpaceOnUse"><path d="M0 0H1.2 M0 .25H1.2 M.6 0V.25 M0 .25V.5" stroke="#3334" strokeWidth=".025"/></pattern>
 </defs>
 <rect x={center.x-width/2} y={center.y-depth/2} width={width} height={depth} fill="url(#grid)"/>
 {showBelow&&<g aria-label="Floor below" className="editing-guides" pointerEvents="none"
   fill="none" stroke="#5382b0" strokeDasharray=".15 .08" strokeWidth={2/scale}>
   {reference.map(item=>{
     const points=item.kind==='Wall'?[{x:-item.w/2,y:0},{x:item.w/2,y:0}]:profile(item)
     const path=points.map(p=>p.x+' '+p.y).join(' L')
     return <path key={item.id} transform={'translate('+item.x+' '+item.y+') rotate('+item.angle+')'}
       d={'M'+path+(item.kind==='Wall'?'':' Z')}/>
   })}
 </g>}
 {ordered.filter(i=>!roofs.includes(i.kind)||selected===i.id).map(i=>{
 const {x,y,w,d,angle,id}=i
 return <g key={id} data-name={i.name} data-kind={i.kind} transform={'translate('+x+' '+y+') rotate('+angle+') translate('+(-w/2)+' '+(-d/2)+')'} stroke="#394739" strokeWidth=".018" onPointerDown={e=>tool==='Select'&&down(e,id)}>
 <Symbol2D i={i} cut={cuts.get(id)}/>
 {selected===id&&<g className="selection" stroke="#008b68" strokeWidth=".035" fill="white"><rect width={w} height={d} fill="none"/>
 {!i.canvasLocked&&!opening(i)&&tool==='Select'&&<>
 <path d={'M'+w/2+' 0v-.5'}/><circle cx={w/2} cy={-.5} r={Math.max(.105,8/scale)} onPointerDown={e=>down(e,id,'Rotate')}/>
 {!i.outline&&<circle cx={w} cy={d} r={Math.max(.105,8/scale)} onPointerDown={e=>down(e,id,'Resize')}/>}
 {i.outline&&profile(i).map((corner,n)=><circle key={n} aria-label={'Corner '+(n+1)} cx={corner.x+w/2} cy={corner.y+d/2} r={Math.max(.095,6/scale)} onPointerDown={e=>down(e,id,'Vertex',n)}/>)}
 <text x={w/2} y={d+.38} fill="#176954" stroke="none" textAnchor="middle" fontSize=".23">{round(w)} × {round(d)} m</text></>}</g>}
 </g>})}
 {lengths&&<WallLengths items={list} cuts={cuts}/>}
 <g className="editing-guides" pointerEvents="none">
 {target&&<circle aria-label="Snap endpoint" cx={target.x} cy={target.y} r={7/scale} fill="white" stroke="#008565" strokeWidth={3/scale}/>}
 <g stroke="#008565" strokeDasharray=".11 .08" strokeWidth={1.5/scale} pointerEvents="none">
 {guides.x!==undefined&&<line x1={guides.x} x2={guides.x} y1={center.y-depth/2} y2={center.y+depth/2}/>}
 {guides.y!==undefined&&<line y1={guides.y} y2={guides.y} x1={center.x-width/2} x2={center.x+width/2}/>}
 </g>
 {tool==='Outline'&&outline.length>0&&<g pointerEvents="none" stroke={invalid?'#ce401f':'#008565'} strokeWidth={2/scale}>
 <polyline fill="none" points={outline.map(p=>[p.x,p.y].join(',')).join(' ')}/>
 {cursor&&<line x1={outline.at(-1)!.x} y1={outline.at(-1)!.y} x2={cursor.x} y2={cursor.y} strokeDasharray=".13 .1"/>}
 {outline.map((p,n)=><circle key={n} cx={p.x} cy={p.y} r={(n===0?7:4)/scale} fill="white"/>)}
 </g>}
 {measure&&<g><line x1={measure[0].x} x2={measure[1].x} y1={measure[0].y} y2={measure[1].y} stroke="#c25629" strokeWidth=".045"/><text x={measure[1].x} y={measure[1].y-.16} fill="#c25629" fontSize=".3">{round(Math.hypot(measure[1].x-measure[0].x,measure[1].y-measure[0].y))} m</text></g>}
 </g>
 </svg>
 {tool==='Outline'&&<div className="outline-help bar">
 <span>{invalid?'Use at least three corners and avoid crossing walls.':'Click corners. Click the first corner to close.'}</span>
 <button disabled={outline.length<3} onClick={finishOutline}>Finish</button>
 <button disabled={!outline.length} onClick={()=>{setOutline(p=>p.slice(0,-1));setInvalid(false)}}>Remove last</button>
 </div>}
 <div className="zoom bar">
 {reference.length>0&&<button title="Show floor below" aria-pressed={showBelow} onClick={()=>{
   if(!showBelow&&!items.length)resetView(reference)
   setShowBelow(!showBelow)
 }}><Layers/></button>}
 {selection&&<button title="Frame selection" onClick={()=>frameSelection(selection)}><Focus/></button>}
 <button title="Wall lengths" aria-pressed={lengths} onClick={toggleLengths}><MoveHorizontal/></button>
 <button title="Zoom out" onClick={()=>changeZoom(.8)}><Minus/></button>{Math.round(100*zoom)}%<button title="Zoom in" onClick={()=>changeZoom(1.25)}><Plus/></button><button title="Reset view" onClick={()=>resetView(outlines)}><Scan/></button></div></>
}
