import {walkPose,walkStart,walkStep} from './walkthrough'
import {cutaway} from './walls'
import {floorCuts,type SlabCut,wallParts} from './stairwells'
import {useEffect,useRef,useState} from 'react'
import * as T from 'three'
import {Viewpoints} from './Viewpoints'
import {Tour} from './Tour'
import {texture} from './finishes'
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {lightColors,doorSwingAxes,terrainColors,defaultEnvironment,type Item,type Project,type Viewpoint,roofs,hipRidge,bounds,profile,type Point,resolve,opening,solids,rad} from './model'
import {type EditorProps,catalogType,droppedKind,snapPoint} from './placement'
import {Footprints,Orbit,Scan,BrickWall,Focus,Layers} from 'lucide-react'

function hipGeometry(item:Item){
 const corners=profile(item),ridge=hipRidge(item)
 const positions:number[]=[],uv:number[]=[]
 function vertex(p:Point,height=0){
   positions.push(p.x,height,p.y)
   uv.push(.5+p.x/item.w,.5-p.y/item.d)
 }
 // Each short eave meets a single ridge point. Long eaves meet a segment.
 for(let n=0;n<4;n++){
   const next=(n+1)%4
   const a=ridge[n],b=ridge[next]
   vertex(corners[n]);vertex(b,item.h);vertex(corners[next])
   if(a.x!==b.x||a.y!==b.y){
     vertex(corners[n]);vertex(a,item.h);vertex(b,item.h)
   }
 }
 for(const index of [0,1,2,0,2,3])vertex(corners[index])
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geometry.computeVertexNormals()
 return geometry
}

export function model(i:Item,cut?:SlabCut){
 const group=new T.Group()
 const {w,d,h,color,kind}=i
 group.position.set(i.x,i.elevation,i.y)
 group.rotation.y=-rad(i.angle)
 group.userData.id=i.id
 let map:T.CanvasTexture|null|undefined
 function surface(){
 if(map===undefined)map=texture(i.material,w,d)
 return map
 }
 function part(x:number,y:number,z:number,width:number,height:number,depth:number,tint=color,shape='box'){
 let geometry:T.BufferGeometry
 switch(shape){
 case 'round':geometry=new RoundedBoxGeometry(width,height,depth,2,.055);break
 case 'leaf':geometry=new T.SphereGeometry(1,12,10);break
 case 'disc':geometry=new T.CylinderGeometry(.5,.5,1,24);break
 default:geometry=new T.BoxGeometry(width,height,depth)
 }
 const glass=i.material==='Glass'&&tint===color
 const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({color:tint,map:tint===color?surface():null,metalness:i.material==="Metal"?.55:0,roughness:i.material==="Marble"?.18:.65,transparent:glass,opacity:glass?.38:1}))
 if(shape==='disc')mesh.scale.set(width,height,depth)
 if(shape==='leaf')mesh.scale.set(width/2,height/2,depth/2)
 mesh.position.set(x,y,z)
 mesh.castShadow=!glass
 mesh.receiveShadow=true
 group.add(mesh)
 return mesh
 }
 const wood='#a57a50'
 switch(kind){
 case 'Room':{
 if(!i.outline&&!cut){part(0,-.04,0,w,.08,d);break}
 const shapes=(cut?.slabs??[[profile(i)]]).map(([outside,...holes])=>{
 const shape=new T.Shape(outside.map(p=>new T.Vector2(p.x,-p.y)))
 for(const hole of holes)shape.holes.push(new T.Path(hole.map(p=>new T.Vector2(p.x,-p.y))))
 return shape
 })
 const geometry=new T.ExtrudeGeometry(shapes,{depth:.08,bevelEnabled:false})
 geometry.rotateX(-Math.PI/2)
 // Match the box floor's UVs so cutting a stairwell preserves the finish.
 const {position,normal,uv}=geometry.attributes
 for(let index=0;index<position.count;index++){
   if(Math.abs(normal.getY(index))<.99)continue
   uv.setXY(index,.5+position.getX(index)/w,.5-position.getZ(index)/d)
 }
 const slab=new T.Mesh(geometry,new T.MeshStandardMaterial({color,map:surface(),roughness:.7}))
 slab.position.y=-.08;slab.receiveShadow=true
 group.add(slab)
 break
 }
 case 'Window':
 part(0,h/2,0,w,h,.025)
 for(const x of [-.48,0,.48])part(w*x,h/2,0,.045,h,d,'#414842')
 for(const y of [0,h])part(0,y,0,w,.045,d,'#414842')
 break
 case 'Door':{
 const {across,swing}=doorSwingAxes(i)
 part(-w*.5*across,h/2,w/2*swing,.055,h,w)
 part(-w*.45*across,h*.48,w*.88*swing,.12,.05,.05,'#493b2d')
 break
 }
 case 'Chair':case 'Bar stool':{
 const stool=kind==='Bar stool'
 const seat=stool ? .88 : .45
 for(const x of [-.32,.32])for(const z of [-.32,.32]){
 part(x*w,seat*h/2,z*d,w*.09,seat*h,d*.09,wood)
 }
 if(stool){
 part(0,h*.94,0,w,h*.12,d,color,'disc')
 part(0,h*.3,d*.32,w*.64,h*.045,d*.08,wood)
 }else{
 part(0,h*.49,0,w,h*.1,d,color,'round')
 part(0,h*.77,-d*.43,w,h*.46,d*.14,color,'round')
 }
 break}
 case 'Armchair':
   for(const side of [-1,1]){
     for(const end of [-1,1])part(side*w*.39,h*.08,end*d*.38,w*.07,h*.16,d*.07,wood,'disc')
     part(side*w*.42,h*.42,0,w*.16,h*.56,d,color,'round')
   }
   part(0,h*.26,0,w*.8,h*.24,d,color,'round')
   part(0,h*.46,d*.09,w*.68,h*.18,d*.82,color,'round')
   part(0,h*.68,-d*.4,w*.84,h*.64,d*.2,color,'round')
   part(0,h*.72,-d*.25,w*.68,h*.41,d*.16,color,'round')
   break
 case 'Coffee table':
   part(0,h*.93,0,w,h*.14,d,color,'disc')
   part(0,h*.43,0,w*.34,h*.86,d*.34,wood,'disc')
   part(0,h*.05,0,w*.6,h*.1,d*.6,wood,'disc')
   break
 case 'Lounger':case 'Bed':case 'Sofa':{
 const bed=kind==='Bed'
 part(0,h*.28,0,w,h*.5,d,color,'round')
 part(0,h*.61,-d*.42,w,h*.78,d*.16,color,'round')
 for(const sign of [-1,1]){
 part(sign*w*.22,h*.65,-d*.26,w*.4,h*.35,d*.27,bed?'#fff9ee':color,'round')
 if(kind==='Sofa')part(sign*w*.45,h*.42,0,w*.1,h*.55,d,color,'round')
 }
 if(bed)part(0,h*.55,d*.17,w,h*.18,d*.65,'#f4eae1','round')
 break}
  case 'Stairs':
 for(let n=0;n<14;n++)part(0,h*(n+1)/28,d*(.5-(n+.5)/14),w,h*(n+1)/14,d/14)
 break
 case 'Hip roof':{
 const roof=new T.Mesh(hipGeometry(i),new T.MeshStandardMaterial({color,map:surface(),roughness:.72}))
 roof.castShadow=true
 roof.receiveShadow=true
 group.add(roof)
 break}
 case 'Gable roof':{
 const length=Math.hypot(d/2,h)
 for(const s of [-1,1])part(0,h/2,s*d/4,w,.1,length).rotation.x=s*Math.atan2(h,d/2)
 break}
 case 'Balcony':
 part(0,0,0,w,.12,d)
 for(const x of [-.5,.5])part(w*x,h/2,0,.07,h,d)
 part(0,h,d/2,w,.07,.07)
 for(let n=0;n<=10;n++)part(w*(n/10-.5),h/2,d/2,.04,h,.04)
 break
 case 'Pergola':{
 const post=Math.min(.15,w*.1,d*.1)
 const beam=Math.min(.16,h*.1)
 const postHeight=h-2*beam
 for(const side of [-1,1]){
   const z=side*(d/2-post)
   for(const end of [-1,1]){
     part(end*(w/2-post),postHeight/2,z,post,postHeight,post)
   }
   part(0,postHeight+beam/2,z,w,beam,post)
 }
 for(let n=0;n<11;n++)part((n-5)*w/11,h-beam/2,0,post*.65,beam,d)
 break
 }
 case 'Planter':{
 const rim=Math.min(w,d)*.08
 part(0,h*.26,0,w,h*.52,d)
 part(0,h*.53,0,w-2*rim,h*.02,d-2*rim,'#574030')
 for(let n=0;n<5;n++){
   const height=n%2?.34:.48
   part((n-2)*w*.19,h*(.52+height/2),0,w*.23,h*height,d*.78,n%2?'#719457':'#446b46','leaf')
 }
 break
 }
 case 'Garage':
 for(const s of [-1,1])part(w*s*.5,h/2,0,.14,h,d)
 part(0,h/2,-d/2,w,h,.12);part(0,h,0,w,.14,d)
 break
 case 'Fence':
 for(let n=0;n<Math.ceil(w*5);n++)part(-w/2+(n+.5)*w/Math.ceil(w*5),h/2,0,w/Math.ceil(w*5)*.8,h,d)
 for(const y of [.28,.75])part(0,h*y,0,w,.07,d)
 break
 case 'Pool':case 'Bath':case 'Sink':{
 const sink=kind==='Sink'
 const deck=sink?.78:1
 const floor=sink?.65:kind==='Bath'?.2:.74
 const wall=deck-floor
 part(0,h*floor/2,0,w,h*floor,d,sink?'#ece8df':color,'round')
 for(const s of [-1,1]){
 part(s*w*.45,h*(floor+wall/2),0,w*.1,h*wall,d)
 part(0,h*(floor+wall/2),s*d*.45,w*.8,h*wall,d*.1)
 }
 if(kind==='Pool')part(0,h*.85,0,w*.8,h*.01,d*.8,'#8bcdd6')
 else{
 part(0,h*(floor+.008),d*.03,w*.08,h*.012,d*.08,'#767e81','disc')
 if(sink){
 part(0,h*.88,-d*.42,w*.07,h*.2,d*.08,'#7c8589','round')
 part(0,h*.98,-d*.3,w*.07,h*.04,d*.27,'#7c8589','round')
 }
 }
 break
 }
 case 'Shower':{
 part(0,h*.025,0,w,h*.05,d,'#ebe9e4','round')
 part(0,h*.053,0,w*.14,h*.006,d*.14,'#59666b','disc')
 part(w*.48,h*.48,0,w*.024,h*.86,d*.92)
 part(0,h*.48,-d*.48,w*.92,h*.86,d*.024)
 for(const x of [-.48,.48])for(const z of [-.48,.48]){
   if(x<0&&z>0)continue
   part(w*x,h*.5,d*z,w*.04,h,d*.04,'#5a6265')
 }
 part(w*.3,h*.9,-d*.4,w*.025,h*.12,d*.025,'#5a6265')
 part(w*.3,h*.84,-d*.33,w*.23,h*.025,d*.23,'#7c8589','disc')
 part(w*.3,h*.51,-d*.46,w*.12,h*.06,d*.04,'#5a6265','disc')
 break
 }
 case 'Mirror':{
 part(0,h/2,-d*.17,w,h,d*.66,'#495454','round')
 const face=part(0,h/2,d*.33,w*.92,h*.95,d*.34,color,'round')
 face.material.transparent=false
 face.material.opacity=1
 face.material.roughness=.14
 face.material.metalness=.36
 break
 }
 case 'Toilet':
 part(0,h*.46,-d*.33,w,h*.92,d*.34,color,'round')
 part(0,h*.96,-d*.33,w,h*.08,d*.34,'#edf0f0','round')
 part(0,h*.18,d*.1,w*.55,h*.36,d*.52,color,'round')
 part(0,h*.42,d*.12,w,h*.31,d*.76,color,'leaf')
 part(0,h*.57,d*.12,w*.8,h*.035,d*.59,'#dbe5e9','disc')
 break
 case 'Kitchen island':
 part(0,h*.06,-d*.1,w*.87,h*.12,d*.63,'#584636')
 part(0,h*.52,-d*.1,w*.94,h*.8,d*.72,wood)
 for(const x of [-.31,0,.31]){
 part(x*w,h*.52,-d*.47,w*.3,h*.77,d*.02,'#c49b71')
 part(x*w,h*.81,-d*.49,w*.1,h*.025,d*.02,'#423f38')
 }
 part(0,h*.96,0,w,h*.08,d)
 break
 case 'Dishwasher':case 'Oven':{
 const oven=kind==='Oven'
 const bodyHeight=oven?h*.96:h
 part(0,bodyHeight/2,-d*.04,w,bodyHeight,d*.92)
 part(0,h*.87,d*.435,w*.96,h*.12,d*.03,'#33383b')
 part(0,h*.75,d*.46,w*.72,h*.045,d*.08,'#555e63')
 if(oven){
 part(0,h*.4,d*.43,w*.84,h*.54,d*.02,'#252a2e')
 part(0,h*.97,0,w*.96,h*.02,d*.96,'#353b3e')
 for(const x of [-.23,.23])for(const z of [-.23,.23]){
 part(w*x,h*.99,d*z,w*.3,h*.02,d*.3,'#656c70','disc')
 }
 }
 break}
 case 'Wardrobe':case 'Fridge':case 'Counter':
 part(0,h/2,0,w,h,d)
 for(const s of [-1,1]){
 part(s*w*.25,h*.5,d*.5,w*.48,h*.94,.025,color)
 part(s*w*.058,h*.55,d*.54,.025,h*.22,.035,'#505353')
 }
 if(kind==='Counter')part(0,h,0,w,.05,d,'#f3ede7')
 break
 case 'Bookshelf':
 for(const s of [-1,1])part(s*w*.48,h/2,0,w*.04,h,d)
 for(let n=0;n<=5;n++)part(0,n*h/5,0,w,.04,d)
 break
 case 'Curtains':
 for(let n=0;n<18;n++)part(w*((n+.5)/18-.5),h/2,0,w/16,h,n%2?d*.5:d,color,'round')
 break
 case 'Painting':
 part(0,h/2,0,w,h,d,wood);part(0,h/2,d*.5,w*.88,h*.88,.015)
 part(0,h*.55,d*.68,w*.45,h*.48,.014,'#fff3cd','leaf')
 break
 case 'Lamp':case 'Lantern':{
 part(0,.03,0,w*.8,.06,d*.8,'#383833')
 part(0,h*.4,0,.05,h*.8,.05,'#383833')
 const shade=part(0,h*.87,0,w,h*.26,d,color,'round')
 const intensity=(i.brightness??100)/100
 const emission=i.lightTone?lightColors[i.lightTone]:color
 shade.material.emissive.set(emission)
 shade.material.emissiveIntensity=.5*intensity
 if(intensity>0){
 const light=new T.PointLight(emission,3*intensity,4)
 light.position.y=h*.84
 group.add(light)
 }
 break}
 case 'Vase':part(0,h*.42,0,w,h*.84,d,color,'leaf');part(0,h*.8,0,w*.42,h*.4,d*.42);break
 case 'Desk':case 'Bench':
 case 'Table':
 part(0,h*.94,0,w,h*.12,d)
 for(const x of [-.4,.4])for(const z of [-.4,.4])part(w*x,h*.45,d*z,.07,h*.9,.07,wood)
 break
 case 'Plant':case 'Tree':
 part(0,h*.23,0,w*.36,h*.46,d*.36,wood,'round')
 for(let n=0;n<10;n++){
 const a=n*2.4
 part(Math.sin(a)*w*.21,h*(.45+n*.035),Math.cos(a)*d*.21,w*.42,h*.48,d*.42,color,'leaf').rotation.z=Math.sin(a)*.57
 }
 break
 default:part(0,h/2,0,w,h,d)
 }
 return group
}
function dispose(root:T.Object3D){
 const textures=new Set<T.Texture>()
 root.traverse(m=>{
 if(!(m instanceof T.Mesh||m instanceof T.Line))return
 m.geometry.dispose()
 if(m.material.map)textures.add(m.material.map)
 m.material.dispose()
 })
 for(const map of textures)map.dispose()
}
const selectionLayer=1
type Props=EditorProps&{cleanView:React.RefObject<(()=>()=>void)|undefined>;project:Project;floor:number;saveViews:(views:Viewpoint[])=>void}
type Lighting='Daylight'|'Sunset'|'Night'
const directions={w:'Forward',a:'Left',s:'Back',d:'Right'}
const presets={
 Daylight:{sky:'#d5e7ee',sun:'#fff5e4',strength:2.1,ambient:1.7,altitude:14},
 Sunset:{sky:'#ffcfac',sun:'#ffaa6b',strength:2.35,ambient:1.24,altitude:4},
 Night:{sky:'#202944',sun:'#9abaff',strength:.55,ambient:.52,altitude:14}
}
export function createBuilding(floors:Project['floors'],floor:number,cut:boolean,isolated=false){
 const root=new T.Group()
 const barriers:Item[]=[]
 const first=isolated?floor:0
 const last=isolated||cut?floor+1:floors.length
 let base=floors.slice(0,first).reduce((sum,f)=>sum+f.height,0)
 let lights=0
 for(let index=first;index<last;index++){
 const f=floors[index]
 const items=resolve(f.items)
 const cuts=floorCuts(items,floors[index-1])
 const {runs,display}=cutaway(items,cut&&index===floor)
 const apertures=display.filter(opening)
 function add(i:Item){
 const obj=model(i,cuts.get(i.id))
 obj.position.y+=base
 if(index!==floor)obj.userData.id=undefined
 else if(i.kind==='Solid'||i.kind==='Window')barriers.push(i)
 for(const light of obj.children.filter(child=>child instanceof T.PointLight)){
 if(lights++>=8)obj.remove(light)
 }
 root.add(obj)
 }
 for(const item of display){
 if(item.kind==='Wall'||(cut&&roofs.includes(item.kind)))continue
 add(item)
 }
 for(const {edge,low} of runs){
 for(const segment of wallParts(edge,cuts.get(edge.id)))for(const block of solids(segment,apertures)){
 const h=low?Math.min(.62-block.elevation,block.h):block.h
 if(h>.001)add({...block,kind:'Solid',color:edge.facade??block.color,h})
 }
 }
 base+=f.height
 }
 return {objects:root,barriers}
}

// Camera bookmarks and floor names change independently of the rendered model.
function useBuildingFloors(floors:Project['floors']){
 const [geometry,setGeometry]=useState(floors)
 const unchanged=geometry.length===floors.length&&floors.every((floor,index)=>
   floor.items===geometry[index].items&&floor.height===geometry[index].height
 )
 if(unchanged)return geometry
 setGeometry(floors)
 return floors
}

export default function Scene({cleanView,project,floor,select,saveViews,place,save,selected,snap}:Props){
 const buildingFloors=useBuildingFloors(project.floors)
 const editing=useRef({save,selected,snap})
 editing.current={save,selected,snap}
 const mount=useRef<HTMLDivElement>(null)
 const building=useRef(new T.Group())
 const highlight=useRef<T.BoxHelper>(undefined)
 const [walk,setWalk]=useState(false)
 const [avoidWalls,setAvoidWalls]=useState(false)
 const barriers=useRef<Item[]>([])
 const collisions=useRef(false)
 collisions.current=avoidWalls
 const [playing,setPlaying]=useState(false)
 const route=useRef<{views:Viewpoint[];start?:number}>(undefined)
 const walkViews=project.floors[floor].viewpoints?.filter(view=>view.walk)??[]
 function stopPlayback(){
 route.current=undefined
 setPlaying(false)
 }
 function play(){
 if(walkViews.length<2)return
 keys.current.clear()
 route.current={views:walkViews}
 setPlaying(true)
 invalidate.current()
 }
 const [light,setLight]=useState<Lighting>('Daylight')
 const [cut,setCut]=useState(true)
 const [isolated,isolate]=useState(false)
 const activeOnly=isolated&&!walk&&project.floors.length>1
 const [error,setError]=useState(false)
 const keys=useRef(new Set<string>())
 const invalidate=useRef(()=>{})
 const changeLight=useRef<(l:Lighting)=>void>(()=>{})
 const resetCamera=useRef(()=>{})
 const [selectionBounds,setSelectionBounds]=useState<T.Box3>()
 const frameSelection=useRef<(box:T.Box3)=>void>(()=>{})
 const getView=useRef<()=>Omit<Viewpoint,'id'|'name'>>(undefined)
 const applyView=useRef<(view:Viewpoint)=>void>(undefined)
 const pending=useRef<Viewpoint>(undefined)
 const placement=useRef(place)
 placement.current=place
 const current=useRef(project)
 current.current=project
 const base=project.floors.slice(0,floor).reduce((s,f)=>s+f.height,0)
 useEffect(()=>{
 stopPlayback()
 const root=mount.current!
 const scene=new T.Scene(), camera=new T.PerspectiveCamera(48,1,.03,400)
 let renderer:T.WebGLRenderer
 try{renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})}catch{setError(true);return}
 renderer.setPixelRatio(Math.min(1.75,devicePixelRatio))
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFSoftShadowMap
 const canvas=renderer.domElement
 // A tour can contain a still export, so restore the previous layer state.
 camera.layers.enable(selectionLayer)
 cleanView.current=()=>{
   const visible=camera.layers.isEnabled(selectionLayer)
   camera.layers.disable(selectionLayer)
   function restore(){
     if(visible&&canvas.isConnected){
       camera.layers.enable(selectionLayer)
       invalidate.current()
     }
   }
   try{
     renderer.render(scene,camera)
     return restore
   }catch(error){
     restore()
     throw error
   }
 }
 root.append(canvas)
 const sun=new T.DirectionalLight()
 const sky=new T.HemisphereLight('#ffffff','#d1c1ae')
 sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-16,right:16,top:16,bottom:-16,far:100})
 sun.shadow.mapSize.set(1536,1536)
 sun.shadow.normalBias=.018
 const ground=new T.Mesh(new T.PlaneGeometry(300,300),new T.MeshStandardMaterial({color:'#a4b89a',map:texture('Stone',300,300)}))
 ground.rotation.x=-Math.PI/2
 ground.position.y=-.1
 ground.receiveShadow=true
 scene.add(building.current,ground,sun,sun.target,sky)
 const controls=new OrbitControls(camera,canvas)
 controls.maxPolarAngle=Math.PI*.49
 controls.enabled=!walk
 const held=keys.current
 function stopMoving(){held.clear()}
 function look(yaw:number,pitch:number){
 camera.rotation.y+=yaw
 camera.rotation.x=T.MathUtils.clamp(camera.rotation.x+pitch,-1.45,1.45)
 invalidate.current()
 }
 function orbit(yaw:number,pitch:number,zoom=1){
 const offset=camera.position.clone().sub(controls.target)
 const spherical=new T.Spherical().setFromVector3(offset)
 spherical.theta+=yaw
 spherical.phi+=pitch
 if(zoom!==1)spherical.radius=T.MathUtils.clamp(spherical.radius*zoom,.1,350)
 camera.position.copy(controls.target).add(offset.setFromSpherical(spherical.makeSafe()))
 controls.update()
 invalidate.current()
 }
 function key(e:KeyboardEvent){
 const code=e.key.toLowerCase()
 if(e.type==='keyup'){held.delete(code);return}
 if(e.ctrlKey||e.metaKey||e.altKey||(e.target as HTMLElement).matches('input,select,textarea')||document.querySelector('dialog[open]'))return
 if(code.startsWith('arrow')&&e.shiftKey){
 e.preventDefault()
 stopPlayback()
 held.delete(code)
 const yaw=rad(5)*(Number(code==='arrowleft')-Number(code==='arrowright'))
 const pitch=rad(5)*(Number(code==='arrowup')-Number(code==='arrowdown'))
 if(walk)look(yaw,pitch)
 else orbit(yaw,-pitch)
 return
 }
 if(!walk){
 if(['+','=','-'].includes(code)){
 e.preventDefault()
 orbit(0,0,code==='-'?1.1:1/1.1)
 }
 return
 }
 if(code==='escape'&&route.current)stopPlayback()
 if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(code)){
 stopPlayback()
 e.preventDefault();held.add(code);invalidate.current()
 }
 }
 let request=0
 let last=0
 function draw(time:number){
 request=0
 const speed=Math.min(.05,(time-last)/1000)*3
 last=time
 const trip=route.current
 if(walk&&trip){
 trip.start??=time
 const progress=(time-trip.start)/3500
 const lastIndex=trip.views.length-1
 const segment=Math.min(Math.floor(progress),lastIndex-1)
 const pose=walkPose(trip.views[segment],trip.views[segment+1],progress-segment)
 const [x,y,z]=pose.position
 camera.position.set(x,base+y,z)
 camera.rotation.set(pose.pitch,pose.yaw,0,'YXZ')
 if(progress>=lastIndex)stopPlayback()
 else invalidate.current()
 }else if(walk&&held.size){
 const forward=Number(held.has('w')||held.has('arrowup'))-Number(held.has('s')||held.has('arrowdown'))
 const right=Number(held.has('d')||held.has('arrowright'))-Number(held.has('a')||held.has('arrowleft'))
 const step=new T.Vector3(right,0,-forward).normalize().applyAxisAngle(new T.Vector3(0,1,0),camera.rotation.y).multiplyScalar(speed)
 const {x,y,z}=camera.position
 const destination=walkStep({x,y:z},{x:step.x,y:step.z},collisions.current?barriers.current:[],y-base)
 camera.position.set(destination.x,y,destination.y)
 invalidate.current()
 }
 renderer.render(scene,camera)
 }
 invalidate.current=()=>{if(!request)request=requestAnimationFrame(draw)}
 controls.addEventListener('change',invalidate.current)
 frameSelection.current=box=>{
 const sphere=box.getBoundingSphere(new T.Sphere())
 const direction=camera.position.clone().sub(controls.target).normalize()
 const halfAngle=Math.atan(Math.tan(rad(camera.fov/2))*Math.min(1,camera.aspect))
 const distance=Math.max(.5,sphere.radius*1.15/Math.sin(halfAngle))
 controls.target.copy(sphere.center)
 camera.position.copy(sphere.center).addScaledVector(direction,distance)
 controls.update()
 invalidate.current()
 }
 resetCamera.current=()=>{
 const items=current.current.floors[floor].items
 const box=bounds(items)
 const distance=Math.max(box.w,box.d,6)*Math.max(1,root.clientHeight/root.clientWidth)
 camera.position.set(box.x+distance*.65,base+distance,box.y+distance)
 controls.target.set(box.x,base,box.y)
 controls.update()
 if(walk){
 const room=items.find(i=>i.kind==='Room')
 const cuts=floorCuts(items,current.current.floors[floor-1])
 const start=room?walkStart(room,cuts.get(room.id)?.holes??[],items):box
 const eyeHeight=Math.min(1.6,current.current.floors[floor].height*.85)
 camera.position.set(start.x,base+eyeHeight,start.y)
 camera.rotation.set(-.13,-rad(room?.angle??0),0,'YXZ')
 }
 invalidate.current()
 }
 resetCamera.current()
 getView.current=()=>({
 walk,
 position:[camera.position.x,camera.position.y-base,camera.position.z],
 target:[controls.target.x,controls.target.y-base,controls.target.z],
 rotation:[camera.rotation.x,camera.rotation.y],
 })
 applyView.current=view=>{
 const [x,y,z]=view.position
 camera.position.set(x,y+base,z)
 const [tx,ty,tz]=view.target
 controls.target.set(tx,ty+base,tz)
 if(view.walk)camera.rotation.set(view.rotation[0],view.rotation[1],0,'YXZ')
 else controls.update()
 invalidate.current()
 }
 if(pending.current){
 applyView.current(pending.current)
 pending.current=undefined
 }
 changeLight.current=value=>{
 const mode=presets[value]
 const environment=current.current.environment??defaultEnvironment
 ground.material.color.set(terrainColors[environment.terrain])
 const angle=rad(environment.sunAngle)
 scene.background=new T.Color(mode.sky)
 scene.fog=new T.Fog(mode.sky,25,105)
 sky.intensity=mode.ambient
 sun.color.set(mode.sun);sun.intensity=mode.strength
 sun.target.position.copy(controls.target)
 sun.position.copy(sun.target.position).add(new T.Vector3(9.43*Math.cos(angle),mode.altitude,9.43*Math.sin(angle)))
 invalidate.current()
 }
 changeLight.current(light)
 const resize=new ResizeObserver(()=>{
 camera.aspect=root.clientWidth/root.clientHeight
 camera.updateProjectionMatrix()
 renderer.setSize(root.clientWidth,root.clientHeight)
 invalidate.current()
 })
 resize.observe(root)
 function pointerRay(e:MouseEvent){
 const rect=canvas.getBoundingClientRect()
 const ray=new T.Raycaster()
 ray.setFromCamera(new T.Vector2((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2),camera)
 return ray
 }
 const floorPlane=new T.Plane(new T.Vector3(0,1,0),-base)
 function groundPoint(e:MouseEvent){
 const position=pointerRay(e).ray.intersectPlane(floorPlane,new T.Vector3())
 if(!position||Math.abs(position.x)>100||Math.abs(position.z)>100)return
 return {x:position.x,y:position.z}
 }
 canvas.ondragover=e=>{
 if(e.dataTransfer?.types.includes(catalogType)&&groundPoint(e))e.preventDefault()
 }
 canvas.ondrop=e=>{
 e.preventDefault()
 const point=groundPoint(e)
 const kind=e.dataTransfer&&droppedKind(e.dataTransfer)
 if(kind&&point)placement.current(kind,point)
 }
 function picked(e:PointerEvent){
 return pointerRay(e).intersectObject(building.current).find(hit=>hit.object.parent?.userData.id)?.object.parent
 }
 // Let OrbitControls track the first touch so a second finger can take over.
 const touches=new Set<number>()
 let pinching=false
 function endTouch(e:PointerEvent){
   touches.delete(e.pointerId)
   if(!touches.size)pinching=false
 }
 let drag:{pointer:number;object:T.Object3D;item:Item;offsetX:number;offsetY:number;helper?:T.BoxHelper}|undefined
 canvas.addEventListener('pointerdown',e=>{
 if(e.pointerType==='touch'){
   touches.add(e.pointerId)
   if(touches.size>1){
     pinching=true
     finishDrag(false)
     return
   }
 }
 if(walk||e.button!==0||!e.isPrimary||!editing.current.selected)return
 const object=picked(e)
 const origin=groundPoint(e)
 if(!object||!origin||object.userData.id!==editing.current.selected)return
 const item=current.current.floors[floor].items.find(i=>i.id===object.userData.id)
 if(!item||item.canvasLocked||['Room','Wall','Door','Window'].includes(item.kind))return
 const helper=highlight.current
 drag={pointer:e.pointerId,object,item,helper,offsetX:item.x-origin.x,offsetY:item.y-origin.y}
 if(e.pointerType==='touch')return
 controls.enabled=false
 canvas.setPointerCapture(e.pointerId)
 e.stopImmediatePropagation()
 },true)
 function finishDrag(commit:boolean){
 if(!drag)return
 const {object,item,helper}=drag
 drag=undefined
 controls.enabled=true
 const {x,z:y}=object.position
 if(commit&&(x!==item.x||y!==item.y)){
 editing.current.save(current.current.floors[floor].items.map(i=>i===item?{...item,x,y}:i))
 }else{
 object.position.set(item.x,object.position.y,item.y)
 helper?.update()
 invalidate.current()
 }
 }
 canvas.onlostpointercapture=e=>{if(drag?.pointer===e.pointerId)finishDrag(false)}
 canvas.onpointercancel=e=>{
   endTouch(e)
   if(drag?.pointer===e.pointerId)finishDrag(false)
 }
 function cancelDrag(e:KeyboardEvent){if(drag&&e.key==='Escape'){e.stopImmediatePropagation();finishDrag(false)}}
 window.addEventListener('keydown',cancelDrag,true)
 let start=[0,0]
 canvas.onpointerdown=e=>{if(route.current)stopPlayback();start=[e.clientX,e.clientY];if(walk)canvas.setPointerCapture(e.pointerId)}
 canvas.onpointermove=e=>{
 if(drag?.pointer===e.pointerId){
 e.stopImmediatePropagation()
 const point=groundPoint(e)
 if(!point)return
 const {object,offsetX,offsetY,helper}=drag
 const next=snapPoint({x:point.x+offsetX,y:point.y+offsetY},editing.current.snap)
 object.position.set(next.x,object.position.y,next.y)
 helper?.update()
 invalidate.current()
 return
 }
 if(walk&&e.buttons){
 look(-e.movementX*.005,-e.movementY*.005)
 }
 }
 canvas.onpointerup=e=>{
 const skipSelection=pinching
 endTouch(e)
 if(skipSelection)return
 if(drag?.pointer===e.pointerId){finishDrag(true);return}
 if(Math.hypot(start[0]-e.clientX,start[1]-e.clientY)>5)return
 select(picked(e)?.userData.id)
 }
 window.addEventListener('keydown',key)
 window.addEventListener('keyup',key)
 window.addEventListener('blur',stopMoving)
 return ()=>{
 window.removeEventListener('keydown',cancelDrag,true)
 window.removeEventListener('keydown',key)
 window.removeEventListener('keyup',key)
 window.removeEventListener('blur',stopMoving)
 stopMoving()
 resize.disconnect()
 cancelAnimationFrame(request)
 cleanView.current=undefined
 controls.dispose();scene.remove(building.current);dispose(scene);sun.shadow.dispose();renderer.dispose();canvas.remove()
 }
 },[walk,floor,base])
 useEffect(()=>changeLight.current(light),[light,project.environment])
 useEffect(()=>{
 const group=building.current
 const {objects,barriers:blocks}=createBuilding(buildingFloors,floor,cut&&!walk,activeOnly)
 barriers.current=blocks
 group.add(objects)
 invalidate.current()
 return ()=>{dispose(objects);group.remove(objects)}
 },[buildingFloors,floor,cut,walk,activeOnly])
 useEffect(()=>{
 if(!selected)return
 const group=building.current
 const objects=group.children[0]?.children.filter(obj=>obj.userData.id===selected)??[]
 if(!objects.length)return
 // A freestanding wall can contain several solids around an opening.
 const combined=new T.Box3()
 for(const obj of objects)combined.expandByObject(obj)
 if(!combined.isEmpty())setSelectionBounds(combined)
 const helper=objects.length===1?new T.BoxHelper(objects[0],0x008d6d):new T.Box3Helper(combined,0x008d6d)
 if(helper instanceof T.BoxHelper)highlight.current=helper
 helper.layers.set(selectionLayer)
 group.add(helper)
 invalidate.current()
 return ()=>{
 highlight.current=undefined
 setSelectionBounds(undefined)
 group.remove(helper)
 helper.dispose()
 invalidate.current()
 }
 },[buildingFloors,floor,cut,walk,activeOnly,selected])
 return <><div className="scene" ref={mount}>{error&&<p>3D needs WebGL 2. Enable hardware acceleration or use the 2D plan.</p>}</div>
 {!error&&<Viewpoints views={project.floors[floor].viewpoints??[]} change={saveViews} capture={()=>getView.current?.()} open={view=>{
 stopPlayback()
 if(view.walk!==walk){pending.current=view;setWalk(view.walk)}
 else applyView.current?.(view)
 }}/> }
 {!error&&<Tour cleanView={()=>cleanView.current?.()} key={floor+':'+walk+':'+base} canvas={()=>mount.current?.querySelector('canvas')??null} redraw={()=>invalidate.current()}/>}
 <div className="zoom bar">
 {selectionBounds&&!walk&&!error&&
 <button title="Frame selection" onClick={()=>{frameSelection.current(selectionBounds);changeLight.current(light)}}><Focus/></button>}
 <button title="Reset camera" onClick={()=>{stopPlayback();resetCamera.current();changeLight.current(light)}}><Scan/></button>
 <button onClick={()=>setWalk(!walk)}>{walk?<Orbit/>:<Footprints/>}{walk?'Orbit':'Walk'}</button>
 {walk&&<button title="Avoid walls" aria-pressed={avoidWalls} onClick={()=>setAvoidWalls(!avoidWalls)}><BrickWall/></button>}
 {!walk&&<button aria-pressed={cut} onClick={()=>setCut(!cut)}>Cutaway</button>}
 {!walk&&!error&&project.floors.length>1&&
 <button title="Show only active floor" aria-pressed={activeOnly} onClick={()=>isolate(!isolated)}><Layers/></button>}
 <select aria-label="Lighting" value={light} onChange={e=>setLight(e.target.value as Lighting)}>{Object.keys(presets).map(t=><option key={t}>{t}</option>)}</select>
 </div>{walk&&<>
 {playing?<button className="hint" onClick={stopPlayback}>Stop playback</button>:
 walkViews.length>=2?<button className="hint" onClick={play}>Play walkthrough</button>:
 <div className="hint">WASD to move · Drag to look</div>}
 <div className="directions">{Object.entries(directions).map(([key,label])=><button key={key} title={label} onPointerDown={e=>{stopPlayback();e.currentTarget.setPointerCapture(e.pointerId);keys.current.add(key);invalidate.current()}} onLostPointerCapture={()=>keys.current.delete(key)}>{key.toUpperCase()}</button>)}</div>
 </>}</>
}
