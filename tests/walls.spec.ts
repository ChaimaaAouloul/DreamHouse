import {test,expect} from '@playwright/test'
import {attach,create,resolve,rotate,solids} from '../src/model'
import {cutaway,wallRuns} from '../src/walls'

test('opposing edges share one wall and keep their window cut in both modes',()=>{
 const left=create('Room',0,0)
 const right=create('Room',5,0,{thickness:.22})
 const window=attach(create('Window',2.5,0),[right])
 const items=resolve([left,right,window])
 for(const enabled of [false,true]){
 const {runs,display}=cutaway(items,enabled)
 expect(runs).toHaveLength(7)
 const partition=runs.find(run=>run.shared)!
 expect(partition.low).toBe(enabled)
 expect(partition.edge.d).toBe(.22)
 const blocks=solids(partition.edge,display)
 const sill=blocks.find(block=>Math.abs(block.y)<.01&&block.elevation===0)!
 expect(sill.h).toBeCloseTo(enabled?.28:.85)
 expect(display[2].elevation).toBeCloseTo(sill.h)
 }
 expect(items[2].elevation).toBe(.85)
})

test('split only the overlap of angled boundaries, retaining exposed lengths',()=>{
 const first=create('Room',0,0,{angle:37})
 const center=rotate({x:5,y:1},37)
 const second=create('Room',center.x,center.y,{angle:37})
 const runs=wallRuns([first,second])
 expect(runs.filter(r=>r.shared)).toHaveLength(1)
 expect(runs.find(r=>r.shared)!.edge.w).toBeCloseTo(3)
 expect(runs.reduce((sum,r)=>sum+r.edge.w,0)).toBeCloseTo(33)
})
