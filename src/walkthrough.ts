import {contains,floorPoint} from './outline'
import {clamp,edges,local,profile,world,type Item,type Point,type Viewpoint} from './model'

export function walkPose(start:Viewpoint,end:Viewpoint,progress:number){
 const t=clamp(progress,0,1)
 const ease=t*t*(3-2*t)
 const interpolate=(a:number,b:number)=>a+(b-a)*ease
 const [x,y,z]=start.position
 const [u,v,w]=end.position
 const [pitch,yaw]=start.rotation
 const turn=end.rotation[1]-yaw
 // Cross the -π/π boundary via the shorter turn.
 const rotation=yaw+Math.atan2(Math.sin(turn),Math.cos(turn))*ease
 return {
 position:[interpolate(x,u),interpolate(y,v),interpolate(z,w)],
 pitch:interpolate(pitch,end.rotation[0]),yaw:rotation
 }
}

// The render loop limits each step to 15 cm. Leave enough clearance to
// prevent a step from jumping over even the thinnest wall.
export function walkStep(start:Point,delta:Point,barriers:Item[],eyeHeight:number){
 let next={x:start.x+delta.x,y:start.y+delta.y}
 for(const wall of barriers){
   if(wall.elevation>=eyeHeight||wall.elevation+wall.h<=.05)continue
   const halfWidth=wall.w/2+.16
   const halfDepth=wall.d/2+.16
   if(Math.abs(next.x-wall.x)>halfWidth+halfDepth||Math.abs(next.y-wall.y)>halfWidth+halfDepth)continue
   const target=local(next,wall)
   if(Math.abs(target.x)>=halfWidth||Math.abs(target.y)>=halfDepth)continue
   const origin=local(start,wall)
   // Keep the component parallel to the wall so diagonal steps slide along it.
   if(Math.abs(origin.y)>=halfDepth-1e-8)target.y=Math.sign(origin.y)*halfDepth
   else if(Math.abs(origin.x)>=halfWidth-1e-8)target.x=Math.sign(origin.x)*halfWidth
   else continue // Allow leaving a wall after restoring an embedded camera view.
   next=world(target,wall)
 }
 return next
}

export function walkStart(room:Item,holes:Point[][],items:Item[]){
 const perimeter=profile(room)
 const preferred=floorPoint(perimeter,holes,{x:0,y:room.d*.32})
 const start=world(preferred,room)
 const walls=items.filter(item=>item.kind==='Wall')
 function blocked(point:Point){
   return walls.some(wall=>{
     const {x,y}=local(point,wall)
     return Math.abs(x)<wall.w/2+.16&&Math.abs(y)<wall.d/2+.16
   })
 }
 if(!blocked(start))return start

 // A freestanding partition can pass through the room's usual entry point.
 // Look on both sides while keeping the camera on this room's floor.
 walls.push(...edges(room))
 for(const radius of [.25,.3,.6,1.2,2.4,4.8]){
   for(let n=0;n<16;n++){
     const angle=n*Math.PI/8
     const p={x:preferred.x+Math.sin(angle)*radius,y:preferred.y+Math.cos(angle)*radius}
     if(!contains(perimeter,p)||holes.some(hole=>contains(hole,p)))continue
     const candidate=world(p,room)
     if(!blocked(candidate))return candidate
   }
 }
 return start
}
