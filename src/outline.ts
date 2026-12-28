import type {Point} from './model'

export function pathArea(points:Point[]){
 return points.reduce((total,p,index)=>{
 const q=points[(index+1)%points.length]
 return total+(p.x*q.y-p.y*q.x)/2
 },0)
}

function crosses(a:Point,b:Point,c:Point,d:Point){
 const cross=(p:Point,q:Point,r:Point)=>(q.x-p.x)*(r.y-p.y)-(q.y-p.y)*(r.x-p.x)
 const touching=(p:Point,q:Point,r:Point)=>Math.abs(cross(p,q,r))<1e-8&&
 r.x>=Math.min(p.x,q.x)-1e-8&&r.x<=Math.max(p.x,q.x)+1e-8&&
 r.y>=Math.min(p.y,q.y)-1e-8&&r.y<=Math.max(p.y,q.y)+1e-8
 return cross(a,b,c)*cross(a,b,d)<0&&cross(c,d,a)*cross(c,d,b)<0||
 touching(a,b,c)||touching(a,b,d)||touching(c,d,a)||touching(c,d,b)
}

export function validOutline(points:Point[]){
 if(points.length<3||points.length>32||Math.abs(pathArea(points))<.02)return false
 for(let i=0;i<points.length;i++){
 const a=points[i], b=points[(i+1)%points.length]
 if(Math.hypot(a.x-b.x,a.y-b.y)<.05)return false
 for(let j=i+2;j<points.length;j++){
 if(i===0&&j===points.length-1)continue
 if(crosses(a,b,points[j],points[(j+1)%points.length]))return false
 }
 }
 return true
}

export function contains(points:Point[],p:Point){
 let hit=false
 for(let i=0,j=points.length-1;i<points.length;j=i++){
 const a=points[i],b=points[j]
 if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)hit=!hit
 }
 return hit
}

export function boundariesIntersect(a:Point[],b:Point[]){
 return a.some((p,i)=>b.some((q,j)=>crosses(p,a[(i+1)%a.length],q,b[(j+1)%b.length])))
}

// Coordinates are local to the room. Preserve the preferred spot on simple
// footprints, then sample the interior spans between successive vertex heights.
export function floorPoint(perimeter:Point[],holes:Point[][],preferred:Point){
  const rings=[perimeter,...holes]
  function clearance(point:Point){
    let nearest=Infinity
    for(const ring of rings){
      for(let i=0;i<ring.length;i++){
        const a=ring[i],b=ring[(i+1)%ring.length]
        const dx=b.x-a.x,dy=b.y-a.y
        const lengthSquared=dx*dx+dy*dy
        if(!lengthSquared)continue
        const projection=((point.x-a.x)*dx+(point.y-a.y)*dy)/lengthSquared
        const t=Math.min(1,Math.max(0,projection))
        nearest=Math.min(nearest,Math.hypot(point.x-a.x-t*dx,point.y-a.y-t*dy))
      }
    }
    return nearest
  }

  let best=preferred
  let distance=contains(perimeter,preferred)&&!holes.some(hole=>contains(hole,preferred))
    ? clearance(preferred) : -1
  if(distance>=.35)return best
  const levels=[...new Set(rings.flat().map(p=>p.y))].sort((a,b)=>a-b)
  for(let n=1;n<levels.length;n++){
    const y=(levels[n]+levels[n-1])/2
    const crossings:number[]=[]
    for(const ring of rings){
      for(let i=0;i<ring.length;i++){
        const a=ring[i],b=ring[(i+1)%ring.length]
        if((a.y>y)!==(b.y>y))crossings.push(a.x+(b.x-a.x)*(y-a.y)/(b.y-a.y))
      }
    }
    crossings.sort((a,b)=>a-b)
    for(let j=1;j<crossings.length;j+=2){
      const left=crossings[j-1],right=crossings[j]
      if((right-left)/2<=distance)continue
      const candidate={x:(right+left)/2,y}
      const score=clearance(candidate)
      if(score>distance){
        best=candidate
        distance=score
      }
    }
  }
  return best
}
