import {expect,test} from '@playwright/test'
import {Mesh} from 'three'
import {create,customRoom} from '../src/model'
import {model} from '../src/Scene'
import {floorCuts} from '../src/stairwells'

test('floor texture coordinates match across rectangular, irregular and stair-cut floors',()=>{
  const room=create('Room',0,0,{w:8,d:5,material:'Paint'})
  const outline=customRoom([{x:-4,y:-2.5},{x:4,y:-2.5},{x:4,y:.5},{x:1,y:2.5},{x:-4,y:2.5}],2.8)!
  outline.material='Paint'
  const below={name:'Ground',height:2.8,items:[create('Stairs',0,0)]}
  const cut=floorCuts([room],below).get(room.id)
  expect(cut?.holes).toHaveLength(1)
  for(const group of [model(room),model(outline),model(room,cut)]){
    const mesh=group.children[0] as Mesh
    const {position,normal,uv}=mesh.geometry.attributes
    let top=0
    for(let index=0;index<position.count;index++){
      if(normal.getY(index)<.99)continue
      top++
      expect(uv.getX(index)).toBeCloseTo(.5+position.getX(index)/room.w,5)
      expect(uv.getY(index)).toBeCloseTo(.5-position.getZ(index)/room.d,5)
    }
    expect(top).toBeGreaterThanOrEqual(4)
  }
})
