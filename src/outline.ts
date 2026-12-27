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
