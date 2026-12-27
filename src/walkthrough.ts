import {clamp,type Viewpoint} from './model'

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
