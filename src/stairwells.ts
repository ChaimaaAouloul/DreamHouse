import clip,{type Ring,type Polygon} from 'polygon-clipping'
import {local,profile,roomArea,world,type Floor,type Item,type Point,type Project} from './model'
import {boundariesIntersect,contains,pathArea} from './outline'

export type SlabCut={
  holes:Point[][]
  slabs:Point[][][]
  stairs:Item[]
}

function footprint(item:Item):Polygon{
  // Round transform noise so neighboring rotated walls have identical vertices.
  const ring:Ring=profile(item).map(p=>{
    const {x,y}=world(p,item)
    return [Math.round(x*1e7)/1e7,Math.round(y*1e7)/1e7]
  })
  return [ring]
}

function points(ring:Ring){
  return ring.slice(0,-1).map(([x,y])=>({x,y}))
}

function coveredByRooms(stair:Polygon,rooms:Polygon[]){
  const union=clip.union(rooms)
  if(clip.difference(stair,union).length)return false
  const boundary=stair[0].map(([x,y])=>({x,y}))
  return !union.some(polygon=>polygon.some(ring=>boundariesIntersect(points(ring),boundary)))
}

export function floorCuts(items:Item[],below?:Floor){
  const cuts=new Map<string,SlabCut>()
  if(!below||!below.items.some(i=>i.kind==='Stairs'))return cuts
  const rooms=items.filter(i=>i.kind==='Room').map(room=>({room,shape:footprint(room)}))
  const accepted:Point[][]=[]
  for(const stair of below.items){
    if(stair.kind!=='Stairs')continue
    const outline=footprint(stair)
    const corners=outline[0].map(([x,y])=>({x,y}))
    if(accepted.some(h=>contains(h,corners[0])||contains(corners,h[0])||boundariesIntersect(h,corners)))continue
    const elevation=stair.h+stair.elevation-below.height
    const reach=Math.hypot(stair.w,stair.d)/2
    const nearby=rooms.filter(({room})=>Math.abs(elevation-room.elevation)<=.001 &&
      Math.hypot(room.x-stair.x,room.y-stair.y)<=reach+Math.hypot(room.w,room.d)/2)
    if(!nearby.length)continue

    // Only apply a cut if the entire stair fits within the combined footprint
    // and every affected room retains a usable portion of its floor.
    const pending=new Map<string,SlabCut>()
    try{
      if(!coveredByRooms(outline,nearby.map(entry=>entry.shape)))continue
      for(const {room,shape} of nearby){
        const overlap=clip.intersection(shape,outline)
        if(!overlap.length)continue
        const previous=cuts.get(room.id)
        const stairs=[...previous?.stairs??[],stair]
        const remaining=clip.difference(shape,...stairs.map(footprint))
        if(!remaining.length){
          pending.clear()
          break
        }
        const toLocal=(ring:Ring)=>points(ring).map(p=>local(p,room))
        const holes=overlap.map(polygon=>toLocal(polygon[0]))
        pending.set(room.id,{
          stairs,
          holes:[...previous?.holes??[],...holes],
          slabs:remaining.map(polygon=>polygon.map(toLocal))
        })
      }
    }catch{
      // An invalid polygon during a drag must leave all affected floors intact.
      continue
    }
    if(!pending.size)continue
    accepted.push(corners)
    for(const [id,cut] of pending)cuts.set(id,cut)
  }
  return cuts
}

export function stairwells(room:Item,below?:Floor){
  return floorCuts([room],below).get(room.id)?.holes??[]
}

export function usableArea(room:Item,holes:Point[][]){
  return roomArea(room)-holes.reduce((area,hole)=>area+Math.abs(pathArea(hole)),0)
}

export function floorAreas(floors:Floor[]){
  return floors.map((floor,index)=>{
    const cuts=floorCuts(floor.items,floors[index-1])
    const rooms=new Map<string,number>()
    let area=0
    for(const item of floor.items){
      if(item.kind!=='Room')continue
      const usable=usableArea(item,cuts.get(item.id)?.holes??[])
      rooms.set(item.id,usable)
      area+=usable
    }
    return {rooms,area}
  })
}

export function totalArea(project:Project){
  return floorAreas(project.floors).reduce((sum,floor)=>sum+floor.area,0)
}

// Clip the wall centerline against the stair rectangle in stair-local axes.
function stairSpan(edge:Item,stair:Item){
  const a=local(world({x:-edge.w/2,y:0},edge),stair)
  const b=local(world({x:edge.w/2,y:0},edge),stair)
  let start=0,end=1
  for(const axis of ['x','y'] as const){
    const half=(axis==='x'?stair.w:stair.d)/2
    const delta=b[axis]-a[axis]
    if(Math.abs(delta)<1e-8){
      if(Math.abs(a[axis])>=half-1e-8)return
      continue
    }
    const first=(-half-a[axis])/delta,last=(half-a[axis])/delta
    start=Math.max(start,Math.min(first,last))
    end=Math.min(end,Math.max(first,last))
  }
  if(end>start)return {start,end}
}

export function wallParts(edge:Item,cut?:SlabCut){
  if(!cut)return [edge]
  const spans=cut.stairs.flatMap(stair=>stairSpan(edge,stair)??[]).sort((a,b)=>a.start-b.start)
  if(!spans.length)return [edge]
  const parts:Item[]=[]
  let cursor=0
  function add(end:number){
    const w=(end-cursor)*edge.w
    if(w<.00001)return
    const center=world({x:(cursor+end-1)*edge.w/2,y:0},edge)
    parts.push({...edge,...center,w})
  }
  for(const span of spans){
    add(span.start)
    cursor=Math.max(cursor,span.end)
  }
  add(1)
  return parts
}
