import {useEffect,useRef,useState} from 'react'
import * as T from 'three'
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {type Item,type Project,resolve,edges,solids,rad} from './model'
import type {EditorProps} from './Plan'
import {Footprints,Orbit} from 'lucide-react'

function model(i:Item){
 const group=new T.Group()
 const {w,d,h,color,kind}=i
 group.position.set(i.x,i.elevation,i.y)
 group.rotation.y=-rad(i.angle)
 group.userData.id=i.id
 function part(x:number,y:number,z:number,width:number,height:number,depth:number,tint=color,shape='box'){
 const geometry=shape==='round'?new RoundedBoxGeometry(width,height,depth,2,.055):shape==='leaf'?new T.SphereGeometry(1,12,10):new T.BoxGeometry(width,height,depth)
 const glass=i.material==='Glass'&&tint===color
 const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({color:tint,roughness:.73,transparent:glass,opacity:glass?.38:1}))
 if(shape==='leaf')mesh.scale.set(width/2,height/2,depth/2)
 mesh.position.set(x,y,z)
 mesh.castShadow=!glass
 mesh.receiveShadow=true
 group.add(mesh)
 return mesh
 }
 const wood='#a57a50'
 switch(kind){
 case 'Room':part(0,-.04,0,w,.08,d);break
 case 'Window':
 part(0,h/2,0,w,h,.025)
 for(const x of [-.48,0,.48])part(w*x,h/2,0,.045,h,d,'#414842')
 for(const y of [0,h])part(0,y,0,w,.045,d,'#414842')
 break
 case 'Door':
 part(-w*.5,h/2,w/2,.055,h,w)
 part(-w*.45,h*.48,w*.88,.12,.05,.05,'#493b2d')
 break
 case 'Bed':case 'Sofa':case 'Chair':{
 const bed=kind==='Bed'
 part(0,h*.28,0,w,h*.5,d,color,'round')
 part(0,h*.61,-d*.42,w,h*.78,d*.16,color,'round')
 for(const sign of [-1,1]){
 part(sign*w*.22,h*.65,-d*.26,w*.4,h*.35,d*.27,bed?'#fff9ee':color,'round')
 if(kind==='Sofa')part(sign*w*.45,h*.42,0,w*.1,h*.55,d,color,'round')
 }
 if(bed)part(0,h*.55,d*.17,w,h*.18,d*.65,'#f4eae1','round')
 break}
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
 root.traverse(m=>{if(m instanceof T.Mesh||m instanceof T.Line){m.geometry.dispose();m.material.map?.dispose();m.material.dispose()}})
}
type Props=EditorProps&{project:Project;floor:number}
export default function Scene({project,floor,select,selected}:Props){
 const mount=useRef<HTMLDivElement>(null)
 const building=useRef(new T.Group())
 const [walk,setWalk]=useState(false)
 const [light,setLight]=useState('Daylight')
 const [cut,setCut]=useState(true)
 const [error,setError]=useState(false)
 useEffect(()=>{
 const root=mount.current!
 const scene=new T.Scene(), camera=new T.PerspectiveCamera(48,1,.03,400)
 let renderer:T.WebGLRenderer
 try{renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})}catch{setError(true);return}
 renderer.setPixelRatio(Math.min(2,devicePixelRatio))
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFSoftShadowMap
 const canvas=renderer.domElement
 root.append(canvas)
 const night=light==='Night',sunset=light==='Sunset'
 scene.background=new T.Color(night?'#202944':sunset?'#ffcfac':'#d5e7ee')
 scene.fog=new T.Fog(scene.background,25,105)
 const sun=new T.DirectionalLight(night?'#9abaff':sunset?'#ffaa6b':'#fff5e4',night?.55:2.1)
 sun.position.set(8,sunset?4:14,5)
 sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-16,right:16,top:16,bottom:-16})
 sun.shadow.mapSize.set(1536,1536)
 sun.shadow.normalBias=.018
 const ground=new T.Mesh(new T.PlaneGeometry(300,300),new T.MeshStandardMaterial({color:'#a4b89a'}))
 ground.rotation.x=-Math.PI/2
 ground.position.y=-.1
 ground.receiveShadow=true
 scene.add(building.current,ground,sun,new T.HemisphereLight('#ffffff','#d1c1ae',night?.52:1.7))
 const base=project.floors.slice(0,floor).reduce((s,f)=>s+f.height,0)
 const controls=new OrbitControls(camera,canvas)
 camera.position.set(7,base+9,10)
 controls.target.set(0,base,0)
 controls.maxPolarAngle=Math.PI*.49
 controls.update()
 controls.enabled=!walk
 if(walk){camera.position.set(0,base+1.6,1);camera.rotation.set(0,0,0,'YXZ')}
 const keys=new Set<string>()
 const key=(e:KeyboardEvent)=>{if(e.type==='keydown')keys.add(e.key.toLowerCase());else keys.delete(e.key.toLowerCase())}
 const resize=new ResizeObserver(()=>{camera.aspect=root.clientWidth/root.clientHeight;camera.updateProjectionMatrix();renderer.setSize(root.clientWidth,root.clientHeight)})
 resize.observe(root)
 let start=[0,0]
 canvas.onpointerdown=e=>{start=[e.clientX,e.clientY];if(walk)canvas.setPointerCapture(e.pointerId)}
 canvas.onpointermove=e=>{if(walk&&e.buttons){camera.rotation.y-=e.movementX*.005;camera.rotation.x=T.MathUtils.clamp(camera.rotation.x-e.movementY*.005,-1.45,1.45)}}
 canvas.onpointerup=e=>{
 if(Math.hypot(start[0]-e.clientX,start[1]-e.clientY)>5)return
 const ray=new T.Raycaster()
 ray.setFromCamera(new T.Vector2(e.offsetX/root.clientWidth*2-1,1-e.offsetY/root.clientHeight*2),camera)
 const hit=ray.intersectObject(building.current).find(hit=>hit.object.parent?.userData.id)
 select(hit?.object.parent?.userData.id)
 }
 window.addEventListener('keydown',key);window.addEventListener('keyup',key)
 const clock=new T.Clock()
 renderer.setAnimationLoop(()=>{
 const speed=Math.min(.08,clock.getDelta())*3
 if(walk){
 const forward=Number(keys.has('w')||keys.has('arrowup'))-Number(keys.has('s')||keys.has('arrowdown'))
 const right=Number(keys.has('d')||keys.has('arrowright'))-Number(keys.has('a')||keys.has('arrowleft'))
 camera.position.add(new T.Vector3(right,0,-forward).applyAxisAngle(new T.Vector3(0,1,0),camera.rotation.y).multiplyScalar(speed))
 }
 renderer.render(scene,camera)
 })
 return ()=>{window.removeEventListener('keydown',key);window.removeEventListener('keyup',key);resize.disconnect();renderer.setAnimationLoop(null);controls.dispose();scene.remove(building.current);dispose(scene);sun.shadow.dispose();renderer.dispose();canvas.remove()}
 },[walk,light,floor])
 useEffect(()=>{
 const group=building.current
 let base=0
 project.floors.slice(0,cut?floor+1:undefined).forEach((f,index)=>{
 const items=resolve(f.items)
 function add(i:Item){
 const obj=model(i)
 obj.position.y+=base
 if(index!==floor)obj.userData.id=undefined
 group.add(obj)
 if(index===floor&&i.id===selected)group.add(new T.BoxHelper(obj,0x008d6d))
 }
 for(const i of items){
 if(i.kind!=='Wall')add(i)
 for(const edge of edges(i))for(const block of solids(edge,items)){
 if(cut&&!walk&&index===floor&&block.elevation>.65)continue
 add({...block,kind:'Solid',h:cut&&!walk&&index===floor?Math.min(.65,block.h):block.h})
 }
 }
 base+=f.height
 })
 return ()=>{dispose(group);group.clear()}
 },[project,floor,cut,walk,selected])
 return <><div className="scene" ref={mount}>{error&&<p>3D needs WebGL 2. Enable hardware acceleration or use the 2D plan.</p>}</div>
 <div className="zoom bar">
 <button onClick={()=>setWalk(!walk)}>{walk?<Orbit/>:<Footprints/>}{walk?'Orbit':'Walk'}</button>
 <button aria-pressed={cut} onClick={()=>setCut(!cut)}>Cutaway</button>
 <select aria-label="Lighting" value={light} onChange={e=>setLight(e.target.value)}>{['Daylight','Sunset','Night'].map(t=><option key={t}>{t}</option>)}</select>
 </div>{walk&&<div className="hint">WASD to move · Drag to look</div>}</>
}
