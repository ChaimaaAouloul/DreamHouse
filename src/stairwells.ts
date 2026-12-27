import {local,profile,roomArea,world,type Floor,type Item,type Point,type Project} from './model'
import {boundariesIntersect,contains,pathArea} from './outline'

export function stairwells(room:Item,below?:Floor){
 const holes:Point[][]=[]
 if(!below||room.kind!=='Room')return holes
 const perimeter=profile(room)
 for(const stair of below.items){
 if(stair.kind!=='Stairs'||Math.abs(stair.h+stair.elevation-below.height-room.elevation)>.001)continue
 const corners=profile(stair).map(p=>local(world(p,stair),room))
 // A slab hole must be strictly interior, even inside a concave room.
 if(!corners.every(p=>contains(perimeter,p))||boundariesIntersect(perimeter,corners))continue
 if(holes.some(h=>contains(h,corners[0])||contains(corners,h[0])||boundariesIntersect(h,corners)))continue
 holes.push(corners)
 }
 return holes
}

export function usableArea(room:Item,holes:Point[][]){
 return roomArea(room)-holes.reduce((area,hole)=>area+Math.abs(pathArea(hole)),0)
}

export function totalArea(project:Project){
 let total=0
 project.floors.forEach((floor,index)=>{
 for(const item of floor.items){
 if(item.kind==='Room')total+=usableArea(item,stairwells(item,project.floors[index-1]))
 }
 })
 return total
}
